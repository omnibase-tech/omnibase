package auth

import (
	"context"

	kratos "github.com/ory/kratos-client-go"
)

type GetAuthErrorInput struct {
	ID string `path:"id"`
}

type GetAuthErrorOutput struct {
	Body *kratos.FlowError
}

func (h *Handler) GetAuthError(ctx context.Context, in *GetAuthErrorInput) (*GetAuthErrorOutput, error) {
	flowError, resp, err := h.kratosPub.FrontendAPI.GetFlowError(ctx).Id(in.ID).Execute()
	if err != nil {
		return nil, kratosRequestError("get auth error", err, resp)
	}
	return &GetAuthErrorOutput{Body: flowError}, nil
}
