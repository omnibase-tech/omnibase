package auth

import (
	"context"
	"fmt"

	"github.com/danielgtaylor/huma/v2"

	"api/internal/handlers"
)

type CreateAuthFlowRequest struct {
	ReturnTo string `json:"return_to,omitempty" example:"https://app.example.com/auth/callback"`
}

type CreateAuthFlowInput struct {
	Type AuthFlowType `path:"type" enum:"login,registration,recovery,verification"`
	Body CreateAuthFlowRequest
}

type CreateAuthFlowOutput struct {
	Body AuthFlow
}

type CreateSettingsFlowInput struct {
	handlers.AuthCtx
	Body CreateAuthFlowRequest
}

func (h *Handler) CreateAuthFlow(ctx context.Context, in *CreateAuthFlowInput) (*CreateAuthFlowOutput, error) {
	flow, err := h.createFlow(ctx, in.Type, in.Body.ReturnTo, "")
	if err != nil {
		return nil, err
	}
	return &CreateAuthFlowOutput{Body: *flow}, nil
}

func (h *Handler) CreateSettingsFlow(ctx context.Context, in *CreateSettingsFlowInput) (*CreateAuthFlowOutput, error) {
	if in.SessionToken == "" {
		return nil, huma.Error401Unauthorized("a session token is required for settings flows")
	}
	flow, err := h.createFlow(ctx, AuthFlowSettings, "", in.SessionToken)
	if err != nil {
		return nil, err
	}
	return &CreateAuthFlowOutput{Body: *flow}, nil
}

func (h *Handler) createFlow(ctx context.Context, flowType AuthFlowType, returnTo, sessionToken string) (*AuthFlow, error) {
	switch flowType {
	case AuthFlowLogin:
		req := h.kratosPub.FrontendAPI.CreateNativeLoginFlow(ctx).ReturnSessionTokenExchangeCode(true)
		if returnTo != "" {
			req = req.ReturnTo(returnTo)
		}
		flow, resp, err := req.Execute()
		if err != nil {
			return nil, kratosRequestError("create login flow", err, resp)
		}
		return loginFlowResponse(flow), nil
	case AuthFlowRegistration:
		req := h.kratosPub.FrontendAPI.CreateNativeRegistrationFlow(ctx).ReturnSessionTokenExchangeCode(true)
		if returnTo != "" {
			req = req.ReturnTo(returnTo)
		}
		flow, resp, err := req.Execute()
		if err != nil {
			return nil, kratosRequestError("create registration flow", err, resp)
		}
		return registrationFlowResponse(flow), nil
	case AuthFlowRecovery:
		flow, resp, err := h.kratosPub.FrontendAPI.CreateNativeRecoveryFlow(ctx).Execute()
		if err != nil {
			return nil, kratosRequestError("create recovery flow", err, resp)
		}
		return recoveryFlowResponse(flow), nil
	case AuthFlowVerification:
		req := h.kratosPub.FrontendAPI.CreateNativeVerificationFlow(ctx)
		if returnTo != "" {
			req = req.ReturnTo(returnTo)
		}
		flow, resp, err := req.Execute()
		if err != nil {
			return nil, kratosRequestError("create verification flow", err, resp)
		}
		return verificationFlowResponse(flow), nil
	case AuthFlowSettings:
		flow, resp, err := h.kratosPub.FrontendAPI.CreateNativeSettingsFlow(ctx).XSessionToken(sessionToken).Execute()
		if err != nil {
			return nil, kratosRequestError("create settings flow", err, resp)
		}
		return settingsFlowResponse(flow), nil
	default:
		return nil, huma.Error400BadRequest(fmt.Sprintf("unsupported auth flow type %q", flowType))
	}
}
