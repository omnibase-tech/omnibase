package email

import (
	"context"

	"github.com/google/uuid"

	"api/internal/handlers"
	"api/internal/services/email_senders"
	"api/internal/services/email_senders/backend"
)

type UpdateEmailSenderRequest struct {
	FromName  string     `json:"from_name,omitempty" maxLength:"100" example:"Acme Billing" doc:"Name shown next to the address"`
	FromEmail string     `json:"from_email,omitempty" example:"billing@mail.example.com" doc:"Address on the sender's domain. Defaults to the sender's name at that domain."`
	DomainID  *uuid.UUID `json:"domain_id,omitempty" doc:"Domain to send from. Leave it out to use the project's address."`
	IsDefault bool       `json:"is_default,omitempty" doc:"Use this sender when a send doesn't name one"`
}

func (s UpdateEmailSenderRequest) settings() email_senders.Settings {
	return email_senders.Settings{
		FromName: s.FromName, FromEmail: s.FromEmail, DomainID: s.DomainID, IsDefault: s.IsDefault,
	}
}

type CreateEmailSenderRequest struct {
	Name string `json:"name" required:"true" maxLength:"50" pattern:"^[a-z0-9]([a-z0-9-]{0,48}[a-z0-9])?$" example:"billing"`
	UpdateEmailSenderRequest
}

type CreateSenderInput struct {
	handlers.AuthCtx
	Body CreateEmailSenderRequest
}

type UpdateSenderInput struct {
	handlers.AuthCtx
	SenderID uuid.UUID `path:"sender_id"`
	Body     UpdateEmailSenderRequest
}

type SenderIDInput struct {
	handlers.AuthCtx
	SenderID uuid.UUID `path:"sender_id"`
}

type SenderUsageInput struct {
	handlers.AuthCtx
	SenderID uuid.UUID `path:"sender_id"`
	Days     int       `query:"days" default:"30" minimum:"1" maximum:"90"`
}

type ListSendersInput struct {
	handlers.AuthCtx
}

type EmailSenderOutput struct {
	Body email_senders.EmailSender
}

type ListEmailSendersResponse struct {
	Senders []email_senders.EmailSender `json:"senders"`
}

type ListSendersOutput struct {
	Body ListEmailSendersResponse
}

type SenderUsageOutput struct {
	Body backend.EmailSenderUsage
}

type DeleteEmailSenderResponse struct {
	Message string `json:"message"`
}

type DeleteSenderOutput struct {
	Body DeleteEmailSenderResponse
}

func (h *Handler) ListSenders(ctx context.Context, in *ListSendersInput) (*ListSendersOutput, error) {
	scope, err := senderScope(in.AuthCtx)
	if err != nil {
		return nil, err
	}
	senders, err := h.senders.ListSenders(ctx, scope)
	if err != nil {
		return nil, senderError(err)
	}
	return &ListSendersOutput{Body: ListEmailSendersResponse{Senders: senders}}, nil
}

func (h *Handler) CreateSender(ctx context.Context, in *CreateSenderInput) (*EmailSenderOutput, error) {
	scope, err := senderScope(in.AuthCtx)
	if err != nil {
		return nil, err
	}
	sender, err := h.senders.CreateSender(ctx, scope, in.Body.Name, in.Body.settings())
	if err != nil {
		return nil, senderError(err)
	}
	return &EmailSenderOutput{Body: *sender}, nil
}

func (h *Handler) UpdateSender(ctx context.Context, in *UpdateSenderInput) (*EmailSenderOutput, error) {
	scope, err := senderScope(in.AuthCtx)
	if err != nil {
		return nil, err
	}
	sender, err := h.senders.UpdateSender(ctx, scope, in.SenderID, in.Body.settings())
	if err != nil {
		return nil, senderError(err)
	}
	return &EmailSenderOutput{Body: *sender}, nil
}

func (h *Handler) DeleteSender(ctx context.Context, in *SenderIDInput) (*DeleteSenderOutput, error) {
	scope, err := senderScope(in.AuthCtx)
	if err != nil {
		return nil, err
	}
	if err := h.senders.DeleteSender(ctx, scope, in.SenderID); err != nil {
		return nil, senderError(err)
	}
	return &DeleteSenderOutput{Body: DeleteEmailSenderResponse{Message: "Email sender deleted"}}, nil
}

func (h *Handler) SenderUsage(ctx context.Context, in *SenderUsageInput) (*SenderUsageOutput, error) {
	scope, err := senderScope(in.AuthCtx)
	if err != nil {
		return nil, err
	}
	usage, err := h.senders.SenderUsage(ctx, scope, in.SenderID, in.Days)
	if err != nil {
		return nil, senderError(err)
	}
	return &SenderUsageOutput{Body: *usage}, nil
}
