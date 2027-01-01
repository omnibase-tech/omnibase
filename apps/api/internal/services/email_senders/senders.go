package email_senders

import (
	"context"
	"errors"
	"fmt"
	"net/mail"
	"regexp"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"

	"api/internal/database/repository"
	"api/internal/logger"
	"api/internal/services/email_senders/backend"
)

const (
	SenderReady   = "ready"
	SenderPending = "pending"

	maxFromNameLength   = 100
	uniqueViolation     = "23505"
	foreignKeyViolation = "23503"
	defaultConstraint   = "email_senders_default_key"
)

var namePattern = regexp.MustCompile(`^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$`)

type EmailSender struct {
	ID           uuid.UUID `json:"id"`
	Name         string    `json:"name" example:"billing"`
	FromName     string    `json:"from_name" example:"Acme Billing"`
	FromEmail    *string   `json:"from_email"`
	Address      *string   `json:"address" doc:"The address this sender uses now. Empty while it uses the project's address."`
	DomainID     *string   `json:"domain_id" format:"uuid"`
	Domain       *string   `json:"domain"`
	DomainStatus *string   `json:"domain_status"`
	IsDefault    bool      `json:"is_default"`
	Status       string    `json:"status" enum:"pending,ready"`
	CreatedAt    time.Time `json:"created_at"`
}

type Scope struct {
	TenantID *string
	Trusted  bool
}

type Settings struct {
	FromName  string
	FromEmail string
	DomainID  *uuid.UUID
	IsDefault bool
}

func (s *Service) ListSenders(ctx context.Context, scope Scope) ([]EmailSender, error) {
	rows, err := s.repo.ListEmailSenders(ctx, scope.TenantID)
	if err != nil {
		return nil, storeError(err)
	}
	senders := make([]EmailSender, 0, len(rows))
	for _, row := range rows {
		senders = append(senders, toSender(row.EmailSender, row.Domain, row.DomainStatus))
	}
	return senders, nil
}

func (s *Service) CreateSender(ctx context.Context, scope Scope, name string, settings Settings) (*EmailSender, error) {
	if s.backend == nil {
		return nil, NotSupportedError
	}
	if !namePattern.MatchString(name) {
		return nil, InvalidNameError
	}
	domain, fromEmail, err := s.resolveSettings(ctx, scope, &settings)
	if err != nil {
		return nil, err
	}
	count, err := s.repo.CountEmailSenders(ctx, scope.TenantID)
	if err != nil {
		return nil, storeError(err)
	}
	if s.overLimit(scope, count) {
		return nil, TenantLimitError
	}
	isDefault := settings.IsDefault || count == 0
	if isDefault && count > 0 {
		if err := s.repo.ClearDefaultEmailSender(ctx, scope.TenantID); err != nil {
			return nil, storeError(err)
		}
	}

	row, err := s.repo.CreateEmailSender(ctx, repository.CreateEmailSenderParams{
		TenantID:  scope.TenantID,
		Name:      name,
		FromName:  settings.FromName,
		FromEmail: fromEmail,
		DomainID:  settings.DomainID,
		IsDefault: isDefault,
	})
	if err != nil {
		return nil, senderStoreError(err)
	}

	if err := s.ensure(ctx, &row, domain); err != nil {
		if !errors.Is(err, backend.UnavailableError) {
			if deleteErr := s.repo.DeleteEmailSender(context.WithoutCancel(ctx), row.ID); deleteErr != nil {
				logger.Logger.Error("Failed to remove rejected email sender", "sender_id", row.ID, "error", deleteErr)
			}
			return nil, err
		}
		logger.Logger.Warn("Email sender setup will be retried", "sender_id", row.ID, "error", err)
	}
	sender := toSender(row, domainName(domain), domainStatus(domain))
	return &sender, nil
}

func (s *Service) UpdateSender(ctx context.Context, scope Scope, id uuid.UUID, settings Settings) (*EmailSender, error) {
	if s.backend == nil {
		return nil, NotSupportedError
	}
	current, err := s.sender(ctx, scope, id)
	if err != nil {
		return nil, err
	}
	domain, fromEmail, err := s.resolveSettings(ctx, scope, &settings)
	if err != nil {
		return nil, err
	}

	if err := s.ensure(ctx, &current.EmailSender, domain); err != nil {
		return nil, err
	}
	if settings.IsDefault && !current.EmailSender.IsDefault {
		if err := s.repo.ClearDefaultEmailSender(ctx, scope.TenantID); err != nil {
			return nil, storeError(err)
		}
	}
	row, err := s.repo.UpdateEmailSender(ctx, repository.UpdateEmailSenderParams{
		ID:        id,
		FromName:  settings.FromName,
		FromEmail: fromEmail,
		DomainID:  settings.DomainID,
		IsDefault: settings.IsDefault,
	})
	if err != nil {
		return nil, senderStoreError(err)
	}
	sender := toSender(row, domainName(domain), domainStatus(domain))
	return &sender, nil
}

func (s *Service) DeleteSender(ctx context.Context, scope Scope, id uuid.UUID) error {
	current, err := s.sender(ctx, scope, id)
	if err != nil {
		return err
	}
	return s.removeSender(ctx, current.EmailSender)
}

func (s *Service) removeSender(ctx context.Context, sender repository.EmailSender) error {
	if s.backend != nil {
		if err := s.backend.DeleteSender(ctx, backend.SenderArgs{
			SenderID: sender.ID, SESTenantName: text(sender.SesTenantName),
		}); err != nil && !errors.Is(err, backend.SenderNotFoundError) {
			return err
		}
	}
	if err := s.repo.DeleteEmailSender(ctx, sender.ID); err != nil {
		return storeError(err)
	}
	return nil
}

