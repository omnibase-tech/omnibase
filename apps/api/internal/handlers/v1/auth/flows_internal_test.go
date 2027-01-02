package auth

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/danielgtaylor/huma/v2"
	kratos "github.com/ory/kratos-client-go"
	"github.com/stretchr/testify/require"
)

func TestContinuesFromErrorBody(t *testing.T) {
	body := []byte(`{
		"error": {
			"code": 400,
			"details": {
				"continue_with": [
					{
						"action": "show_verification_ui",
						"flow": {
							"id": "verification-flow-id",
							"url": "http://localhost:3000/auth/verification?flow=verification-flow-id"
						}
					}
				]
			}
		}
	}`)

	continues := continuesFromErrorBody(body)

	require.Len(t, continues, 1)
	require.Equal(t, "show_verification_ui", continues[0].Action)
	require.Equal(t, "verification-flow-id", continues[0].FlowID)
	require.Equal(t, "http://localhost:3000/auth/verification?flow=verification-flow-id", continues[0].FlowURL)
}

func TestContinuesFromErrorBodyWithoutContinue(t *testing.T) {
	require.Empty(t, continuesFromErrorBody([]byte(`{"error":{"code":400}}`)))
	require.Empty(t, continuesFromErrorBody(nil))
}

func submitLoginAgainstKratos(t *testing.T, status int, body string) (*SubmitAuthFlowOutput, error) {
	t.Helper()

	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(status)
		_, _ = w.Write([]byte(body))
	}))
	t.Cleanup(server.Close)

	cfg := kratos.NewConfiguration()
	cfg.Servers = kratos.ServerConfigurations{{URL: server.URL}}
	handler := New(Deps{KratosPub: kratos.NewAPIClient(cfg)})

	return handler.SubmitAuthFlow(context.Background(), &SubmitAuthFlowInput{
		Type: AuthFlowLogin,
		ID:   "login-flow-id",
		Body: SubmitAuthFlowRequest{
			Method:     "password",
			Identifier: "user@example.com",
			Password:   "password-1234",
		},
	})
}

func TestSubmitLogin_UnverifiedAddressContinuesToVerification(t *testing.T) {
	out, err := submitLoginAgainstKratos(t, http.StatusForbidden, `{
		"error": {
			"id": "session_verified_address_required",
			"code": 400,
			"message": "your email or phone address is not yet verified",
			"details": {
				"continue_with": [
					{
						"action": "show_verification_ui",
						"flow": {"id": "verification-flow-id", "verifiable_address": "user@example.com"}
					}
				]
			}
		}
	}`)

	require.NoError(t, err)
	require.Equal(t, AuthFlowStateContinue, out.Body.State)
	require.Empty(t, out.Body.SessionToken)
	require.Len(t, out.Body.Continue, 1)
	require.Equal(t, "show_verification_ui", out.Body.Continue[0].Action)
	require.Equal(t, "verification-flow-id", out.Body.Continue[0].FlowID)
}

func TestSubmitLogin_ForbiddenWithoutContinueIsAnError(t *testing.T) {
	_, err := submitLoginAgainstKratos(t, http.StatusForbidden, `{"error": {"code": 403, "message": "forbidden"}}`)

	var statusErr huma.StatusError
	require.ErrorAs(t, err, &statusErr)
	require.Equal(t, http.StatusForbidden, statusErr.GetStatus())
}
