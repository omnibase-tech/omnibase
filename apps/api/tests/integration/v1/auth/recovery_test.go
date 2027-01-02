package auth_test

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"regexp"
	"testing"
	"time"

	"github.com/stretchr/testify/require"

	"api/tests/testenv"
)

var recoveryCode = regexp.MustCompile(`Recovery Code: (\d{6})`)

func recoveryCodes(t *testing.T, env *testenv.Env, email string, count int) []string {
	t.Helper()

	var codes []string
	require.Eventually(t, func() bool {
		var found struct {
			Messages []struct{ ID string }
		}
		getMailpit(t, env, "/api/v1/search?query="+url.QueryEscape("to:"+email), &found)
		codes = codes[:0]
		for _, message := range found.Messages {
			var mail struct{ Text, HTML string }
			getMailpit(t, env, "/api/v1/message/"+message.ID, &mail)
			require.NotContains(t, mail.Text+mail.HTML, "<no value>")
			match := recoveryCode.FindStringSubmatch(mail.Text)
			require.NotNil(t, match, mail.Text)
			codes = append(codes, match[1])
		}
		return len(codes) >= count
	}, 20*time.Second, 250*time.Millisecond)
	return codes
}

func getMailpit(t *testing.T, env *testenv.Env, path string, into any) {
	t.Helper()
	resp, err := http.Get(env.MailpitWeb + path)
	require.NoError(t, err)
	defer resp.Body.Close()
	require.Equal(t, http.StatusOK, resp.StatusCode)
	require.NoError(t, json.NewDecoder(resp.Body).Decode(into))
}

func continueWith(t *testing.T, result authFlowResult, action string) map[string]any {
	t.Helper()
	for _, item := range result.Continue {
		if item["action"] == action {
			return item
		}
	}
	require.Failf(t, "missing continue action", "%s not in %v", action, result.Continue)
	return nil
}

func TestAuthFlows_RecoveryResetsThePassword(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	email := uniqueEmail("flow-recovery")
	createVerifiedUser(t, env, email, "password-1234")

	flow := createAuthFlow(t, "/api/v1/auth/flows/recovery", "")
	path := fmt.Sprintf("/api/v1/auth/flows/recovery/%s", flow.ID)

	status, result := submitAuthFlow(t, path, map[string]any{"method": "code", "email": email}, nil)
	require.Equal(t, http.StatusOK, status)
	require.Equal(t, "flow", result.State)

	code := recoveryCodes(t, env, email, 1)[0]
	status, result = submitAuthFlow(t, path, map[string]any{"method": "code", "code": code}, nil)
	require.Equal(t, http.StatusOK, status)
	require.Equal(t, "continue", result.State)

	token, _ := continueWith(t, result, "set_ory_session_token")["session_token"].(string)
	require.NotEmpty(t, token)
	settingsID, _ := continueWith(t, result, "show_settings_ui")["flow_id"].(string)
	require.NotEmpty(t, settingsID)

	status, result = submitAuthFlow(t, "/api/v1/auth/settings/flows/"+settingsID, map[string]any{
		"method":   "password",
		"password": "a-brand-new-password-5678",
	}, map[string]string{"X-Session-Token": token})
	require.Equal(t, http.StatusOK, status)
	require.Equal(t, "flow", result.State)

	loginForSessionToken(t, email, "a-brand-new-password-5678")
}

func TestAuthFlows_RecoveryResendsTheCode(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	email := uniqueEmail("flow-recovery-resend")
	createVerifiedUser(t, env, email, "password-1234")

	flow := createAuthFlow(t, "/api/v1/auth/flows/recovery", "")
	path := fmt.Sprintf("/api/v1/auth/flows/recovery/%s", flow.ID)

	for count := 1; count <= 2; count++ {
		_, result := submitAuthFlow(t, path, map[string]any{"method": "code", "email": email}, nil)
		require.Equal(t, "flow", result.State)
		recoveryCodes(t, env, email, count)
	}
}

func TestAuthFlows_RecoveryKeepsTheFlowAfterAWrongCode(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	email := uniqueEmail("flow-recovery-wrong")
	createVerifiedUser(t, env, email, "password-1234")

	flow := createAuthFlow(t, "/api/v1/auth/flows/recovery", "")
	path := fmt.Sprintf("/api/v1/auth/flows/recovery/%s", flow.ID)
	submitAuthFlow(t, path, map[string]any{"method": "code", "email": email}, nil)

	status, result := submitAuthFlow(t, path, map[string]any{"method": "code", "code": "000000"}, nil)
	require.Equal(t, http.StatusOK, status)
	require.Equal(t, "flow", result.State)
	require.NotEmpty(t, result.Flow.UI.Messages)
	require.Empty(t, result.Continue)
}
