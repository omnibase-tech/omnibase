package rest

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"net/http"
)

const (
	maxLostConnectionBody = 1024
	maxImmediateRetries   = 20
)

var errLostConnection = errors.New("Database connection lost")

type lostConnectionTransport struct {
	base http.RoundTripper
}

func (t *lostConnectionTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	resp, err := t.base.RoundTrip(req)
	if err != nil || resp.StatusCode != http.StatusBadRequest {
		return resp, err
	}

	start, err := io.ReadAll(io.LimitReader(resp.Body, maxLostConnectionBody))
	if err != nil {
		_ = resp.Body.Close()
		return nil, err
	}
	if !isLostConnection(start) {
		resp.Body = &prefixedBody{Reader: io.MultiReader(bytes.NewReader(start), resp.Body), Closer: resp.Body}
		return resp, nil
	}

	_ = resp.Body.Close()
	return nil, errLostConnection
}

func isLostConnection(body []byte) bool {
	var failure struct {
		Code    *string `json:"code"`
		Message *string `json:"message"`
	}
	if err := json.Unmarshal(body, &failure); err != nil {
		return false
	}
	return failure.Code != nil && *failure.Code == "" && failure.Message != nil && *failure.Message == ""
}

type prefixedBody struct {
	io.Reader
	io.Closer
}
