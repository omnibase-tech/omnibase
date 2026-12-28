package managed

import (
	"io"
	"net/http"
	"net/http/httptest"
	"testing"

	"api/internal/config"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func rulesProvider(t *testing.T, status int, body string, sent *string) *Provider {
	t.Helper()
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		assert.Equal(t, "/api/v1/storage/permission-rules", r.URL.Path)
		assert.Equal(t, "branch-key", r.Header.Get("X-API-Key"))
		payload, err := io.ReadAll(r.Body)
		assert.NoError(t, err)
		*sent = r.Method + " " + string(payload)
		w.WriteHeader(status)
		_, _ = w.Write([]byte(body))
	}))
	t.Cleanup(server.Close)
	provider, err := New(&config.ManagedHostingConfig{
		ManagedHostingAPIURL: server.URL, InternalServiceToken: "branch-key", BranchID: "branch-id",
	})
	require.NoError(t, err)
	return provider
}

func TestGetPermissionRules(t *testing.T) {
	for name, tt := range map[string]struct {
		status int
		body   string
		found  bool
		want   error
	}{
		"deployed":                   {http.StatusOK, "class A {}", true, nil},
		"none deployed":              {http.StatusNoContent, "", false, nil},
		"older managed hosting":      {http.StatusNotFound, "", false, PermissionRulesError},
		"managed hosting is failing": {http.StatusInternalServerError, "", false, PermissionRulesError},
	} {
		t.Run(name, func(t *testing.T) {
			var sent string
			rules, found, err := rulesProvider(t, tt.status, tt.body, &sent).GetPermissionRules(t.Context())
			require.ErrorIs(t, err, tt.want)
			assert.Equal(t, tt.found, found)
			assert.Equal(t, tt.body, rules)
		})
	}
}

func TestPutPermissionRules(t *testing.T) {
	var sent string
	require.NoError(t, rulesProvider(t, http.StatusOK, "", &sent).PutPermissionRules(t.Context(), "class A {}"))
	assert.Equal(t, "PUT class A {}", sent)
	require.ErrorIs(t, rulesProvider(t, http.StatusForbidden, "", &sent).PutPermissionRules(t.Context(), "x"), PermissionRulesError)
}
