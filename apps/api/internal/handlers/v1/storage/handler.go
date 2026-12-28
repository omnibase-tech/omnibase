package storage

import (
	"github.com/aws/aws-sdk-go-v2/service/s3"

	"api/internal/database/repository"
	"api/internal/services/permissions"
	storagesvc "api/internal/services/storage"
	storagecredentials "api/internal/services/storage/credentials"
)

type Handler struct {
	repo        repository.Querier
	perms       *permissions.Service
	s3          *s3.Client
	s3Public    *s3.Client
	deleter     storagesvc.Deleter
	bucketName  string
	credentials *storagecredentials.Service
}

type Deps struct {
	Repo        repository.Querier
	Perms       *permissions.Service
	S3          *s3.Client
	S3Public    *s3.Client
	Deleter     storagesvc.Deleter
	BucketName  string
	Credentials *storagecredentials.Service
}

func New(deps Deps) *Handler {
	return &Handler{
		repo:        deps.Repo,
		perms:       deps.Perms,
		s3:          deps.S3,
		s3Public:    deps.S3Public,
		deleter:     deps.Deleter,
		bucketName:  deps.BucketName,
		credentials: deps.Credentials,
	}
}
