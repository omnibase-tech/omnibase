package auth

import (
	"context"
	"fmt"

	"github.com/danielgtaylor/huma/v2"

	"api/internal/handlers"
)

type GetAuthFlowInput struct {
	Type AuthFlowType `path:"type" enum:"login,registration,recovery,verification"`
	ID   string       `path:"id"`
}

type GetAuthFlowOutput struct {
	Body AuthFlow
}

type GetSettingsFlowInput struct {
	handlers.AuthCtx
	ID string `path:"id"`
}

func (h *Handler) GetAuthFlow(ctx context.Context, in *GetAuthFlowInput) (*GetAuthFlowOutput, error) {
	flow, err := h.getFlow(ctx, in.Type, in.ID, "")
	if err != nil {
		return nil, err
	}
	return &GetAuthFlowOutput{Body: *flow}, nil
}

func (h *Handler) GetSettingsFlow(ctx context.Context, in *GetSettingsFlowInput) (*GetAuthFlowOutput, error) {
	if in.SessionToken == "" {
		return nil, huma.Error401Unauthorized("a session token is required for settings flows")
	}
	flow, err := h.getFlow(ctx, AuthFlowSettings, in.ID, in.SessionToken)
	if err != nil {
		return nil, err
	}
	return &GetAuthFlowOutput{Body: *flow}, nil
}

func (h *Handler) getFlow(ctx context.Context, flowType AuthFlowType, id, sessionToken string) (*AuthFlow, error) {
	switch flowType {
	case AuthFlowLogin:
		flow, resp, err := h.kratosPub.FrontendAPI.GetLoginFlow(ctx).Id(id).Execute()
		if err != nil {
			return nil, kratosRequestError("get login flow", err, resp)
		}
		return loginFlowResponse(flow), nil
	case AuthFlowRegistration:
		flow, resp, err := h.kratosPub.FrontendAPI.GetRegistrationFlow(ctx).Id(id).Execute()
		if err != nil {
			return nil, kratosRequestError("get registration flow", err, resp)
		}
		return registrationFlowResponse(flow), nil
	case AuthFlowRecovery:
		flow, resp, err := h.kratosPub.FrontendAPI.GetRecoveryFlow(ctx).Id(id).Execute()
		if err != nil {
			return nil, kratosRequestError("get recovery flow", err, resp)
		}
		return recoveryFlowResponse(flow), nil
	case AuthFlowVerification:
		flow, resp, err := h.kratosPub.FrontendAPI.GetVerificationFlow(ctx).Id(id).Execute()
		if err != nil {
			return nil, kratosRequestError("get verification flow", err, resp)
		}
		return verificationFlowResponse(flow), nil
	case AuthFlowSettings:
		flow, resp, err := h.kratosPub.FrontendAPI.GetSettingsFlow(ctx).Id(id).XSessionToken(sessionToken).Execute()
		if err != nil {
			return nil, kratosRequestError("get settings flow", err, resp)
		}
		return settingsFlowResponse(flow), nil
	default:
		return nil, huma.Error400BadRequest(fmt.Sprintf("unsupported auth flow type %q", flowType))
	}
}