func (s *Service) SenderUsage(ctx context.Context, scope Scope, id uuid.UUID, days int) (*backend.EmailSenderUsage, error) {
	if s.backend == nil {
		return nil, NotSupportedError
	}
	current, err := s.sender(ctx, scope, id)
	if err != nil {
		return nil, err
	}
	if current.EmailSender.SesTenantName == nil {
		return &backend.EmailSenderUsage{}, nil
	}
	end := s.now()
	return s.backend.Usage(ctx, backend.UsageArgs{
		SenderID: id, SESTenantName: *current.EmailSender.SesTenantName, Start: end.AddDate(0, 0, -days), End: end,
	})
}

func (s *Service) DeleteForTenant(ctx context.Context, tenantID string) error {
	senders, err := s.repo.ListEmailSenders(ctx, &tenantID)
	if err != nil {
		return storeError(err)
	}
	domains, err := s.repo.ListEmailDomains(ctx, &tenantID)
	if err != nil {
		return storeError(err)
	}
	for _, sender := range senders {
		if err := s.removeSender(ctx, sender.EmailSender); err != nil {
			return err
		}
	}
	for _, domain := range domains {
		if err := s.removeDomain(ctx, domain); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) ensure(ctx context.Context, sender *repository.EmailSender, domain *repository.EmailDomain) error {
	name, err := s.backend.EnsureSender(ctx, backend.SenderArgs{
		SenderID: sender.ID, SESTenantName: text(sender.SesTenantName), Domain: domainRef(domain),
	})
	if err != nil {
		return err
	}
	if sender.SesTenantName != nil && *sender.SesTenantName == name {
		return nil
	}
	if err := s.repo.SetEmailSenderSESTenant(ctx, repository.SetEmailSenderSESTenantParams{
		ID: sender.ID, SesTenantName: name,
	}); err != nil {
		return storeError(err)
	}
	sender.SesTenantName = &name
	return nil
}

func (s *Service) sender(ctx context.Context, scope Scope, id uuid.UUID) (repository.GetEmailSenderRow, error) {
	row, err := s.repo.GetEmailSender(ctx, repository.GetEmailSenderParams{ID: id, TenantID: scope.TenantID})
	if errors.Is(err, pgx.ErrNoRows) {
		return row, backend.SenderNotFoundError
	}
	if err != nil {
		return row, storeError(err)
	}
	return row, nil
}

func (s *Service) resolveSettings(ctx context.Context, scope Scope, settings *Settings) (*repository.EmailDomain, *string, error) {
	settings.FromName = HeaderValue(settings.FromName)
	if len(settings.FromName) > maxFromNameLength {
		settings.FromName = strings.ToValidUTF8(settings.FromName[:maxFromNameLength], "")
	}

	var domain *repository.EmailDomain
	if settings.DomainID != nil {
		row, err := s.domain(ctx, scope, *settings.DomainID)
		if err != nil {
			return nil, nil, err
		}
		domain = &row
	}
	if settings.FromEmail == "" {
		return domain, nil, nil
	}
	parsed, err := mail.ParseAddress(settings.FromEmail)
	if err != nil || domain == nil || !onDomain(parsed.Address, domain.Domain) {
		return nil, nil, InvalidFromEmailError
	}
	return domain, &parsed.Address, nil
}

func (s *Service) overLimit(scope Scope, count int64) bool {
	return !scope.Trusted && s.limit > 0 && count >= int64(s.limit)
}

func toSender(row repository.EmailSender, domain, status *string) EmailSender {
	sender := EmailSender{
		ID:           row.ID,
		Name:         row.Name,
		FromName:     row.FromName,
		FromEmail:    row.FromEmail,
		Domain:       domain,
		DomainStatus: status,
		IsDefault:    row.IsDefault,
		Status:       SenderPending,
		CreatedAt:    row.CreatedAt,
	}
	if row.DomainID != nil {
		id := row.DomainID.String()
		sender.DomainID = &id
	}
	if row.SesTenantName != nil {
		sender.Status = SenderReady
	}
	if status != nil && *status == backend.StatusVerified {
		address := defaultAddress(row, *domain)
		sender.Address = &address
	}
	return sender
}

func defaultAddress(sender repository.EmailSender, domain string) string {
	if sender.FromEmail != nil && onDomain(*sender.FromEmail, domain) {
		return *sender.FromEmail
	}
	return sender.Name + "@" + domain
}

func onDomain(address, domain string) bool {
	return strings.EqualFold(address[strings.LastIndex(address, "@")+1:], domain)
}

func domainRef(domain *repository.EmailDomain) *backend.DomainRef {
	if domain == nil {
		return nil
	}
	return &backend.DomainRef{ID: domain.ID, Name: domain.Domain, Verified: domain.Status == backend.StatusVerified}
}

func domainName(domain *repository.EmailDomain) *string {
	if domain == nil {
		return nil
	}
	return &domain.Domain
}

func domainStatus(domain *repository.EmailDomain) *string {
	if domain == nil {
		return nil
	}
	return &domain.Status
}

func text(value *string) string {
	if value == nil {
		return ""
	}
	return *value
}

func storeError(err error) error {
	return fmt.Errorf("%w: %w", StoreError, err)
}

func senderStoreError(err error) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		switch {
		case pgErr.Code == uniqueViolation && pgErr.ConstraintName == defaultConstraint:
			return DefaultChangedError
		case pgErr.Code == uniqueViolation:
			return NameTakenError
		case pgErr.Code == foreignKeyViolation:
			return TenantNotFoundError
		}
	}
	return storeError(err)
}
