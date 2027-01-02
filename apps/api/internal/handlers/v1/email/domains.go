package email

import (
	"context"

	"github.com/google/uuid"

	"api/internal/handlers"
	"api/internal/services/email_senders"
)

type CreateEmailDomainRequest struct {
	Domain string `json:"domain" required:"true" maxLength:"200" example:"mail.example.com"`
}

type CreateDomainInput struct {
	handlers.AuthCtx
	Body CreateEmailDomainRequest
}

type DomainIDInput struct {
	handlers.AuthCtx
	DomainID uuid.UUID `path:"domain_id"`
}

type ListDomainsInput struct {
	handlers.AuthCtx
}

type EmailDomainOutput struct {
	Body email_senders.EmailDomain
}

type ListEmailDomainsResponse struct {
	Domains []email_senders.EmailDomain `json:"domains"`
}

type ListDomainsOutput struct {
	Body ListEmailDomainsResponse
}

type DeleteEmailDomainResponse struct {
	Message string `json:"message"`
}

type DeleteDomainOutput struct {
	Body DeleteEmailDomainResponse
}

func (h *Handler) ListDomains(ctx context.Context, in *ListDomainsInput) (*ListDomainsOutput, error) {
	scope, err := senderScope(in.AuthCtx)
	if err != nil {
		return nil, err
	}
	domains, err := h.senders.ListDomains(ctx, scope)
	if err != nil {
		return nil, senderError(err)
	}
	return &ListDomainsOutput{Body: ListEmailDomainsResponse{Domains: domains}}, nil
}

func (h *Handler) CreateDomain(ctx context.Context, in *CreateDomainInput) (*EmailDomainOutput, error) {
	scope, err := senderScope(in.AuthCtx)
	if err != nil {
		return nil, err
	}
	domain, err := h.senders.CreateDomain(ctx, scope, in.Body.Domain)
	if err != nil {
		return nil, senderError(err)
	}
	return &EmailDomainOutput{Body: *domain}, nil
}

func (h *Handler) GetDomain(ctx context.Context, in *DomainIDInput) (*EmailDomainOutput, error) {
	return h.domain(ctx, in, h.senders.GetDomain)
}

func (h *Handler) CheckDomain(ctx context.Context, in *DomainIDInput) (*EmailDomainOutput, error) {
	return h.domain(ctx, in, h.senders.CheckDomain)
}

func (h *Handler) domain(
	ctx context.Context,
	in *DomainIDInput,
	load func(context.Context, email_senders.Scope, uuid.UUID) (*email_senders.EmailDomain, error),
) (*EmailDomainOutput, error) {
	scope, err := senderScope(in.AuthCtx)
	if err != nil {
		return nil, err
	}
	domain, err := load(ctx, scope, in.DomainID)
	if err != nil {
		return nil, senderError(err)
	}
	return &EmailDomainOutput{Body: *domain}, nil
}

func (h *Handler) DeleteDomain(ctx context.Context, in *DomainIDInput) (*DeleteDomainOutput, error) {
	scope, err := senderScope(in.AuthCtx)
	if err != nil {
		return nil, err
	}
	if err := h.senders.DeleteDomain(ctx, scope, in.DomainID); err != nil {
		return nil, senderError(err)
	}
	return &DeleteDomainOutput{Body: DeleteEmailDomainResponse{Message: "Email domain deleted"}}, nil
}
