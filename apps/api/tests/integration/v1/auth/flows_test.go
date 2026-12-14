package auth_test

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"testing"
	"time"

	"github.com/stretchr/testify/require"

	"api/tests/testenv"
)

type authFlow struct {
	ID                       string `json:"id"`
	Type                     string `json:"type"`
	ReturnTo                 string `json:"return_to"`
	SessionTokenExchangeCode string `json:"session_token_exchange_code"`
	UI                       struct {
		Action   string `json:"action"`
		Method   string `json:"method"`
		Messages []struct {
			Text string `json:"text"`
		} `json:"messages"`
		Nodes []struct {
			Group      string         `json:"group"`
			Type       string         `json:"type"`
			Attributes map[string]any `json:"attributes"`
			Messages   []struct {
				Text string `json:"text"`
			} `json:"messages"`
		} `json:"nodes"`
	} `json:"ui"`
	Identity struct {
		Traits map[string]any `json:"traits"`
	} `json:"identity"`
}

type authFlowResult struct {
	State        string           `json:"state"`
	Flow         *authFlow        `json:"flow"`
	SessionToken string           `json:"session_token"`
	Session      map[string]any   `json:"session"`
	RedirectTo   string           `json:"redirect_to"`
	Continue     []map[string]any `json:"continue"`
	InitCode     string           `json:"init_code"`
}

func createAuthFlow(t *testing.T, path string, returnTo string) authFlow {
	return createAuthFlowWithHeaders(t, path, returnTo, nil)
}

func createAuthFlowWithHeaders(t *testing.T, path string, returnTo string, headers map[string]string) authFlow {
	t.Helper()

	body := map[string]any{}
	if returnTo != "" {
		body["return_to"] = returnTo
	}

	resp := testenv.APIRequest(t, http.MethodPost, path, mustJSON(t, body), headers)
	defer resp.Body.Close()
	require.Equal(t, http.StatusOK, resp.StatusCode)

	var flow authFlow
	require.NoError(t, json.NewDecoder(resp.Body).Decode(&flow))
	require.NotEmpty(t, flow.ID)
	return flow
}

func submitAuthFlow(t *testing.T, path string, body map[string]any, headers map[string]string) (int, authFlowResult) {
	t.Helper()

	resp := testenv.APIRequest(t, http.MethodPost, path, mustJSON(t, body), headers)
	defer resp.Body.Close()

	var result authFlowResult
	require.NoError(t, json.NewDecoder(resp.Body).Decode(&result))
	return resp.StatusCode, result
}

func mustJSON(t *testing.T, value any) []byte {
	t.Helper()
	data, err := json.Marshal(value)
	require.NoError(t, err)
	return data
}

func uniqueEmail(prefix string) string {
	return fmt.Sprintf("%s-%d@example.com", prefix, time.Now().UnixNano())
}

func createVerifiedUser(t *testing.T, env *testenv.Env, email, password string) string {
	t.Helper()

	body := map[string]any{
		"schema_id": "default",
		"state":     "active",
		"traits": map[string]any{
			"email": email,
			"name": map[string]any{
				"first": "Flow",
				"last":  "User",
			},
		},
		"credentials": map[string]any{
			"password": map[string]any{
				"config": map[string]any{"password": password},
			},
		},
		"verifiable_addresses": []map[string]any{
			{"value": email, "verified": true, "via": "email"},
		},
	}

	req, err := http.NewRequest(
		http.MethodPost,
		env.KratosAdmin+"/admin/identities",
		bytes.NewReader(mustJSON(t, body)),
	)
	require.NoError(t, err)
	req.Header.Set("Content-Type", "application/json")

	resp, err := http.DefaultClient.Do(req)
	require.NoError(t, err)
	defer resp.Body.Close()
	require.Equal(t, http.StatusCreated, resp.StatusCode)

	var identity struct {
		ID string `json:"id"`
	}
	require.NoError(t, json.NewDecoder(resp.Body).Decode(&identity))
	require.NotEmpty(t, identity.ID)
	return identity.ID
}

func loginForSessionToken(t *testing.T, email, password string) string {
	t.Helper()

	flow := createAuthFlow(t, "/api/v1/auth/flows/login", "")
	status, result := submitAuthFlow(t, fmt.Sprintf("/api/v1/auth/flows/login/%s", flow.ID), map[string]any{
		"method":     "password",
		"identifier": email,
		"password":   password,
	}, nil)

	require.Equal(t, http.StatusOK, status)
	require.Equal(t, "session", result.State)
	require.NotEmpty(t, result.SessionToken)
	return result.SessionToken
}

func TestAuthFlows_LoginPasswordReturnsSession(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	email := uniqueEmail("flow-login")
	password := "password-1234"
	createVerifiedUser(t, env, email, password)

	flow := createAuthFlow(t, "/api/v1/auth/flows/login", "")
	require.Equal(t, "login", flow.Type)
	require.Equal(t, fmt.Sprintf("/api/v1/auth/flows/login/%s", flow.ID), flow.UI.Action)

	status, result := submitAuthFlow(t, fmt.Sprintf("/api/v1/auth/flows/login/%s", flow.ID), map[string]any{
		"method":     "password",
		"identifier": email,
		"password":   password,
	}, nil)

	require.Equal(t, http.StatusOK, status)
	require.Equal(t, "session", result.State)
	require.NotEmpty(t, result.SessionToken)
	require.NotNil(t, result.Session)

	resp := testenv.APIRequest(t, http.MethodGet, "/api/v1/auth/whoami", nil, map[string]string{
		"X-Session-Token": result.SessionToken,
	})
	defer resp.Body.Close()
	require.Equal(t, http.StatusOK, resp.StatusCode)
}

