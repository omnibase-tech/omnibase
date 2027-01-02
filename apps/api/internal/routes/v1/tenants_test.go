package v1

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/danielgtaylor/huma/v2"
	"github.com/danielgtaylor/huma/v2/adapters/humagin"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"

	"api/internal/config"
	"api/internal/middleware"
)

func TestSetUpTenantRoutes_SomeRoutesNeedABackendKey(t *testing.T) {
	gin.SetMode(gin.TestMode)

	kratosCalls := 0
	kratos := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		kratosCalls++
		w.WriteHeader(http.StatusInternalServerError)
	}))
	defer kratos.Close()

	cfg := &config.Config{}
	cfg.AuthConfig.AuthURL = kratos.URL
	cfg.SMTPConfig.ConnectionURI = "smtp://localhost"
	r := gin.New()
	api := humagin.New(r, huma.DefaultConfig("test", "test"))
	SetUpTenantRoutes(r.Group("/api/v1/tenants"), api, Deps{
		Cfg:  cfg,
		Auth: middleware.NewAuthMiddleware(cfg, nil, nil),
		RBAC: middleware.NewRBACMiddleware(nil),
	})

	for _, route := range []struct{ method, path, body string }{
		{http.MethodPost, "/api/v1/tenants", `{"name":"Another tenant","billing_email":"a@example.com","type":"organization"}`},
		{http.MethodPut, "/api/v1/tenants/invites/accept", `{"token":"tok"}`},
		{http.MethodPost, "/api/v1/tenants/roles", `{"role_name":"viewer","permissions":["project:someone-elses#can_view"]}`},
		{http.MethodPut, "/api/v1/tenants/roles/5b6f1a52-1d3e-4a77-9a55-0a5d6a3f2c11", `{"permissions":["project:someone-elses#can_view"]}`},
	} {
		req := httptest.NewRequest(route.method, route.path, strings.NewReader(route.body))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-Session-Token", "signed-in-user")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		assert.Equal(t, http.StatusUnauthorized, w.Code, route.path)
	}
	assert.Zero(t, kratosCalls)
}
