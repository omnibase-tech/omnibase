package managed

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"

	"api/internal/logger"
)

const permissionRulesPath = "/api/v1/storage/permission-rules"

var PermissionRulesError = errors.New("managed hosting permission rules request failed")

func (p *Provider) GetPermissionRules(ctx context.Context) (string, bool, error) {
	logger.Logger.Debug("storage.managed.get_permission_rules", "branch_id", p.branchID)

	resp, err := p.send(ctx, http.MethodGet, permissionRulesPath, "text/plain", nil)
	if err != nil {
		return "", false, fmt.Errorf("%w: %w", PermissionRulesError, err)
	}
	defer resp.Body.Close()

	switch resp.StatusCode {
	case http.StatusNoContent:
		return "", false, nil
	case http.StatusOK:
		rules, err := io.ReadAll(resp.Body)
		if err != nil {
			return "", false, fmt.Errorf("%w: %w", PermissionRulesError, err)
		}
		return string(rules), true, nil
	default:
		return "", false, permissionRulesFailure(resp)
	}
}

func (p *Provider) PutPermissionRules(ctx context.Context, rules string) error {
	logger.Logger.Debug("storage.managed.put_permission_rules", "branch_id", p.branchID)

	resp, err := p.send(ctx, http.MethodPut, permissionRulesPath, "text/plain; charset=utf-8", []byte(rules))
	if err != nil {
		return fmt.Errorf("%w: %w", PermissionRulesError, err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return permissionRulesFailure(resp)
	}
	return nil
}

func permissionRulesFailure(resp *http.Response) error {
	body, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
	return fmt.Errorf("%w: status %d: %s", PermissionRulesError, resp.StatusCode, bytes.TrimSpace(body))
}
