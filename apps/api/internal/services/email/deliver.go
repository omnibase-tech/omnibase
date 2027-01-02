package email

import (
	"context"
	"errors"
	"fmt"

	"github.com/google/uuid"

	"api/internal/services/email_senders"
	"api/internal/services/email_senders/backend"
)

type message struct {
	TenantID     uuid.UUID
	Sender       string
	From         string
	To           string
	Subject      string
	HTML         string
	Plain        string
	TemplateType string
	TemplateData any
	Kind         string
}

func (s *Service) deliver(ctx context.Context, msg message) error {
	release, err := s.reserve(ctx)
	if err != nil {
		return err
	}

	delivery, err := s.transmit(ctx, msg)
	if err != nil {
		release()
		return fmt.Errorf("%w: %w", SendError, err)
	}
	s.recordHistory(ctx, msg, delivery)
	return nil
}

func (s *Service) transmit(ctx context.Context, msg message) (*email_senders.Delivery, error) {
	if s.senders != nil {
		delivery, err := s.senders.Deliver(ctx, email_senders.DeliverArgs{
			TenantID: msg.TenantID,
			Sender:   msg.Sender,
			From:     msg.From,
			To:       msg.To,
			Subject:  msg.Subject,
			HTML:     msg.HTML,
			Text:     msg.Plain,
		})
		if msg.Kind == backend.KindAuth && senderIsBlocked(err) {
			delivery, err = nil, nil
		}
		if delivery != nil || err != nil {
			return delivery, err
		}
	}
	if s.project != nil {
		kind := msg.Kind
		if kind == "" {
			kind = backend.KindApp
		}
		messageID, err := s.project.SendProjectEmail(ctx, backend.ProjectEmail{
			Kind: kind, To: msg.To, Subject: email_senders.HeaderValue(msg.Subject), HTML: msg.HTML, Text: msg.Plain,
		})
		if err != nil {
			return nil, err
		}
		return &email_senders.Delivery{MessageID: messageID}, nil
	}
	raw := buildMessageMultipart(s.defaultFrom, msg.To, msg.Subject, msg.HTML, msg.Plain, s.extraHeaders...)
	return nil, s.send(s.defaultFrom, msg.To, raw)
}

func senderIsBlocked(err error) bool {
	return errors.Is(err, backend.MonthlyLimitError) || errors.Is(err, backend.SendingPausedError)
}
