package auth

import (
	"context"

	kratos "github.com/ory/kratos-client-go"
)

type ExchangeSessionTokenInput struct {
	InitCode     string `query:"init_code" required:"true"`
	ReturnToCode string `query:"return_to_code" required:"true"`
}

type ExchangeSessionTokenResponse struct {
	SessionToken string             `json:"session_token" required:"true"`
	Session      *kratos.Session    `json:"session" required:"true"`
	Continue     []AuthFlowContinue `json:"continue,omitempty"`
}

type ExchangeSessionTokenOutput struct {
	Body ExchangeSessionTokenResponse
}

func (h *Handler) ExchangeSessionToken(ctx context.Context, in *ExchangeSessionTokenInput) (*ExchangeSessionTokenOutput, error) {
	login, resp, err := h.kratosPub.FrontendAPI.ExchangeSessionToken(ctx).
		InitCode(in.InitCode).
		ReturnToCode(in.ReturnToCode).
		Execute()
	if err != nil {
		return nil, kratosRequestError("exchange session token", err, resp)
	}

	return &ExchangeSessionTokenOutput{Body: ExchangeSessionTokenResponse{
		SessionToken: deref(login.SessionToken),
		Session:      &login.Session,
		Continue:     authFlowContinues(login.ContinueWith),
	}}, nil
}
