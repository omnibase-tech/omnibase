package permissions

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"api/internal/logger"
	permsvc "api/internal/services/permissions"
	storagesvc "api/internal/services/storage"
	namespaces "api/permissions"
)

type InternalHandler struct {
	rules storagesvc.PermissionRules
}

func NewInternal(rules storagesvc.PermissionRules) *InternalHandler {
	return &InternalHandler{rules: rules}
}

func (h *InternalHandler) ServeBundle(c *gin.Context) {
	bundle, found, err := h.rules.GetPermissionRules(c.Request.Context())
	if err != nil {
		logger.Logger.Error("Failed to fetch deployed namespace bundle", "error", err)
		c.String(http.StatusInternalServerError, "Failed to fetch namespace bundle")
		return
	}
	if found {
		c.Data(http.StatusOK, "text/plain; charset=utf-8", []byte(bundle))
		return
	}

	bundle, err = embeddedNamespaceBundle()
	if err != nil {
		logger.Logger.Error("Failed to load embedded namespace bundle", "error", err)
		c.String(http.StatusInternalServerError, "Failed to load namespace bundle")
		return
	}
	c.Data(http.StatusOK, "text/plain; charset=utf-8", []byte(bundle))
}

func embeddedNamespaceBundle() (string, error) {
	requirements, err := namespaces.Load()
	if err != nil {
		return "", err
	}

	files := make(map[string]string, len(requirements.Files))
	for _, file := range requirements.Files {
		files[file.Name] = file.Contents
	}
	return permsvc.BuildNamespaceBundle(files), nil
}
