package managed

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/google/uuid"

	"api/internal/config"
	"api/internal/services/email_senders/backend"
)

const (
	maxResponseBytes = 1 << 20
	sendAttempts     = 3
)

var errNotDelivered = errors.New("managed hosting didn't receive the request")

var MissingConfigError = errors.New("managed email senders are not configured")

type Backend struct {
	baseURL    string
	branchKey  string
	branchID   string
	httpClient *http.Client
	retryDelay time.Duration
}

func New(cfg *config.ManagedHostingConfig) (*Backend, error) {
	if cfg.ManagedHostingAPIURL == "" || cfg.InternalServiceToken == "" || cfg.BranchID == "" {
		return nil, MissingConfigError
	}
	return &Backend{
		baseURL:    strings.TrimRight(cfg.ManagedHostingAPIURL, "/") + "/api/v1/email",
		branchKey:  cfg.InternalServiceToken,
		branchID:   cfg.BranchID,
		httpClient: &http.Client{Timeout: 30 * time.Second},
		retryDelay: time.Second,
	}, nil
}

var codes = map[string]error{
	"sender_not_found":   backend.SenderNotFoundError,
	"sender_limit":       backend.SenderLimitError,
	"domain_not_found":   backend.DomainNotFoundError,
	"domain_limit":       backend.DomainLimitError,
	"domain_unavailable": backend.DomainUnavailableError,
	"domain_changed":     backend.DomainUnavailableError,
	"invalid_domain":     backend.InvalidDomainError,
	"from_not_allowed":   backend.FromNotAllowedError,
	"sending_paused":     backend.SendingPausedError,
	"invalid_message":    backend.RejectedError,
	"rejected":           backend.RejectedError,
	"monthly_limit":      backend.MonthlyLimitError,
	"auth_limit":         backend.AuthLimitError,
}

func (b *Backend) call(ctx context.Context, method, path string, body, out any) error {
	payload, err := json.Marshal(body)
	if err != nil {
		return fmt.Errorf("%w: %w", backend.UnavailableError, err)
	}
	req, err := http.NewRequestWithContext(ctx, method, b.baseURL+path, bytes.NewReader(payload))
	if err != nil {
		return fmt.Errorf("%w: %w", backend.UnavailableError, err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-API-Key", b.branchKey)
	req.Header.Set("X-Branch-Id", b.branchID)

	resp, err := b.httpClient.Do(req)
	var dial *net.OpError
	if errors.As(err, &dial) && dial.Op == "dial" {
		return fmt.Errorf("%w: %w: %w", backend.UnavailableError, errNotDelivered, err)
	}
	if err != nil {
		return fmt.Errorf("%w: %w", backend.UnavailableError, err)
	}
	defer resp.Body.Close()

	var envelope struct {
		Data json.RawMessage `json:"data"`
		Code string          `json:"code"`
	}
	decodeErr := json.NewDecoder(io.LimitReader(resp.Body, maxResponseBytes)).Decode(&envelope)
	if known, ok := codes[envelope.Code]; ok && resp.StatusCode >= http.StatusBadRequest {
		return known
	}
	if resp.StatusCode == http.StatusBadGateway || resp.StatusCode == http.StatusServiceUnavailable {
		return fmt.Errorf("%w: %w: status %d", backend.UnavailableError, errNotDelivered, resp.StatusCode)
	}
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("%w: status %d", backend.UnavailableError, resp.StatusCode)
	}
	if decodeErr != nil {
		return fmt.Errorf("%w: %w", backend.UnavailableError, decodeErr)
	}
	if out == nil {
		return nil
	}
	if err := json.Unmarshal(envelope.Data, out); err != nil {
		return fmt.Errorf("%w: %w", backend.UnavailableError, err)
	}
	return nil
}

func (b *Backend) send(ctx context.Context, path string, email map[string]string) (string, error) {
	var result struct {
		MessageID string `json:"message_id"`
	}
	for attempt := 1; ; attempt++ {
		err := b.call(ctx, http.MethodPost, path, email, &result)
		if attempt == sendAttempts || !errors.Is(err, errNotDelivered) {
			return result.MessageID, err
		}
		select {
		case <-ctx.Done():
			return "", err
		case <-time.After(time.Duration(attempt) * b.retryDelay):
		}
	}
}

func senderPath(id uuid.UUID) string { return "/senders/" + id.String() }
func domainPath(id uuid.UUID) string { return "/domains/" + id.String() }

func (b *Backend) EnsureSender(ctx context.Context, args backend.SenderArgs) (string, error) {
	var request struct {
		DomainID *uuid.UUID `json:"domain_id"`
	}
	if args.Domain != nil {
		request.DomainID = &args.Domain.ID
	}
	var result struct {
		SESTenantName string `json:"ses_tenant_name"`
	}
	if err := b.call(ctx, http.MethodPut, senderPath(args.SenderID), request, &result); err != nil {
		return "", err
	}
	return result.SESTenantName, nil
}

func (b *Backend) DeleteSender(ctx context.Context, args backend.SenderArgs) error {
	return b.call(ctx, http.MethodDelete, senderPath(args.SenderID), nil, nil)
}

func (b *Backend) Send(ctx context.Context, args backend.SendArgs) (string, error) {
	return b.send(ctx, senderPath(args.SenderID)+"/send", map[string]string{
		"from":      args.From,
		"from_name": args.FromName,
		"to":        args.To,
		"subject":   args.Subject,
		"html":      args.HTML,
		"text":      args.Text,
	})
}

func (b *Backend) SendProjectEmail(ctx context.Context, email backend.ProjectEmail) (string, error) {
	return b.send(ctx, "/send", map[string]string{
		"kind":    email.Kind,
		"to":      email.To,
		"subject": email.Subject,
		"html":    email.HTML,
		"text":    email.Text,
	})
}

func (b *Backend) Usage(ctx context.Context, args backend.UsageArgs) (*backend.EmailSenderUsage, error) {
	query := url.Values{
		"start": {args.Start.UTC().Format(time.RFC3339)},
		"end":   {args.End.UTC().Format(time.RFC3339)},
	}
	result := &backend.EmailSenderUsage{}
	if err := b.call(ctx, http.MethodGet, senderPath(args.SenderID)+"/usage?"+query.Encode(), nil, result); err != nil {
		return nil, err
	}
	return result, nil
}

func (b *Backend) domain(ctx context.Context, method, path string, body any) (*backend.DomainState, error) {
	state := &backend.DomainState{}
	if err := b.call(ctx, method, path, body, state); err != nil {
		return nil, err
	}
	return state, nil
}

func (b *Backend) ClaimDomain(ctx context.Context, domain backend.DomainRef) (*backend.DomainState, error) {
	return b.domain(ctx, http.MethodPut, domainPath(domain.ID), map[string]string{"domain": domain.Name})
}

func (b *Backend) GetDomain(ctx context.Context, domain backend.DomainRef) (*backend.DomainState, error) {
	return b.domain(ctx, http.MethodGet, domainPath(domain.ID), nil)
}

func (b *Backend) CheckDomain(ctx context.Context, domain backend.DomainRef) (*backend.DomainState, error) {
	return b.domain(ctx, http.MethodPost, domainPath(domain.ID)+"/check", nil)
}

func (b *Backend) DeleteDomain(ctx context.Context, domain backend.DomainRef) error {
	return b.call(ctx, http.MethodDelete, domainPath(domain.ID), nil, nil)
}
