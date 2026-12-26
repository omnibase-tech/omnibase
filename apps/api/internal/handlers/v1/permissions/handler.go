package permissions

import (
	"api/internal/database/repository"
	"api/internal/services/permissions"
	storagesvc "api/internal/services/storage"
)

type Handler struct {
	repo      repository.Querier
	perms     *permissions.Service
	rules     storagesvc.PermissionRules
	tenantID  string
	isManaged bool
}

type Deps struct {
	Repo      repository.Querier
	Perms     *permissions.Service
	Rules     storagesvc.PermissionRules
	TenantID  string
	IsManaged bool
}

func New(deps Deps) *Handler {
	return &Handler{
		repo:      deps.Repo,
		perms:     deps.Perms,
		rules:     deps.Rules,
		tenantID:  deps.TenantID,
		isManaged: deps.IsManaged,
	}
}
