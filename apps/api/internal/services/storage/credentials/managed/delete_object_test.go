package managed

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"api/internal/config"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestDeleteObject(t *testing.T) {
	for name, tt := range map[string]struct {
		status int
		want   error
	}{
		"deleted": {http.StatusOK, nil},
		"failed":  {http.StatusInternalServerError, DeleteObjectError},
	} {
		t.Run(name, func(t *testing.T) {
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				assert.Equal(t, "/api/v1/storage/delete-object", r.URL.Path)
				assert.Equal(t, "branch-key", r.Header.Get("X-API-Key"))
				assert.Equal(t, "branch-id", r.Header.Get("X-Branch-Id"))
				var body map[string]string
				assert.NoError(t, json.NewDecoder(r.Body).Decode(&body))
				assert.Equal(t, map[string]string{"key": "tenants/1/a.png"}, body)
				w.WriteHeader(tt.status)
			}))
			defer server.Close()
			provider, err := New(&config.ManagedHostingConfig{
				ManagedHostingAPIURL: server.URL, InternalServiceToken: "branch-key", BranchID: "branch-id",
			})
			require.NoError(t, err)
			assert.ErrorIs(t, provider.DeleteObject(t.Context(), "tenants/1/a.png"), tt.want)
		})
	}
}
