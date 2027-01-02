package v1

import (
	"fmt"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"

	"api/internal/config"
	"api/internal/database/repository"
	"api/internal/handlers/v1/email"
	emailsvc "api/internal/services/email"
	"api/internal/services/email_senders"
	"api/internal/services/email_senders/managed"
	"api/internal/services/managed_limits"
)

func newEmailService(cfg *config.Config, repo repository.Querier, senders *email_senders.Service) *emailsvc.Service {
	deps := emailsvc.Deps{
		Repo:          repo,
		Senders:       senders,
		CapSource:     managed_limits.CapSource(cfg),
		ConnectionURI: cfg.SMTPConfig.ConnectionURI,
		DefaultFrom:   cfg.SMTPConfig.FromEmail,
		ExtraHeaders:  cfg.SMTPConfig.ExtraHeaders,
	}
	if cfg.ManagedHostingConfig.IsManaged {
		project, err := managed.New(&cfg.ManagedHostingConfig)
		if err != nil {
			panic(fmt.Sprintf("Failed to initialize project email: %s", err))
		}
		deps.Project = project
	}
	service, err := emailsvc.New(deps)
	if err != nil {
		panic(fmt.Sprintf("Failed to initialize email service: %s", err))
	}
	return service
}

func SetUpInternalEmailRoutes(r gin.IRoutes, cfg *config.Config, pool *pgxpool.Pool) {
	repo := repository.New(pool)
	handler := email.NewInternal(email.InternalDeps{
		Mailer:     newEmailService(cfg, repo, newEmailSenders(cfg, repo)),
		ServiceKey: cfg.APIServiceKey,
	})
	r.POST("/internal/auth-emails", handler.SendAuthEmail)
}
