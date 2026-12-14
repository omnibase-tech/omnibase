package auth

import (
	"testing"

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
