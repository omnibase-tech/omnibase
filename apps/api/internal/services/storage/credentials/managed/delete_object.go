package managed

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"

	"api/internal/logger"
)

var DeleteObjectError = errors.New("managed hosting object delete failed")

func (p *Provider) DeleteObject(ctx context.Context, key string) error {
	logger.Logger.Debug("storage.managed.delete_object", "branch_id", p.branchID)

	payload, err := json.Marshal(map[string]string{"key": key})
	if err != nil {
		return fmt.Errorf("%w: %w", DeleteObjectError, err)
	}
	resp, err := p.send(ctx, http.MethodPost, "/api/v1/storage/delete-object", "application/json", payload)
	if err != nil {
		return fmt.Errorf("%w: %w", DeleteObjectError, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
		return fmt.Errorf("%w: status %d: %s", DeleteObjectError, resp.StatusCode, bytes.TrimSpace(body))
	}
	return nil
}
