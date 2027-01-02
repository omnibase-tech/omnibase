package email_senders

import (
	"context"
	"errors"
	"net/mail"
	"strings"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"api/internal/database/repository"
	"api/internal/logger"
	"api/internal/services/email_senders/backend"
)

type DeliverArgs struct {
	TenantID uuid.UUID
	Sender   string
	From     string
	To       string
	Subject  string
	HTML     string
	Text     string
}

type Delivery struct {
	SenderID  uuid.UUID
	MessageID string
}

func (s *Service) Deliver(ctx context.Context, args DeliverArgs) (*Delivery, error) {
	sender, err := s.pickSender(ctx, args)
	if err != nil {
		return nil, err
	}
	if sender == nil {
		if args.From != "" {
			return nil, backend.FromNotAllowedError
		}
		return nil, nil
	}

	var domain *repository.EmailDomain
	if sender.DomainID != nil {
		row, err := s.repo.GetEmailDomainByID(ctx, *sender.DomainID)
		if err != nil && !errors.Is(err, pgx.ErrNoRows) {
			return nil, storeError(err)
		}
		if err == nil {
			row = s.freshDomain(ctx, row, settledFreshness)
			domain = &row
		}
	}
	if sender.SesTenantName == nil {
		err := s.ensure(ctx, sender, domain)
		if errors.Is(err, backend.UnavailableError) && args.Sender == "" && args.From == "" {
			logger.Logger.Warn("Default email sender is not ready; using the project's address", "sender_id", sender.ID, "error", err)
			return nil, nil
		}
		if err != nil {
			return nil, err
		}
	}

	from, err := fromAddress(*sender, domain, args.From)
	if err != nil {
		return nil, err
	}
	message := backend.SendArgs{
		SenderID:      sender.ID,
		SESTenantName: *sender.SesTenantName,
		From:          from,
		FromName:      sender.FromName,
		To:            args.To,
		Subject:       HeaderValue(args.Subject),
		HTML:          args.HTML,
		Text:          args.Text,
	}
	messageID, err := s.backend.Send(ctx, message)
	if errors.Is(err, backend.FromNotAllowedError) && args.From == "" && from != "" {
		s.refreshDomain(ctx, *domain)
		message.From = ""
		messageID, err = s.backend.Send(ctx, message)
	}
	if err != nil {
		return nil, err
	}
	return &Delivery{SenderID: sender.ID, MessageID: messageID}, nil
}

func (s *Service) pickSender(ctx context.Context, args DeliverArgs) (*repository.EmailSender, error) {
	if s.backend == nil {
		if args.Sender != "" {
			return nil, backend.SenderNotFoundError
		}
		return nil, nil
	}
	var tenantID *string
	if args.TenantID != uuid.Nil {
		id := args.TenantID.String()
		tenantID = &id
	}

	if args.Sender != "" {
		row, err := s.repo.FindEmailSenderByName(ctx, repository.FindEmailSenderByNameParams{
			Name: args.Sender, TenantID: tenantID,
		})
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, backend.SenderNotFoundError
		}
		if err != nil {
			return nil, storeError(err)
		}
		return &row.EmailSender, nil
	}

	row, err := s.repo.FindDefaultEmailSender(ctx, tenantID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, storeError(err)
	}
	return &row.EmailSender, nil
}

func fromAddress(sender repository.EmailSender, domain *repository.EmailDomain, requested string) (string, error) {
	verified := domain != nil && domain.Status == backend.StatusVerified
	if requested == "" {
		if !verified {
			return "", nil
		}
		return defaultAddress(sender, domain.Domain), nil
	}
	parsed, err := mail.ParseAddress(requested)
	if err != nil || !verified || !onDomain(parsed.Address, domain.Domain) {
		return "", backend.FromNotAllowedError
	}
	return parsed.Address, nil
}

func HeaderValue(value string) string {
	return strings.Join(strings.FieldsFunc(value, func(r rune) bool {
		return r < 0x20 || r == 0x7f
	}), " ")
}
