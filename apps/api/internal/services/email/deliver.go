package email

import (
	"context"
	"fmt"

	"github.com/google/uuid"

	"api/internal/services/email_senders"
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
		if delivery != nil || err != nil {
			return delivery, err
		}
	}
	raw := buildMessageMultipart(s.defaultFrom, msg.To, msg.Subject, msg.HTML, msg.Plain, s.extraHeaders...)
	return nil, s.send(s.defaultFrom, msg.To, raw)
}