func TestAuthFlows_LoginValidationReturnsFlow(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	email := uniqueEmail("flow-invalid")
	createVerifiedUser(t, env, email, "password-1234")

	flow := createAuthFlow(t, "/api/v1/auth/flows/login", "")
	status, result := submitAuthFlow(t, fmt.Sprintf("/api/v1/auth/flows/login/%s", flow.ID), map[string]any{
		"method":     "password",
		"identifier": email,
		"password":   "wrong-password",
	}, nil)

	require.Equal(t, http.StatusOK, status)
	require.Equal(t, "flow", result.State)
	require.NotNil(t, result.Flow)
	require.Equal(t, flow.ID, result.Flow.ID)
	require.NotEmpty(t, result.Flow.UI.Messages)
}

func TestAuthFlows_LoginOIDCReturnsRedirect(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	flow := createAuthFlow(t, "/api/v1/auth/flows/login", "http://127.0.0.1:3000/auth/callback")
	require.NotEmpty(t, flow.SessionTokenExchangeCode)

	var provider string
	for _, node := range flow.UI.Nodes {
		if node.Group != "oidc" {
			continue
		}
		if name, _ := node.Attributes["name"].(string); name == "provider" {
			provider, _ = node.Attributes["value"].(string)
			break
		}
	}
	if provider == "" {
		t.Skip("no OIDC provider configured in the auth service")
	}

	status, result := submitAuthFlow(t, fmt.Sprintf("/api/v1/auth/flows/login/%s", flow.ID), map[string]any{
		"method":   "oidc",
		"provider": provider,
	}, nil)

	require.Equal(t, http.StatusOK, status)
	require.Equal(t, "redirect", result.State)
	require.NotEmpty(t, result.RedirectTo)
	require.Equal(t, flow.SessionTokenExchangeCode, result.InitCode)
}

func TestAuthFlows_RegistrationValidationReturnsFlow(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	flow := createAuthFlow(t, "/api/v1/auth/flows/registration", "")
	status, result := submitAuthFlow(t, fmt.Sprintf("/api/v1/auth/flows/registration/%s", flow.ID), map[string]any{
		"method":   "password",
		"password": "",
		"traits":   map[string]any{},
	}, nil)

	require.Equal(t, http.StatusOK, status)
	require.Equal(t, "flow", result.State)
	require.NotNil(t, result.Flow)
	require.Equal(t, flow.ID, result.Flow.ID)
}

func TestAuthFlows_RegistrationReturnsSessionOrContinue(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	email := uniqueEmail("flow-register")
	flow := createAuthFlow(t, "/api/v1/auth/flows/registration", "")
	status, result := submitAuthFlow(t, fmt.Sprintf("/api/v1/auth/flows/registration/%s", flow.ID), map[string]any{
		"method":   "password",
		"password": "CorrectHorseStaple-9f2c7a",
		"traits": map[string]any{
			"email": email,
			"name": map[string]any{
				"first": "Flow",
				"last":  "Register",
			},
		},
	}, nil)

	require.Equal(t, http.StatusOK, status)

	switch result.State {
	case "session":
		require.NotEmpty(t, result.SessionToken)
	case "continue":
		require.NotEmpty(t, result.Continue)
	default:
		messages := []string{}
		if result.Flow != nil {
			for _, message := range result.Flow.UI.Messages {
				messages = append(messages, message.Text)
			}
			for _, node := range result.Flow.UI.Nodes {
				for _, message := range node.Messages {
					messages = append(messages, message.Text)
				}
			}
		}
		t.Fatalf("unexpected registration state %q: %v", result.State, messages)
	}
}

func TestAuthFlows_SettingsProfileUpdate(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	email := uniqueEmail("flow-settings")
	password := "password-1234"
	createVerifiedUser(t, env, email, password)
	token := loginForSessionToken(t, email, password)

	headers := map[string]string{"X-Session-Token": token}
	flow := createAuthFlowWithHeaders(t, "/api/v1/auth/settings/flows", "", headers)
	require.Equal(t, "settings", flow.Type)
	require.Equal(t, fmt.Sprintf("/api/v1/auth/settings/flows/%s", flow.ID), flow.UI.Action)

	status, result := submitAuthFlow(t, fmt.Sprintf("/api/v1/auth/settings/flows/%s", flow.ID), map[string]any{
		"method": "profile",
		"traits": map[string]any{
			"email": email,
			"name": map[string]any{
				"first": "Updated",
				"last":  "User",
			},
		},
	}, headers)

	require.Equal(t, http.StatusOK, status)
	require.Equal(t, "flow", result.State)
	require.NotNil(t, result.Flow)

	name, ok := result.Flow.Identity.Traits["name"].(map[string]any)
	require.True(t, ok)
	require.Equal(t, "Updated", name["first"])
}

func TestAuthFlows_SettingsRequiresSession(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	resp := testenv.APIRequest(t, http.MethodPost, "/api/v1/auth/settings/flows", mustJSON(t, map[string]any{}), nil)
	defer resp.Body.Close()
	require.Equal(t, http.StatusUnauthorized, resp.StatusCode)
}

func TestAuthFlows_GetAuthError(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	resp := testenv.APIRequest(t, http.MethodGet, "/api/v1/auth/errors/does-not-exist", nil, nil)
	defer resp.Body.Close()
	require.Equal(t, http.StatusNotFound, resp.StatusCode)
}
