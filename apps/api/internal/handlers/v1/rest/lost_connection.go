package rest

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"strconv"
)

const maxLostConnectionBody = 1024

var lostConnectionBody = []byte(`{"error":"Database connection lost"}`)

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
	resp.StatusCode = http.StatusServiceUnavailable
	resp.Status = strconv.Itoa(resp.StatusCode) + " " + http.StatusText(resp.StatusCode)
	resp.Body = io.NopCloser(bytes.NewReader(lostConnectionBody))
	resp.ContentLength = int64(len(lostConnectionBody))
	resp.TransferEncoding = nil
	resp.Header.Set("Content-Type", "application/json")
	resp.Header.Set("Content-Length", strconv.Itoa(len(lostConnectionBody)))
	return resp, nil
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
