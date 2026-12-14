package v1

import (
	"net/http"

	"github.com/danielgtaylor/huma/v2"
	"github.com/gin-gonic/gin"

	"api/internal/authn"
	"api/internal/database/repository"
	"api/internal/handlers/v1/auth"
	"api/internal/handlers/v1/auth/proxy"
	"api/internal/logger"
)

func SetUpAuthRoutes(router *gin.RouterGroup, api huma.API, d Deps) {
	logger.Logger.Info("Initializing auth routes")
	cfg := d.Cfg
	repo := repository.New(d.Pool)

	kratosPub := auth.NewKratosClient(cfg.AuthConfig.AuthURL, "public")
	kratosAdmin := auth.NewKratosClient(cfg.AuthConfig.AuthAdminURL, "admin")

	authHandler := auth.New(auth.Deps{
		Repo:        repo,
		KratosPub:   kratosPub,
		KratosAdmin: kratosAdmin,
	})
	proxyHandler := proxy.New(proxy.Deps{
		PublicURL: cfg.AuthConfig.AuthURL,
		AdminURL:  cfg.AuthConfig.AuthAdminURL,
	})

	router.Any("/proxy/*path", proxyHandler.ProxyPublic)

	adminProxyGroup := router.Group("/admin/proxy")
	adminProxyGroup.Use(d.Auth.RequireAuth(authn.AuthServiceKey))
	adminProxyGroup.Any("/*path", proxyHandler.ProxyAdmin)

	register(api, d.Auth, huma.Operation{
		OperationID: "createUser",
		Errors:      []int{400, 401, 409},
		Method:      http.MethodPost,
		Path:        "/api/v1/auth/users",
		Summary:     "Create a new user identity",
		Tags:        []string{"Auth"},
	}, authn.AuthServiceKey, nil, authHandler.CreateUser)

	register(api, d.Auth, huma.Operation{
		OperationID: "getActiveTenant",
		Errors:      []int{400, 401},
		Method:      http.MethodGet,
		Path:        "/api/v1/auth/active-tenant",
		Summary:     "Get the active tenant for the authenticated user",
		Tags:        []string{"Auth"},
	}, authn.AuthSessionOrBackendKey, nil, authHandler.GetActiveTenant)

	register(api, d.Auth, huma.Operation{
		OperationID: "listTenants",
		Errors:      []int{400, 401},
		Method:      http.MethodGet,
		Path:        "/api/v1/auth/tenants",
		Summary:     "List tenants the authenticated user belongs to",
		Tags:        []string{"Auth"},
	}, authn.AuthSessionOrBackendKey, nil, authHandler.ListTenants)

	register(api, d.Auth, huma.Operation{
		OperationID: "getSession",
		Errors:      []int{401},
		Method:      http.MethodGet,
		Path:        "/api/v1/auth/session",
		Summary:     "Get current session",
		Tags:        []string{"Auth"},
	}, authn.AuthSession, nil, authHandler.GetSession)

	register(api, d.Auth, huma.Operation{
		OperationID: "getIdentity",
		Errors:      []int{401},
		Method:      http.MethodGet,
		Path:        "/api/v1/auth/identity",
		Summary:     "Get current identity",
		Tags:        []string{"Auth"},
	}, authn.AuthSession, nil, authHandler.GetIdentity)

	register(api, d.Auth, huma.Operation{
		OperationID: "logout",
		Errors:      []int{400, 401},
		Method:      http.MethodPost,
		Path:        "/api/v1/auth/logout",
		Summary:     "Logout user",
		Tags:        []string{"Auth"},
	}, authn.AuthSession, nil, authHandler.Logout)

	register(api, d.Auth, huma.Operation{
		OperationID: "whoAmI",
		Errors:      []int{401},
		Method:      http.MethodGet,
		Path:        "/api/v1/auth/whoami",
		Summary:     "Get authenticated user identity",
		Tags:        []string{"Auth"},
	}, authn.AuthSession, nil, authHandler.WhoAmI)

	register(api, d.Auth, huma.Operation{
		OperationID: "createAuthFlow",
		Errors:      []int{400, 401, 404, 410, 422, 500, 502},
		Method:      http.MethodPost,
		Path:        "/api/v1/auth/flows/{type}",
		Summary:     "Create a native authentication flow",
		Tags:        []string{"Auth"},
	}, authn.AuthNone, nil, authHandler.CreateAuthFlow)

	register(api, d.Auth, huma.Operation{
		OperationID: "getAuthFlow",
		Errors:      []int{400, 401, 404, 410, 500, 502},
		Method:      http.MethodGet,
		Path:        "/api/v1/auth/flows/{type}/{id}",
		Summary:     "Get a native authentication flow",
		Tags:        []string{"Auth"},
	}, authn.AuthNone, nil, authHandler.GetAuthFlow)

	register(api, d.Auth, huma.Operation{
		OperationID: "submitAuthFlow",
		Errors:      []int{400, 401, 404, 410, 422, 500, 502},
		Method:      http.MethodPost,
		Path:        "/api/v1/auth/flows/{type}/{id}",
		Summary:     "Submit a native authentication flow",
		Tags:        []string{"Auth"},
	}, authn.AuthNone, nil, authHandler.SubmitAuthFlow)

	register(api, d.Auth, huma.Operation{
		OperationID: "getAuthError",
		Errors:      []int{404, 500, 502},
		Method:      http.MethodGet,
		Path:        "/api/v1/auth/errors/{id}",
		Summary:     "Get a native authentication error flow",
		Tags:        []string{"Auth"},
	}, authn.AuthNone, nil, authHandler.GetAuthError)

	register(api, d.Auth, huma.Operation{
		OperationID: "exchangeSessionToken",
		Errors:      []int{400, 401, 404, 410, 422, 500, 502},
		Method:      http.MethodGet,
		Path:        "/api/v1/auth/sessions/token-exchange",
		Summary:     "Exchange session token exchange codes for a session token",
		Tags:        []string{"Auth"},
	}, authn.AuthNone, nil, authHandler.ExchangeSessionToken)

	register(api, d.Auth, huma.Operation{
		OperationID: "createSettingsFlow",
		Errors:      []int{400, 401, 403, 410, 422, 500, 502},
		Method:      http.MethodPost,
		Path:        "/api/v1/auth/settings/flows",
		Summary:     "Create a native settings flow",
		Tags:        []string{"Auth"},
	}, authn.AuthSession, nil, authHandler.CreateSettingsFlow)

	register(api, d.Auth, huma.Operation{
		OperationID: "getSettingsFlow",
		Errors:      []int{400, 401, 403, 410, 500, 502},
		Method:      http.MethodGet,
		Path:        "/api/v1/auth/settings/flows/{id}",
		Summary:     "Get a native settings flow",
		Tags:        []string{"Auth"},
	}, authn.AuthSession, nil, authHandler.GetSettingsFlow)

	register(api, d.Auth, huma.Operation{
		OperationID: "submitSettingsFlow",
		Errors:      []int{400, 401, 403, 410, 422, 500, 502},
		Method:      http.MethodPost,
		Path:        "/api/v1/auth/settings/flows/{id}",
		Summary:     "Submit a native settings flow",
		Tags:        []string{"Auth"},
	}, authn.AuthSession, nil, authHandler.SubmitSettingsFlow)

	logger.Logger.Info("Auth routes registration completed")
}
