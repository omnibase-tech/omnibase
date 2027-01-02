package email

import (
	"errors"
	"net/http"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"

	"api/internal/authn"
	"api/internal/handlers"
	"api/internal/logger"
	"api/internal/services/email"
	"api/internal/services/email_senders"
	"api/internal/services/email_senders/backend"
)

func senderScope(auth handlers.AuthCtx) (email_senders.Scope, error) {
	trusted := auth.Method == authn.AuthServiceKey
	if auth.TenantID == uuid.Nil {
		if !trusted {
			return email_senders.Scope{}, huma.Error403Forbidden("Tenant context required")
		}
		return email_senders.Scope{Trusted: true}, nil
	}
	id := auth.TenantID.String()
	return email_senders.Scope{TenantID: &id, Trusted: trusted}, nil
}

var senderFailures = []struct {
	err    error
	status int
}{
	{backend.SenderNotFoundError, http.StatusNotFound},
	{backend.DomainNotFoundError, http.StatusNotFound},
	{email_senders.TenantNotFoundError, http.StatusNotFound},
	{backend.InvalidDomainError, http.StatusBadRequest},
	{backend.FromNotAllowedError, http.StatusBadRequest},
	{backend.RejectedError, http.StatusBadRequest},
	{email_senders.InvalidNameError, http.StatusBadRequest},
	{email_senders.InvalidFromEmailError, http.StatusBadRequest},
	{email_senders.NotSupportedError, http.StatusBadRequest},
	{backend.SendingPausedError, http.StatusForbidden},
	{backend.SenderLimitError, http.StatusForbidden},
	{backend.DomainLimitError, http.StatusForbidden},
	{email_senders.TenantLimitError, http.StatusForbidden},
	{backend.DomainUnavailableError, http.StatusConflict},
	{email_senders.NameTakenError, http.StatusConflict},
	{email_senders.DomainTakenError, http.StatusConflict},
	{email_senders.DefaultChangedError, http.StatusConflict},
	{backend.MonthlyLimitError, http.StatusTooManyRequests},
	{email.ErrMonthlyLimitExceeded, http.StatusTooManyRequests},
	{backend.UnavailableError, http.StatusServiceUnavailable},
}

func sendFailure(err error) error {
	for _, failure := range senderFailures {
		if errors.Is(err, failure.err) {
			message := failure.err.Error()
			if failure.status == http.StatusTooManyRequests {
				message = "Email monthly limit reached"
			}
			return huma.NewError(failure.status, message)
		}
	}
	return nil
}

func senderError(err error) error {
	failure := sendFailure(err)
	if failure == nil || errors.Is(err, backend.UnavailableError) {
		logger.Logger.Error("Email sender request failed", "error", err)
	}
	if failure == nil {
		return huma.Error500InternalServerError(email_senders.StoreError.Error())
	}
	return failure
}
