package email

import (
	"context"
	"encoding/json"

	"github.com/google/uuid"

	"api/internal/database/repository"
	"api/internal/logger"
	"api/internal/services/email_senders"
)

func (s *Service) recordHistory(ctx context.Context, msg message, delivery *email_senders.Delivery) {
	if s.repo == nil {
		return
	}

	params := repository.RecordEmailSendParams{
		ToEmail:       msg.To,
		Subject:       msg.Subject,
		HtmlBody:      msg.HTML,
		PlaintextBody: msg.Plain,
	}
	if msg.TenantID != uuid.Nil {
		id := msg.TenantID.String()
		params.TenantID = &id
	}
	if msg.TemplateType != "" {
		params.TemplateType = &msg.TemplateType
	}
	if delivery != nil {
		if delivery.SenderID != uuid.Nil {
			params.SenderID = &delivery.SenderID
		}
		params.ProviderMessageID = &delivery.MessageID
	}
	if msg.TemplateData != nil {
		encoded, err := json.Marshal(msg.TemplateData)
		if err != nil {
			logger.Logger.Warn("Failed to marshal email template data", "template", msg.TemplateType, "error", err)
		} else {
			params.TemplateData = encoded
		}
	}

	if _, err := s.repo.RecordEmailSend(ctx, params); err != nil {
		logger.Logger.Error("Failed to record email history",
			"to", msg.To,
			"template", msg.TemplateType,
			"error", err)
	}
}
