package permissions

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

type fakeRules struct {
	rules string
	found bool
	err   error
}

func (f fakeRules) GetPermissionRules(context.Context) (string, bool, error) {
	return f.rules, f.found, f.err
}

func (f fakeRules) PutPermissionRules(context.Context, string) error {
	return f.err
}

func serveBundle(t *testing.T, handler *InternalHandler) *httptest.ResponseRecorder {
	t.Helper()
	gin.SetMode(gin.TestMode)
	recorder := httptest.NewRecorder()
	ctx, _ := gin.CreateTestContext(recorder)
	ctx.Request = httptest.NewRequest(http.MethodGet, "/internal/permissions", nil)
	handler.ServeBundle(ctx)
	return recorder
}

func TestServeBundleUsesDeployedBundleWhenPresent(t *testing.T) {
	handler := NewInternal(fakeRules{rules: "class Deployed implements Namespace {}", found: true})

	recorder := serveBundle(t, handler)

	require.Equal(t, http.StatusOK, recorder.Code)
	assert.Equal(t, "class Deployed implements Namespace {}", recorder.Body.String())
}

func TestServeBundleFallsBackToEmbeddedWhenDeployedBundleIsMissing(t *testing.T) {
	handler := NewInternal(fakeRules{})

	recorder := serveBundle(t, handler)

	require.Equal(t, http.StatusOK, recorder.Code)
	assert.Contains(t, recorder.Body.String(), "class Tenant implements Namespace")
}

func TestServeBundleFailsWhenDeployedBundleFetchFails(t *testing.T) {
	handler := NewInternal(fakeRules{err: errors.New("unavailable")})

	recorder := serveBundle(t, handler)

	assert.Equal(t, http.StatusInternalServerError, recorder.Code)
	assert.Equal(t, "Failed to fetch namespace bundle", recorder.Body.String())
}
