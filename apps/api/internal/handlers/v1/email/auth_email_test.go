package email

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"

	emailsvc "api/internal/services/email"
	"api/internal/services/email_senders/backend"
)

type fakeAuthMailer struct {
	sent []emailsvc.SendAuthEmailArgs
	err  error
}

func (f *fakeAuthMailer) SendAuthEmail(_ context.Context, args emailsvc.SendAuthEmailArgs) error {
	f.sent = append(f.sent, args)
	return f.err
}

func TestSendAuthEmail(t *testing.T) {
	gin.SetMode(gin.TestMode)
	const body = `{"recipient":"ada@example.com","subject":"Hi","body":"plain","html_body":"<p>html</p>","template_type":"recovery_code_valid","template_data":{"recovery_code":"1"}}`

	for name, test := range map[string]struct {
		configured, key, body string
		err                   error
		status, sent          int
	}{
		"sent":             {"key", "key", body, nil, 200, 1},
		"wrong key":        {"key", "nope", body, nil, 401, 0},
		"no key":           {"key", "", body, nil, 401, 0},
		"key isn't set up": {"", "", body, nil, 401, 0},
		"bad body":         {"key", "key", `{"subject":"Hi"}`, nil, 400, 0},
		"rejected":         {"key", "key", body, fmt.Errorf("x: %w", backend.RejectedError), 400, 1},
		"try again later":  {"key", "key", body, fmt.Errorf("x: %w", backend.UnavailableError), 503, 1},
		"hourly limit":     {"key", "key", body, fmt.Errorf("x: %w", backend.AuthLimitError), 503, 1},
	} {
		t.Run(name, func(t *testing.T) {
			mailer := &fakeAuthMailer{err: test.err}
			router := gin.New()
			router.POST("/", NewInternal(InternalDeps{Mailer: mailer, ServiceKey: test.configured}).SendAuthEmail)
			request := httptest.NewRequest(http.MethodPost, "/", strings.NewReader(test.body))
			request.Header.Set("X-Service-Key", test.key)
			recorder := httptest.NewRecorder()
			router.ServeHTTP(recorder, request)

			assert.Equal(t, test.status, recorder.Code)
			assert.Len(t, mailer.sent, test.sent)
			if test.sent == 1 {
				assert.Equal(t, emailsvc.SendAuthEmailArgs{
					To: "ada@example.com", Subject: "Hi", Plain: "plain", HTML: "<p>html</p>",
					TemplateType: "recovery_code_valid", TemplateData: map[string]any{"recovery_code": "1"},
				}, mailer.sent[0])
			}
		})
	}
}
