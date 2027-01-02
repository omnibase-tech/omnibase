package email_senders

import (
	"context"
	"testing"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"

	"api/internal/database/repository"
	repository_mocks "api/internal/mocks/repository"
	"api/internal/services/email_senders/backend"
)

type failingDeletes struct {
	backend.Backend
	sender, domain error
}

func (f failingDeletes) DeleteSender(context.Context, backend.SenderArgs) error { return f.sender }
func (f failingDeletes) DeleteDomain(context.Context, backend.DomainRef) error  { return f.domain }

func tenantWithEmail(t *testing.T) (*repository_mocks.MockQuerier, uuid.UUID, uuid.UUID) {
	t.Helper()
	senderID, domainID := uuid.New(), uuid.New()
	repo := repository_mocks.NewMockQuerier(t)
	repo.EXPECT().ListEmailSenders(mock.Anything, mock.Anything).
		Return([]repository.ListEmailSendersRow{{EmailSender: repository.EmailSender{ID: senderID}}}, nil)
	repo.EXPECT().ListEmailDomains(mock.Anything, mock.Anything).
		Return([]repository.EmailDomain{{ID: domainID, Domain: "mail.example.com"}}, nil)
	return repo, senderID, domainID
}

func TestDeleteForTenant_SkipsWhatWasNeverSetUp(t *testing.T) {
	repo, senderID, domainID := tenantWithEmail(t)
	repo.EXPECT().DeleteEmailSender(mock.Anything, senderID).Return(nil)
	repo.EXPECT().ListEmailSendersByDomain(mock.Anything, &domainID).Return(nil, nil)
	repo.EXPECT().DeleteEmailDomain(mock.Anything, domainID).Return(nil)
	service := New(Deps{Repo: repo, Backend: failingDeletes{sender: backend.SenderNotFoundError, domain: backend.DomainNotFoundError}})

	assert.NoError(t, service.DeleteForTenant(t.Context(), uuid.NewString()))
}

func TestDeleteForTenant_KeepsTheSenderWhenTheBackendIsDown(t *testing.T) {
	repo, _, _ := tenantWithEmail(t)
	service := New(Deps{Repo: repo, Backend: failingDeletes{sender: backend.UnavailableError}})

	assert.ErrorIs(t, service.DeleteForTenant(t.Context(), uuid.NewString()), backend.UnavailableError)
}
