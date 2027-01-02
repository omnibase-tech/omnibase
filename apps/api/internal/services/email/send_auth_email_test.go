package email

import (
	"context"
	"errors"
	"testing"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
	"github.com/stretchr/testify/require"

	"api/internal/database/repository"
	repository_mocks "api/internal/mocks/repository"
	"api/internal/services/email_senders"
	"api/internal/services/email_senders/backend"
)

type fakeSenders struct {
	delivery *email_senders.Delivery
	err      error
}

func (f fakeSenders) Deliver(context.Context, email_senders.DeliverArgs) (*email_senders.Delivery, error) {
	return f.delivery, f.err
}

type fakeProject struct {
	sent []backend.ProjectEmail
	err  error
}

func (f *fakeProject) SendProjectEmail(_ context.Context, email backend.ProjectEmail) (string, error) {
	f.sent = append(f.sent, email)
	return "m-1", f.err
}

func resetEmail() SendAuthEmailArgs {
	return SendAuthEmailArgs{
		To: "ada@example.com", Subject: "Your code is 162413", Plain: "Code: 162413", HTML: "<b>162413</b>",
		TemplateType: "recovery_code_valid", TemplateData: map[string]any{"recovery_code": "162413"},
	}
}

func TestSendAuthEmail_SendsTheCodeButNeverSavesIt(t *testing.T) {
	repo := repository_mocks.NewMockQuerier(t)
	var saved repository.RecordEmailSendParams
	repo.EXPECT().RecordEmailSend(mock.Anything, mock.Anything).
		RunAndReturn(func(_ context.Context, params repository.RecordEmailSendParams) (repository.EmailHistory, error) {
			saved = params
			return repository.EmailHistory{}, nil
		})
	project := &fakeProject{}
	service := &Service{repo: repo, senders: fakeSenders{}, project: project, capSource: fixedCap(1)}

	require.NoError(t, service.SendAuthEmail(t.Context(), resetEmail()))

	assert.Equal(t, []backend.ProjectEmail{{
		Kind: backend.KindAuth, To: "ada@example.com", Subject: "Your code is 162413", HTML: "<b>162413</b>", Text: "Code: 162413",
	}}, project.sent)
	assert.Equal(t, "Your code is [redacted]", saved.Subject)
	assert.Equal(t, "Code: [redacted]", saved.PlaintextBody)
	assert.Equal(t, "<b>[redacted]</b>", saved.HtmlBody)
	assert.Empty(t, saved.TemplateData)
	assert.Nil(t, saved.SenderID)
	assert.Equal(t, "recovery_code_valid", *saved.TemplateType)
	assert.Equal(t, "m-1", *saved.ProviderMessageID)
}

func TestSendAuthEmail_UsesTheProjectAddressWhenTheSenderIsBlocked(t *testing.T) {
	for name, test := range map[string]struct {
		senders fakeSenders
		project int
		err     error
	}{
		"sender works":         {fakeSenders{delivery: &email_senders.Delivery{SenderID: uuid.New()}}, 0, nil},
		"monthly limit":        {fakeSenders{err: backend.MonthlyLimitError}, 1, nil},
		"sender paused":        {fakeSenders{err: backend.SendingPausedError}, 1, nil},
		"sender is down":       {fakeSenders{err: backend.UnavailableError}, 0, backend.UnavailableError},
		"recipient is refused": {fakeSenders{err: backend.RejectedError}, 0, backend.RejectedError},
	} {
		t.Run(name, func(t *testing.T) {
			project := &fakeProject{}
			err := (&Service{senders: test.senders, project: project}).SendAuthEmail(t.Context(), resetEmail())
			assert.Len(t, project.sent, test.project)
			assert.ErrorIs(t, err, test.err)
		})
	}
}

func TestSend_AppEmailsStillStopAtTheMonthlyLimit(t *testing.T) {
	project := &fakeProject{}
	err := (&Service{senders: fakeSenders{err: backend.MonthlyLimitError}, project: project}).
		Send(t.Context(), SendArgs{To: "a@example.com", Subject: "x", HTML: "x"})
	assert.ErrorIs(t, err, backend.MonthlyLimitError)
	assert.Empty(t, project.sent)

	project.err = errors.New("down")
	err = (&Service{senders: fakeSenders{}, project: project}).Send(t.Context(), SendArgs{To: "a@example.com", Subject: "x", HTML: "x"})
	assert.ErrorIs(t, err, SendError)
	assert.Equal(t, backend.KindApp, project.sent[0].Kind)
}

func TestRedact(t *testing.T) {
	link := "https://app.example.com/auth/verification?code=162413&flow=f-1"
	for name, test := range map[string]struct {
		data map[string]any
		text string
		want string
	}{
		"code":                  {map[string]any{"verification_code": "162413"}, "Use 162413 now", "Use [redacted] now"},
		"escaped link":          {map[string]any{"verification_url": link}, `<a href="https://app.example.com/auth/verification?code=162413&amp;flow=f-1">Go</a>`, `<a href="[redacted]">Go</a>`},
		"link built by hand":    {map[string]any{"verification_url": link}, "https://x.com/?c=162413", "https://x.com/?c=[redacted]"},
		"recovery link":         {map[string]any{"recovery_url": "https://x.com/?token=AbC123"}, "https://x.com/?token=AbC123", "[redacted]"},
		"spaced code":           {map[string]any{"login_code": "162413"}, "1 6 2 4 1 3", notSaved},
		"one box per digit":     {map[string]any{"login_code": "162413"}, "<i>1</i><i>6</i><i class=\"a\">2</i><i>4</i><i>1</i><i>3</i>", notSaved},
		"digits as entities":    {map[string]any{"login_code": "162413"}, "&#49;62413", notSaved},
		"changed case":          {map[string]any{"login_code": "ABCD12"}, "abcd12", notSaved},
		"request url isn't one": {map[string]any{"request_url": "https://x.com/"}, "Go to https://x.com/", "Go to https://x.com/"},
		"no code":               {map[string]any{"to": "a@example.com"}, "No account for a@example.com", "No account for a@example.com"},
		"ignores odd data":      {map[string]any{"login_code": 5, "other_code": ""}, "x5", "x5"},
	} {
		t.Run(name, func(t *testing.T) {
			assert.Equal(t, test.want, newRedactor(test.data).redact(test.text))
		})
	}
}
