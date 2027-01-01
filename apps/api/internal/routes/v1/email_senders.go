package v1

import (
	"fmt"
	"net/http"

	"github.com/danielgtaylor/huma/v2"

	"api/internal/authn"
	"api/internal/config"
	"api/internal/database/repository"
	"api/internal/handlers/v1/email"
	"api/internal/services/email_senders"
)

func newEmailSenders(cfg *config.Config, repo repository.Querier) *email_senders.Service {
	backend, err := email_senders.NewBackend(cfg, repo)
	if err != nil {
		panic(fmt.Sprintf("Failed to initialize email senders: %s", err))
	}
	return email_senders.New(email_senders.Deps{
		Repo:    repo,
		Backend: backend,
		Limit:   cfg.SMTPConfig.SenderLimit,
	})
}

func setUpEmailSenderRoutes(api huma.API, d Deps, handler *email.Handler, tenantPermission func(string) huma.Middlewares) {
	tags := []string{"Email"}

	register(api, d.Auth, huma.Operation{
		OperationID: "listEmailSenders", Method: http.MethodGet, Path: "/api/v1/email/senders",
		Errors: []int{401, 403}, Summary: "List email senders", Tags: tags,
	}, authn.AuthSessionOrBackendKey, tenantPermission("manage_email_senders"), handler.ListSenders)

	register(api, d.Auth, huma.Operation{
		OperationID: "createEmailSender", Method: http.MethodPost, Path: "/api/v1/email/senders",
		Errors: []int{400, 401, 403, 404, 409, 503}, Summary: "Create an email sender", Tags: tags,
		Description: "A tenant's first sender becomes its default. With `X-Service-Key` and no `X-Tenant-Id`, the sender belongs to the project itself.",
	}, authn.AuthSessionOrBackendKey, tenantPermission("manage_email_senders"), handler.CreateSender)

	register(api, d.Auth, huma.Operation{
		OperationID: "updateEmailSender", Method: http.MethodPut, Path: "/api/v1/email/senders/{sender_id}",
		Errors: []int{400, 401, 403, 404, 409, 503}, Summary: "Update an email sender", Tags: tags,
		Description: "Replaces all of the sender's settings. Settings you leave out are cleared.",
	}, authn.AuthSessionOrBackendKey, tenantPermission("manage_email_senders"), handler.UpdateSender)

	register(api, d.Auth, huma.Operation{
		OperationID: "deleteEmailSender", Method: http.MethodDelete, Path: "/api/v1/email/senders/{sender_id}",
		Errors: []int{401, 403, 404, 503}, Summary: "Delete an email sender", Tags: tags,
	}, authn.AuthSessionOrBackendKey, tenantPermission("manage_email_senders"), handler.DeleteSender)

	register(api, d.Auth, huma.Operation{
		OperationID: "getEmailSenderUsage", Method: http.MethodGet, Path: "/api/v1/email/senders/{sender_id}/usage",
		Errors: []int{401, 403, 404, 503}, Summary: "Get sent, bounced and complaint counts for a sender", Tags: tags,
	}, authn.AuthSessionOrBackendKey, tenantPermission("manage_email_senders"), handler.SenderUsage)

	register(api, d.Auth, huma.Operation{
		OperationID: "listEmailDomains", Method: http.MethodGet, Path: "/api/v1/email/domains",
		Errors: []int{401, 403}, Summary: "List email domains", Tags: tags,
	}, authn.AuthSessionOrBackendKey, tenantPermission("manage_email_domains"), handler.ListDomains)

	register(api, d.Auth, huma.Operation{
		OperationID: "createEmailDomain", Method: http.MethodPost, Path: "/api/v1/email/domains",
		Errors: []int{400, 401, 403, 404, 409, 503}, Summary: "Add an email domain", Tags: tags,
		Description: "Returns the DNS records the domain's owner has to add.",
	}, authn.AuthSessionOrBackendKey, tenantPermission("manage_email_domains"), handler.CreateDomain)

	register(api, d.Auth, huma.Operation{
		OperationID: "getEmailDomain", Method: http.MethodGet, Path: "/api/v1/email/domains/{domain_id}",
		Errors: []int{401, 403, 404}, Summary: "Get an email domain", Tags: tags,
	}, authn.AuthSessionOrBackendKey, tenantPermission("manage_email_domains"), handler.GetDomain)

	register(api, d.Auth, huma.Operation{
		OperationID: "checkEmailDomain", Method: http.MethodPost, Path: "/api/v1/email/domains/{domain_id}/check",
		Errors: []int{401, 403, 404, 409, 503}, Summary: "Check an email domain's DNS records now", Tags: tags,
	}, authn.AuthSessionOrBackendKey, tenantPermission("manage_email_domains"), handler.CheckDomain)

	register(api, d.Auth, huma.Operation{
		OperationID: "deleteEmailDomain", Method: http.MethodDelete, Path: "/api/v1/email/domains/{domain_id}",
		Errors: []int{401, 403, 404, 503}, Summary: "Delete an email domain", Tags: tags,
	}, authn.AuthSessionOrBackendKey, tenantPermission("manage_email_domains"), handler.DeleteDomain)
}
