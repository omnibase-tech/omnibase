package email

import (
	"context"
	"fmt"

	"api/internal/services/email_senders/backend"
)

type SendAuthEmailArgs struct {
	To           string
	Subject      string
	HTML         string
	Plain        string
	TemplateType string
	TemplateData map[string]any
}

func (s *Service) SendAuthEmail(ctx context.Context, args SendAuthEmailArgs) error {
	msg := message{
		Kind:         backend.KindAuth,
		To:           args.To,
		Subject:      args.Subject,
		HTML:         args.HTML,
		Plain:        args.Plain,
		TemplateType: args.TemplateType,
	}
	delivery, err := s.transmit(ctx, msg)
	if err != nil {
		return fmt.Errorf("%w: %w", SendError, err)
	}

	hide := newRedactor(args.TemplateData)
	msg.Subject = hide.redact(msg.Subject)
	msg.HTML = hide.redact(msg.HTML)
	msg.Plain = hide.redact(msg.Plain)
	s.recordHistory(ctx, msg, delivery)
	return nil
}
