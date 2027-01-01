package rest

import (
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const lostConnectionAnswer = `{"code":"","details":null,"hint":null,"message":""}`

func serveLost(t *testing.T, answer string, times int) (*httptest.Server, *int) {
	t.Helper()
	calls := 0
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls++
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		if calls <= times {
			w.WriteHeader(http.StatusBadRequest)
			_, _ = io.WriteString(w, answer)
			return
		}
		_, _ = io.WriteString(w, `[{"id":1}]`)
	}))
	t.Cleanup(upstream.Close)

	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.Any("/rest/*path", testHandler(t, upstream.URL).Proxy)
	gateway := httptest.NewServer(router)
	t.Cleanup(gateway.Close)
	return gateway, &calls
}

func send(t *testing.T, method, url, body string) (int, string) {
	t.Helper()
	req, err := http.NewRequest(method, url, strings.NewReader(body))
	require.NoError(t, err)
	if body == "" {
		req.Body = http.NoBody
		req.ContentLength = 0
	}
	resp, err := http.DefaultClient.Do(req)
	require.NoError(t, err)
	defer resp.Body.Close()
	got, err := io.ReadAll(resp.Body)
	require.NoError(t, err)
	return resp.StatusCode, string(got)
}

func TestProxy_RetriesAReadWhenTheDatabaseConnectionWasLost(t *testing.T) {
	gateway, calls := serveLost(t, lostConnectionAnswer, 1)

	status, body := send(t, http.MethodGet, gateway.URL+"/rest/tasks", "")

	assert.Equal(t, http.StatusOK, status)
	assert.Equal(t, `[{"id":1}]`, body)
	assert.Equal(t, 2, *calls)
}

func TestProxy_ReportsALostConnectionOnAWriteWithoutRepeatingIt(t *testing.T) {
	gateway, calls := serveLost(t, lostConnectionAnswer, 1)

	status, body := send(t, http.MethodPost, gateway.URL+"/rest/tasks", `{"title":"one"}`)

	assert.Equal(t, http.StatusServiceUnavailable, status)
	assert.JSONEq(t, `{"error":"PostgREST unavailable"}`, body)
	assert.Equal(t, 1, *calls)
}

func TestProxy_PassesRealBadRequestsThrough(t *testing.T) {
	answer := `{"code":"PGRST100","message":"` + strings.Repeat("x", 3*maxLostConnectionBody) + `"}`
	gateway, calls := serveLost(t, answer, 1)

	status, body := send(t, http.MethodGet, gateway.URL+"/rest/tasks", "")

	assert.Equal(t, http.StatusBadRequest, status)
	assert.Equal(t, answer, body)
	assert.Equal(t, 1, *calls)
}

func TestProxy_GetsPastAPoolOfLostConnections(t *testing.T) {
	gateway, calls := serveLost(t, lostConnectionAnswer, 10)

	status, body := send(t, http.MethodGet, gateway.URL+"/rest/tasks", "")

	assert.Equal(t, http.StatusOK, status)
	assert.JSONEq(t, `[{"id":1}]`, body)
	assert.Equal(t, 11, *calls)
}
