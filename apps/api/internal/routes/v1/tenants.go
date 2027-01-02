package v1

import (
	"net/http"

	"api/internal/authn"
	"api/internal/database/repository"
	tenantsh "api/internal/handlers/v1/tenants"
	"api/internal/handlers/v1/tenants/invites"
	"api/internal/handlers/v1/tenants/lifecycle"
	"api/internal/handlers/v1/tenants/roles"
	"api/internal/handlers/v1/tenants/users"
	"api/internal/logger"
	"api/internal/middleware"
	"api/internal/services/auth"
	"api/internal/services/billing"
	"api/internal/services/permissions"
	"api/internal/services/permissions/rbac"
	"api/internal/services/stripe_client"
	"api/internal/services/tenants"

	"github.com/danielgtaylor/huma/v2"
	"github.com/gin-gonic/gin"
)

func SetUpTenantRoutes(_ *gin.RouterGroup, api huma.API, d Deps) {
	logger.Logger.Info("Initializing tenant routes")
	cfg := d.Cfg
	repo := repository.New(d.Pool)
	perms := permissions.New(cfg.PermissionsConfig.ReadURL, cfg.PermissionsConfig.WriteURL)
	authSvc := auth.New(auth.Deps{AdminURL: cfg.AuthConfig.AuthAdminURL})
	tenantsSvc := tenants.New(tenants.Deps{Repo: repo, Auth: authSvc})
	rbacSvc := rbac.New(rbac.Deps{Repo: repo, Perms: perms})
	senders := newEmailSenders(cfg, repo)
	emailSvc := newEmailService(cfg, repo, senders)

	tenantHandler := tenantsh.New(repo)
	rolesHandler := roles.New(roles.Deps{Repo: repo, Perms: perms})
	usersHandler := users.New(users.Deps{
		Repo:    repo,
		Perms:   perms,
		Auth:    authSvc,
		RBAC:    rbacSvc,
		Tenants: tenantsSvc,
	})
	invitesHandler := invites.New(invites.Deps{
		Repo:                 repo,
		Perms:                perms,
		Auth:                 authSvc,
		RBAC:                 rbacSvc,
		Tenants:              tenantsSvc,
		Email:                emailSvc,
		AllowedInviteOrigins: cfg.InviteAllowedOrigins,
	})
	stripeClient := stripe_client.New(cfg.StripeConfig)
	billingSvc := billing.New(billing.Deps{
		Repo:   repo,
		Stripe: stripeClient,
	})
	lifecycleHandler := lifecycle.New(lifecycle.Deps{
		Repo:    repo,
		Tenants: tenantsSvc,
		Billing: billingSvc,
		RBAC:    rbacSvc,
		Perms:   perms,
		Auth:    authSvc,
		Senders: senders,
	})

	lifecycleTag := []string{"Tenants"}
	invitesTag := []string{"Invites"}
	rolesTag := []string{"Roles"}
	usersTag := []string{"Members"}

	tenantPermission := func(relation string) huma.Middlewares {
		return huma.Middlewares{middleware.GinToHuma(d.RBAC.CheckTenantPermission(relation))}
	}

	register(api, d.Auth, huma.Operation{
		OperationID: "getTenantByID", Method: http.MethodGet, Path: "/api/v1/tenants/by-id/{tenant_id}",
		Errors:  []int{400, 401, 404},
		Summary: "Get tenant by ID", Tags: lifecycleTag,
		Description: "Returns `404` for tenants that were deleted.",
	}, authn.AuthServiceKey, nil, tenantHandler.GetTenantByID)

	register(api, d.Auth, huma.Operation{
		OperationID: "getTenantByStripeCustomerID", Method: http.MethodGet, Path: "/api/v1/tenants/by-stripe-customer/{stripe_customer_id}",
		Errors:  []int{400, 401, 404},
		Summary: "Get tenant by Stripe customer ID", Tags: lifecycleTag,
		Description: "Returns `404` for tenants that were deleted.",
	}, authn.AuthServiceKey, nil, tenantHandler.GetTenantByStripeCustomerID)

	register(api, d.Auth, huma.Operation{
		OperationID: "createTenant", Method: http.MethodPost, Path: "/api/v1/tenants",
		Errors:  []int{400, 401, 404, 409, 429},
		Summary: "Create a tenant", Tags: lifecycleTag,
		Description: "Creates a tenant owned by the user in `X-User-Id`. Call it from your server with `X-Service-Key`, after checking that the user may have another tenant. User sessions and `X-App-Key` are not accepted.",
	}, authn.AuthServiceKey, nil, lifecycleHandler.CreateTenant)

	register(api, d.Auth, huma.Operation{
		OperationID: "deleteTenant", Method: http.MethodDelete, Path: "/api/v1/tenants",
		Errors:  []int{400, 401, 404, 409},
		Summary: "Delete the current tenant", Tags: lifecycleTag,
		Description: "Archives the tenant, cancels its Stripe subscriptions, and removes its email senders, members, invites and the members' permissions. Other data is kept. There is no API to restore an archived tenant.",
	}, authn.AuthSessionOrBackendKey, tenantPermission("delete_tenant"), lifecycleHandler.DeleteTenant)

	register(api, d.Auth, huma.Operation{
		OperationID: "switchActiveTenant", Method: http.MethodPut, Path: "/api/v1/tenants/switch-active",
		Errors:  []int{400, 401, 404},
		Summary: "Switch the active tenant", Tags: lifecycleTag,
	}, authn.AuthSessionOrBackendKey, nil, lifecycleHandler.SwitchActive)

	register(api, d.Auth, huma.Operation{
		OperationID: "createInvite", Method: http.MethodPost, Path: "/api/v1/tenants/invites",
		Errors:  []int{400, 401, 404},
		Summary: "Create a tenant invite", Tags: invitesTag,
	}, authn.AuthSessionOrBackendKey, tenantPermission("invite_user"), invitesHandler.Create)

	register(api, d.Auth, huma.Operation{
		OperationID: "acceptInvite", Method: http.MethodPut, Path: "/api/v1/tenants/invites/accept",
		Errors:  []int{400, 401, 403},
		Summary: "Accept a tenant invite", Tags: invitesTag,
		Description: "Adds the user in `X-User-Id` to the tenant that invited them. The invite must have been sent to that user's email address. Call it from your server with `X-Service-Key`, after checking that the user may join. User sessions and `X-App-Key` are not accepted.",
	}, authn.AuthServiceKey, nil, invitesHandler.Accept)

	register(api, d.Auth, huma.Operation{
		OperationID: "listRoles", Method: http.MethodGet, Path: "/api/v1/tenants/roles",
		Errors:  []int{400, 401},
		Summary: "List roles for the tenant", Tags: rolesTag,
	}, authn.AuthSessionOrBackendKey, nil, rolesHandler.ListRoles)

	register(api, d.Auth, huma.Operation{
		OperationID: "listRoleDefinitions", Method: http.MethodGet, Path: "/api/v1/tenants/roles/definitions",
		Errors:  []int{400, 401},
		Summary: "List role definitions", Tags: rolesTag,
	}, authn.AuthSessionOrBackendKey, nil, rolesHandler.ListDefinitions)

	register(api, d.Auth, huma.Operation{
		OperationID: "createRole", Method: http.MethodPost, Path: "/api/v1/tenants/roles",
		Errors:  []int{400, 401, 409},
		Summary: "Create a role", Tags: rolesTag,
		Description: "Item IDs in `permissions` are not checked against the tenant, so call this from your server and confirm they belong to it. With `X-App-Key`, the user still needs the `create_roles` permission. With `X-Service-Key`, no permission is checked.",
	}, authn.AuthBackendKey, tenantPermission("create_roles"), rolesHandler.CreateRole)

	register(api, d.Auth, huma.Operation{
		OperationID: "updateRole", Method: http.MethodPut, Path: "/api/v1/tenants/roles/{role_id}",
		Errors:  []int{400, 401, 404},
		Summary: "Update a role", Tags: rolesTag,
		Description: "Item IDs in `permissions` are not checked against the tenant, so call this from your server and confirm they belong to it. With `X-App-Key`, the user still needs the `update_roles` permission. With `X-Service-Key`, no permission is checked.",
	}, authn.AuthBackendKey, tenantPermission("update_roles"), rolesHandler.UpdateRole)

	register(api, d.Auth, huma.Operation{
		OperationID: "deleteRole", Method: http.MethodDelete, Path: "/api/v1/tenants/roles/{role_id}",
		Errors:  []int{400, 401, 404},
		Summary: "Delete a role", Tags: rolesTag,
	}, authn.AuthSessionOrBackendKey, tenantPermission("delete_roles"), rolesHandler.DeleteRole)

	register(api, d.Auth, huma.Operation{
		OperationID: "listTenantUsers", Method: http.MethodGet, Path: "/api/v1/tenants/users",
		Errors:  []int{400, 401},
		Summary: "List users in the tenant", Tags: usersTag,
	}, authn.AuthSessionOrBackendKey, tenantPermission("view_users"), usersHandler.List)

	register(api, d.Auth, huma.Operation{
		OperationID: "updateTenantUserRole", Method: http.MethodPut, Path: "/api/v1/tenants/users",
		Errors:  []int{400, 401, 404},
		Summary: "Update a tenant user's role", Tags: usersTag,
	}, authn.AuthSessionOrBackendKey, tenantPermission("update_user_role"), usersHandler.UpdateRole)

	register(api, d.Auth, huma.Operation{
		OperationID: "removeTenantUser", Method: http.MethodDelete, Path: "/api/v1/tenants/users",
		Errors:  []int{400, 401, 404},
		Summary: "Remove a user from the tenant", Tags: usersTag,
	}, authn.AuthSessionOrBackendKey, tenantPermission("remove_user"), usersHandler.Delete)
}
