package email

import (
	"context"
	"crypto/subtle"
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	"api/internal/logger"
	emailsvc "api/internal/services/email"
	"api/internal/services/email_senders/backend"
)

const maxAuthEmailBytes = 5 << 20

type AuthMailer interface {
	SendAuthEmail(ctx context.Context, args emailsvc.SendAuthEmailArgs) error
}

type InternalHandler struct {
	mailer     AuthMailer
	serviceKey string
}

type InternalDeps struct {
	Mailer     AuthMailer
	ServiceKey string
}

func NewInternal(deps InternalDeps) *InternalHandler {
	return &InternalHandler{mailer: deps.Mailer, serviceKey: deps.ServiceKey}
}

type AuthEmailRequest struct {
	Recipient    string         `json:"recipient" binding:"required"`
	Subject      string         `json:"subject" binding:"required"`
	Body         string         `json:"body"`
	HTMLBody     string         `json:"html_body"`
	TemplateType string         `json:"template_type"`
	TemplateData map[string]any `json:"template_data"`
}

func (h *InternalHandler) SendAuthEmail(c *gin.Context) {
	key := c.GetHeader("X-Service-Key")
	if h.serviceKey == "" || subtle.ConstantTimeCompare([]byte(key), []byte(h.serviceKey)) != 1 {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxAuthEmailBytes)
	var req AuthEmailRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}

	err := h.mailer.SendAuthEmail(c.Request.Context(), emailsvc.SendAuthEmailArgs{
		To:           req.Recipient,
		Subject:      req.Subject,
		HTML:         req.HTMLBody,
		Plain:        req.Body,
		TemplateType: req.TemplateType,
		TemplateData: req.TemplateData,
	})
	if err != nil {
		logger.Logger.Error("Failed to send auth email", "template", req.TemplateType, "error", err)
		status := http.StatusServiceUnavailable
		if errors.Is(err, backend.RejectedError) {
			status = http.StatusBadRequest
		}
		c.JSON(status, gin.H{"error": "Failed to send email"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"sent": true})
}
