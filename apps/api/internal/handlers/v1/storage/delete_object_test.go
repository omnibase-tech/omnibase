package storage

import (
	"context"
	"io"
	"log/slog"
	"os"
	"testing"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
	"github.com/stretchr/testify/require"

	"api/internal/authn"
	"api/internal/database/repository"
	"api/internal/handlers"
	"api/internal/logger"
	repository_mocks "api/internal/mocks/repository"
	"api/internal/services/permissions"
)

func TestMain(m *testing.M) {
	logger.Logger = &logger.CustomLogger{Logger: slog.New(slog.NewTextHandler(io.Discard, nil))}
	os.Exit(m.Run())
}

type fakeDeleter struct {
	keys []string
	err  error
}

func (f *fakeDeleter) DeleteObject(_ context.Context, key string) error {
	f.keys = append(f.keys, key)
	return f.err
}

func deleteInput() *DeleteObjectInput {
	return &DeleteObjectInput{
		AuthCtx: handlers.AuthCtx{Method: authn.AuthServiceKey, TenantID: uuid.New()},
		Body:    DeleteObjectRequest{Path: "tenants/1/a.png"},
	}
}

func deleteHandler(repo repository.Querier, deleter *fakeDeleter) *Handler {
	return New(Deps{
		Repo: repo, Deleter: deleter, BucketName: "bucket",
		Perms: permissions.New("http://127.0.0.1:1", "http://127.0.0.1:1"),
	})
}

func TestDeleteObject_RemovesTheFileAndItsRow(t *testing.T) {
	id := uuid.New()
	repo := repository_mocks.NewMockQuerier(t)
	repo.EXPECT().GetStorageObjectByPath(mock.Anything, mock.Anything).Return(repository.GetStorageObjectByPathRow{ID: id}, nil)
	repo.EXPECT().DeleteStorageObjectByID(mock.Anything, id).Return(nil)
	deleter := &fakeDeleter{}

	out, err := deleteHandler(repo, deleter).DeleteObject(t.Context(), deleteInput())

	require.NoError(t, err)
	assert.Equal(t, "file deleted", out.Body.Message)
	assert.Equal(t, []string{"tenants/1/a.png"}, deleter.keys)
}

func TestDeleteObject_KeepsTheRowWhenTheFileCannotBeDeleted(t *testing.T) {
	repo := repository_mocks.NewMockQuerier(t)
	repo.EXPECT().GetStorageObjectByPath(mock.Anything, mock.Anything).Return(repository.GetStorageObjectByPathRow{ID: uuid.New()}, nil)

	_, err := deleteHandler(repo, &fakeDeleter{err: assert.AnError}).DeleteObject(t.Context(), deleteInput())

	require.ErrorContains(t, err, DeleteObjectError.Error())
	repo.AssertNotCalled(t, "DeleteStorageObjectByID", mock.Anything, mock.Anything)
}
