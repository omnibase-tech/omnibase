package auth_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"testing"

	"github.com/stretchr/testify/require"

	"api/tests/testenv"
)

func TestExchangeSessionToken_InvalidCodesRejected(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	resp := testenv.APIRequest(t, http.MethodGet,
		"/api/v1/auth/sessions/token-exchange?init_code=bogus&return_to_code=bogus", nil, nil)
	defer resp.Body.Close()

	require.GreaterOrEqual(t, resp.StatusCode, http.StatusBadRequest)
	require.Less(t, resp.StatusCode, http.StatusInternalServerError)
}

func TestGetSession_ExposesIdentityMetadataPublic(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)

	email := uniqueEmail("session-metadata")
	password := "password-1234"
	identityID := createVerifiedUser(t, env, email, password)
	sessionToken := loginForSessionToken(t, email, password)

	patch := []byte(`[{"op":"add","path":"/metadata_public","value":{"is_in_tenant":true}}]`)
	req, err := http.NewRequest(
		http.MethodPatch,
		env.KratosAdmin+"/admin/identities/"+identityID,
		bytes.NewReader(patch),
	)
	require.NoError(t, err)
	req.Header.Set("Content-Type", "application/json")

	patchResp, err := http.DefaultClient.Do(req)
	require.NoError(t, err)
	defer patchResp.Body.Close()
	require.Equal(t, http.StatusOK, patchResp.StatusCode)

	resp := testenv.APIRequest(t, http.MethodGet, "/api/v1/auth/session", nil, map[string]string{
		"X-Session-Token": sessionToken,
	})
	defer resp.Body.Close()
	require.Equal(t, http.StatusOK, resp.StatusCode)

	var body struct {
		Identity struct {
			MetadataPublic struct {
				IsInTenant bool `json:"is_in_tenant"`
			} `json:"metadata_public"`
		} `json:"identity"`
	}
	require.NoError(t, json.NewDecoder(resp.Body).Decode(&body))
	require.True(t, body.Identity.MetadataPublic.IsInTenant)
}
