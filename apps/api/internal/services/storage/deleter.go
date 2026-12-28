package storage

import (
	"context"
	"errors"
	"fmt"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"

	"api/internal/config"
	"api/internal/services/storage/credentials/managed"
)

var DeleteObjectError = errors.New("Failed to delete S3 object")

type Deleter interface {
	DeleteObject(ctx context.Context, key string) error
}

func NewDeleter(cfg *config.Config, client *s3.Client) (Deleter, error) {
	if cfg.ManagedHostingConfig.IsManaged {
		return managed.New(&cfg.ManagedHostingConfig)
	}
	return &s3Deleter{client: client, bucket: cfg.S3Config.BucketName}, nil
}

type s3Deleter struct {
	client *s3.Client
	bucket string
}

func (d *s3Deleter) DeleteObject(ctx context.Context, key string) error {
	if _, err := d.client.DeleteObject(ctx, &s3.DeleteObjectInput{
		Bucket: aws.String(d.bucket),
		Key:    aws.String(key),
	}); err != nil {
		return fmt.Errorf("%w: %w", DeleteObjectError, err)
	}
	return nil
}
