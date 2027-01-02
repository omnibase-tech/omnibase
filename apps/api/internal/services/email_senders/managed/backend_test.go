package managed

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"api/internal/config"
	"api/internal/services/email_senders/backend"
)

type call struct {
	method, path, query, key, branch string
	body                             map[string]any
}

func serve(t *testing.T, status int, response string) (*Backend, *call) {
	t.Helper()
	got := &call{}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, _ := io.ReadAll(r.Body)
		*got = call{method: r.Method, path: r.URL.Path, query: r.URL.RawQuery, key: r.Header.Get("X-API-Key"), branch: r.Header.Get("X-Branch-Id")}
		_ = json.Unmarshal(raw, &got.body)
		w.WriteHeader(status)
		_, _ = io.WriteString(w, response)
	}))
	t.Cleanup(server.Close)
	b, err := New(&config.ManagedHostingConfig{ManagedHostingAPIURL: server.URL + "/", InternalServiceToken: "token", BranchID: "branch"})
	require.NoError(t, err)
	return b, got
}

func TestEnsureSender_LinksTheDomain(t *testing.T) {
	b, got := serve(t, http.StatusOK, `{"data":{"ses_tenant_name":"app-main-abc","domain_verified":true}}`)
	sender, domain := uuid.New(), uuid.New()

	name, err := b.EnsureSender(t.Context(), backend.SenderArgs{SenderID: sender, Domain: &backend.DomainRef{ID: domain}})

	require.NoError(t, err)
	assert.Equal(t, "app-main-abc", name)
	assert.Equal(t, call{
		method: http.MethodPut, path: "/api/v1/email/senders/" + sender.String(), key: "token", branch: "branch",
		body: map[string]any{"domain_id": domain.String()},
	}, *got)

	_, err = b.EnsureSender(t.Context(), backend.SenderArgs{SenderID: sender})
	require.NoError(t, err)
	assert.Equal(t, map[string]any{"domain_id": nil}, got.body)
}

func TestSend_ReturnsTheMessageID(t *testing.T) {
	b, got := serve(t, http.StatusOK, `{"data":{"message_id":"m-1"}}`)
	id := uuid.New()
	messageID, err := b.Send(t.Context(), backend.SendArgs{SenderID: id, From: "a@mail.example.com", FromName: "Acme", To: "b@example.net", Subject: "Hi", HTML: "<p>x</p>"})
	require.NoError(t, err)
	assert.Equal(t, "m-1", messageID)
	assert.Equal(t, "/api/v1/email/senders/"+id.String()+"/send", got.path)
	assert.Equal(t, "Acme", got.body["from_name"])
}

func TestUsageAndDomains(t *testing.T) {
	b, got := serve(t, http.StatusOK, `{"data":{"sent":4,"bounced":1,"spam_complaints":2}}`)
	start := time.Date(2027, 1, 1, 0, 0, 0, 0, time.UTC)
	usage, err := b.Usage(t.Context(), backend.UsageArgs{SenderID: uuid.New(), Start: start, End: start.AddDate(0, 0, 1)})
	require.NoError(t, err)
	assert.Equal(t, backend.EmailSenderUsage{Sent: 4, Bounced: 1, SpamComplaints: 2}, *usage)
	assert.Equal(t, "end=2027-01-02T00%3A00%3A00Z&start=2027-01-01T00%3A00%3A00Z", got.query)

	b, got = serve(t, http.StatusOK, `{"data":{"status":"verified","records":[{"purpose":"ownership","type":"TXT","name":"n","value":"v","required":true,"status":"found"}],"verified_at":"2027-01-01T00:00:00Z"}}`)
	domain := backend.DomainRef{ID: uuid.New(), Name: "mail.example.com"}
	state, err := b.ClaimDomain(t.Context(), domain)
	require.NoError(t, err)
	assert.Equal(t, backend.StatusVerified, state.Status)
	assert.Equal(t, "found", state.Records[0].Status)
	assert.Equal(t, map[string]any{"domain": "mail.example.com"}, got.body)
}

func TestErrors_KeepTheirMeaning(t *testing.T) {
	for response, tt := range map[string]struct {
		status int
		want   error
	}{
		`{"code":"monthly_limit"}`:      {http.StatusTooManyRequests, backend.MonthlyLimitError},
		`{"code":"sender_limit"}`:       {http.StatusForbidden, backend.SenderLimitError},
		`{"code":"domain_unavailable"}`: {http.StatusConflict, backend.DomainUnavailableError},
		`{"code":"branch_not_ready"}`:   {http.StatusConflict, backend.UnavailableError},
		`<html>bad gateway</html>`:      {http.StatusBadGateway, backend.UnavailableError},
	} {
		b, _ := serve(t, tt.status, response)
		_, err := b.Send(t.Context(), backend.SendArgs{SenderID: uuid.New()})
		assert.ErrorIs(t, err, tt.want, response)
	}
}

func TestSendProjectEmail_RetriesOnlyWhenNothingWasSent(t *testing.T) {
	for name, test := range map[string]struct {
		statuses []int
		tries    int
		ok       bool
	}{
		"works":            {[]int{200}, 1, true},
		"back after a 503": {[]int{503, 502, 200}, 3, true},
		"stays down":       {[]int{503, 503, 503}, 3, false},
		"might have sent":  {[]int{504}, 1, false},
		"server error":     {[]int{500}, 1, false},
	} {
		t.Run(name, func(t *testing.T) {
			tries := 0
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				w.WriteHeader(test.statuses[tries])
				tries++
				_, _ = io.WriteString(w, `{"data":{"message_id":"m-1"}}`)
			}))
			defer server.Close()
			b, err := New(&config.ManagedHostingConfig{ManagedHostingAPIURL: server.URL, InternalServiceToken: "token", BranchID: "branch"})
			require.NoError(t, err)
			b.retryDelay = time.Millisecond

			id, err := b.SendProjectEmail(t.Context(), backend.ProjectEmail{Kind: backend.KindAuth, To: "a@example.net", Subject: "Hi", Text: "x"})
			assert.Equal(t, test.tries, tries)
			if test.ok {
				require.NoError(t, err)
				assert.Equal(t, "m-1", id)
			} else {
				assert.ErrorIs(t, err, backend.UnavailableError)
			}
		})
	}

	b, err := New(&config.ManagedHostingConfig{ManagedHostingAPIURL: "http://127.0.0.1:1", InternalServiceToken: "token", BranchID: "branch"})
	require.NoError(t, err)
	b.retryDelay = time.Millisecond
	_, err = b.SendProjectEmail(t.Context(), backend.ProjectEmail{})
	assert.ErrorIs(t, err, errNotDelivered)
}

func TestSendProjectEmail_SendsTheKind(t *testing.T) {
	b, got := serve(t, http.StatusOK, `{"data":{"message_id":"m-1"}}`)
	_, err := b.SendProjectEmail(t.Context(), backend.ProjectEmail{Kind: backend.KindAuth, To: "a@example.net", Subject: "Hi", HTML: "<p>x</p>"})
	require.NoError(t, err)
	assert.Equal(t, "/api/v1/email/send", got.path)
	assert.Equal(t, map[string]any{"kind": "auth", "to": "a@example.net", "subject": "Hi", "html": "<p>x</p>", "text": ""}, got.body)
}
