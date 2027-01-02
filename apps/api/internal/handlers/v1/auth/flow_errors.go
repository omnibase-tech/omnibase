package auth

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"

	"github.com/danielgtaylor/huma/v2"
	kratos "github.com/ory/kratos-client-go"

	"api/internal/logger"
)

func submitError(flowType AuthFlowType, err error, resp *http.Response, initCode string) (*SubmitAuthFlowOutput, error) {
	var apiErr *kratos.GenericOpenAPIError
	if errors.As(err, &apiErr) {
		if resp != nil && canContinueAfterError(flowType, resp.StatusCode) {
			if continues := continuesFromErrorBody(apiErr.Body()); len(continues) > 0 {
				return &SubmitAuthFlowOutput{Body: AuthFlowResult{
					State:    AuthFlowStateContinue,
					Continue: continues,
				}}, nil
			}
		}

		if resp != nil && resp.StatusCode == http.StatusUnprocessableEntity {
			var redirect struct {
				RedirectBrowserTo string `json:"redirect_browser_to"`
			}
			if json.Unmarshal(apiErr.Body(), &redirect) == nil && redirect.RedirectBrowserTo != "" {
				return &SubmitAuthFlowOutput{Body: AuthFlowResult{
					State:      AuthFlowStateRedirect,
					RedirectTo: redirect.RedirectBrowserTo,
					InitCode:   initCode,
				}}, nil
			}
		}

		switch model := apiErr.Model().(type) {
		case kratos.LoginFlow:
			return flowStateResponse(loginFlowResponse(&model)), nil
		case kratos.RegistrationFlow:
			return flowStateResponse(registrationFlowResponse(&model)), nil
		case kratos.RecoveryFlow:
			return flowStateResponse(recoveryFlowResponse(&model)), nil
		case kratos.VerificationFlow:
			return flowStateResponse(verificationFlowResponse(&model)), nil
		case kratos.SettingsFlow:
			return flowStateResponse(settingsFlowResponse(&model)), nil
		case kratos.ErrorBrowserLocationChangeRequired:
			return &SubmitAuthFlowOutput{Body: AuthFlowResult{
				State:      AuthFlowStateRedirect,
				RedirectTo: deref(model.RedirectBrowserTo),
				InitCode:   initCode,
			}}, nil
		case *kratos.ErrorBrowserLocationChangeRequired:
			return &SubmitAuthFlowOutput{Body: AuthFlowResult{
				State:      AuthFlowStateRedirect,
				RedirectTo: deref(model.RedirectBrowserTo),
				InitCode:   initCode,
			}}, nil
		case kratos.ErrorGeneric:
			return nil, kratosRequestError(fmt.Sprintf("submit %s flow", flowType), err, resp)
		}
	}
	return nil, kratosRequestError(fmt.Sprintf("submit %s flow", flowType), err, resp)
}

func canContinueAfterError(flowType AuthFlowType, status int) bool {
	return status == http.StatusBadRequest ||
		(flowType == AuthFlowLogin && status == http.StatusForbidden)
}

func flowStateResponse(flow *AuthFlow) *SubmitAuthFlowOutput {
	return &SubmitAuthFlowOutput{Body: AuthFlowResult{
		State: AuthFlowStateFlow,
		Flow:  flow,
	}}
}

func kratosRequestError(action string, err error, resp *http.Response) error {
	status := http.StatusBadGateway
	if resp != nil {
		status = resp.StatusCode
	}
	fields := []any{"action", action, "status", status, "message", kratosErrorMessage(err)}
	if status >= 400 && status < 500 {
		logger.Logger.Warn("Kratos request failed", fields...)
	} else {
		logger.Logger.Error("Kratos request failed", fields...)
	}

	switch status {
	case http.StatusBadRequest:
		return huma.Error400BadRequest(kratosErrorMessage(err))
	case http.StatusUnauthorized:
		return huma.Error401Unauthorized(kratosErrorMessage(err))
	case http.StatusForbidden:
		return huma.Error403Forbidden(kratosErrorMessage(err))
	case http.StatusNotFound:
		return huma.Error404NotFound(kratosErrorMessage(err))
	case http.StatusGone:
		return huma.Error410Gone(kratosErrorMessage(err))
	case http.StatusUnprocessableEntity:
		return huma.Error422UnprocessableEntity(kratosErrorMessage(err))
	default:
		return huma.Error502BadGateway("auth service request failed")
	}
}

func kratosErrorMessage(err error) string {
	var apiErr *kratos.GenericOpenAPIError
	if errors.As(err, &apiErr) {
		var generic kratos.ErrorGeneric
		if json.Unmarshal(apiErr.Body(), &generic) == nil && generic.Error.Message != "" {
			return generic.Error.Message
		}
		if apiErr.Error() != "" {
			return apiErr.Error()
		}
	}
	return "auth service request failed"
}
