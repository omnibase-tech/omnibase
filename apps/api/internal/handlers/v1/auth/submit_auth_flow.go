package auth

import (
	"context"
	"fmt"

	"github.com/danielgtaylor/huma/v2"

	"api/internal/handlers"
)

type SubmitAuthFlowRequest struct {
	Method       string         `json:"method" enum:"password,oidc,profile,code,link,totp,lookup_secret" example:"password"`
	Identifier   string         `json:"identifier,omitempty" example:"user@example.com"`
	Password     string         `json:"password,omitempty"`
	Provider     string         `json:"provider,omitempty" example:"github"`
	Traits       map[string]any `json:"traits,omitempty"`
	Code         string         `json:"code,omitempty"`
	Email        string         `json:"email,omitempty" format:"email"`
	TotpCode     string         `json:"totp_code,omitempty"`
	LookupSecret string         `json:"lookup_secret,omitempty"`
	InitCode     string         `json:"init_code,omitempty"`
	Token        string         `json:"token,omitempty"`
}

type SubmitAuthFlowInput struct {
	Type AuthFlowType `path:"type" enum:"login,registration,recovery,verification"`
	ID   string       `path:"id"`
	Body SubmitAuthFlowRequest
}

type SubmitSettingsFlowInput struct {
	handlers.AuthCtx
	ID   string `path:"id"`
	Body SubmitAuthFlowRequest
}

type SubmitAuthFlowOutput struct {
	Body AuthFlowResult
}

func (h *Handler) SubmitAuthFlow(ctx context.Context, in *SubmitAuthFlowInput) (*SubmitAuthFlowOutput, error) {
	return h.submitFlow(ctx, in.Type, in.ID, in.Body, "")
}

func (h *Handler) SubmitSettingsFlow(ctx context.Context, in *SubmitSettingsFlowInput) (*SubmitAuthFlowOutput, error) {
	if in.SessionToken == "" {
		return nil, huma.Error401Unauthorized("a session token is required for settings flows")
	}
	return h.submitFlow(ctx, AuthFlowSettings, in.ID, in.Body, in.SessionToken)
}

func (h *Handler) submitFlow(ctx context.Context, flowType AuthFlowType, id string, body SubmitAuthFlowRequest, sessionToken string) (*SubmitAuthFlowOutput, error) {
	switch flowType {
	case AuthFlowLogin:
		return h.submitLogin(ctx, id, body)
	case AuthFlowRegistration:
		return h.submitRegistration(ctx, id, body)
	case AuthFlowRecovery:
		return h.submitRecovery(ctx, id, body)
	case AuthFlowVerification:
		return h.submitVerification(ctx, id, body)
	case AuthFlowSettings:
		return h.submitSettings(ctx, id, body, sessionToken)
	default:
		return nil, huma.Error400BadRequest(fmt.Sprintf("unsupported auth flow type %q", flowType))
	}
}

func (h *Handler) submitLogin(ctx context.Context, id string, body SubmitAuthFlowRequest) (*SubmitAuthFlowOutput, error) {
	update, err := loginUpdateBody(body)
	if err != nil {
		return nil, err
	}

	login, resp, err := h.kratosPub.FrontendAPI.UpdateLoginFlow(ctx).Flow(id).UpdateLoginFlowBody(update).Execute()
	if err != nil {
		return submitError(AuthFlowLogin, err, resp, body.InitCode)
	}

	result := AuthFlowResult{
		State:        AuthFlowStateSession,
		SessionToken: deref(login.SessionToken),
		Session:      &login.Session,
	}
	if len(login.ContinueWith) > 0 {
		result.Continue = authFlowContinues(login.ContinueWith)
		if result.SessionToken == "" {
			result.State = AuthFlowStateContinue
		}
	}
	return &SubmitAuthFlowOutput{Body: result}, nil
}

func (h *Handler) submitRegistration(ctx context.Context, id string, body SubmitAuthFlowRequest) (*SubmitAuthFlowOutput, error) {
	update, err := registrationUpdateBody(body)
	if err != nil {
		return nil, err
	}

	registration, resp, err := h.kratosPub.FrontendAPI.UpdateRegistrationFlow(ctx).Flow(id).UpdateRegistrationFlowBody(update).Execute()
	if err != nil {
		return submitError(AuthFlowRegistration, err, resp, body.InitCode)
	}

	result := AuthFlowResult{
		State:        AuthFlowStateSession,
		SessionToken: deref(registration.SessionToken),
		Session:      registration.Session,
	}
	if len(registration.ContinueWith) > 0 {
		result.Continue = authFlowContinues(registration.ContinueWith)
		if result.SessionToken == "" {
			result.State = AuthFlowStateContinue
		}
	}
	return &SubmitAuthFlowOutput{Body: result}, nil
}

func (h *Handler) submitRecovery(ctx context.Context, id string, body SubmitAuthFlowRequest) (*SubmitAuthFlowOutput, error) {
	update, err := recoveryUpdateBody(body)
	if err != nil {
		return nil, err
	}

	req := h.kratosPub.FrontendAPI.UpdateRecoveryFlow(ctx).Flow(id).UpdateRecoveryFlowBody(update)
	if body.Token != "" {
		req = req.Token(body.Token)
	}
	flow, resp, err := req.Execute()
	if err != nil {
		return submitError(AuthFlowRecovery, err, resp, body.InitCode)
	}
	result := AuthFlowResult{State: AuthFlowStateFlow, Flow: recoveryFlowResponse(flow)}
	if len(flow.ContinueWith) > 0 {
		result.State = AuthFlowStateContinue
		result.Continue = authFlowContinues(flow.ContinueWith)
	}
	return &SubmitAuthFlowOutput{Body: result}, nil
}

func (h *Handler) submitVerification(ctx context.Context, id string, body SubmitAuthFlowRequest) (*SubmitAuthFlowOutput, error) {
	update, err := verificationUpdateBody(body)
	if err != nil {
		return nil, err
	}

	req := h.kratosPub.FrontendAPI.UpdateVerificationFlow(ctx).Flow(id).UpdateVerificationFlowBody(update)
	if body.Token != "" {
		req = req.Token(body.Token)
	}
	flow, resp, err := req.Execute()
	if err != nil {
		return submitError(AuthFlowVerification, err, resp, body.InitCode)
	}
	return &SubmitAuthFlowOutput{Body: AuthFlowResult{State: AuthFlowStateFlow, Flow: verificationFlowResponse(flow)}}, nil
}

func (h *Handler) submitSettings(ctx context.Context, id string, body SubmitAuthFlowRequest, sessionToken string) (*SubmitAuthFlowOutput, error) {
	update, err := settingsUpdateBody(body)
	if err != nil {
		return nil, err
	}

	flow, resp, err := h.kratosPub.FrontendAPI.UpdateSettingsFlow(ctx).Flow(id).UpdateSettingsFlowBody(update).XSessionToken(sessionToken).Execute()
	if err != nil {
		return submitError(AuthFlowSettings, err, resp, body.InitCode)
	}
	return &SubmitAuthFlowOutput{Body: AuthFlowResult{State: AuthFlowStateFlow, Flow: settingsFlowResponse(flow)}}, nil
}
