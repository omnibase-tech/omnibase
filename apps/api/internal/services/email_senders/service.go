package email_senders

import (
	"errors"
	"time"

	"api/internal/config"
	"api/internal/database/repository"
	"api/internal/services/email_senders/backend"
	"api/internal/services/email_senders/managed"
	"api/internal/services/email_senders/selfhosted"
)

var (
	NotSupportedError     = errors.New("Email senders need Omnibase Cloud, or SES keys when you host Omnibase yourself")
	InvalidNameError      = errors.New("Sender names can use lowercase letters, numbers and hyphens, up to 50 characters")
	NameTakenError        = errors.New("A sender with this name already exists")
	DomainTakenError      = errors.New("This domain is already on your list")
	TenantLimitError      = errors.New("This tenant has reached its limit")
	TenantNotFoundError   = errors.New("Tenant not found")
	InvalidFromEmailError = errors.New("The sender address must be on the sender's domain")
	DefaultChangedError   = errors.New("The default sender was just changed. Try again")
	StoreError            = errors.New("Failed to save email sender")
)

type Service struct {
	repo    repository.Querier
	backend backend.Backend
	limit   int
	now     func() time.Time
}

type Deps struct {
	Repo    repository.Querier
	Backend backend.Backend
	Limit   int
	Now     func() time.Time
}

func New(deps Deps) *Service {
	now := deps.Now
	if now == nil {
		now = time.Now
	}
	return &Service{repo: deps.Repo, backend: deps.Backend, limit: deps.Limit, now: now}
}

func NewBackend(cfg *config.Config, repo repository.Querier) (backend.Backend, error) {
	if cfg.ManagedHostingConfig.IsManaged {
		return managed.New(&cfg.ManagedHostingConfig)
	}
	if cfg.SESConfig.Enabled() {
		return selfhosted.New(selfhosted.Deps{
			Repo:      repo,
			Config:    cfg.SESConfig,
			FromEmail: cfg.SMTPConfig.FromEmail,
		}), nil
	}
	return nil, nil
}
