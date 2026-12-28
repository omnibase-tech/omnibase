package storage

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	s3types "github.com/aws/aws-sdk-go-v2/service/s3/types"
	smithyhttp "github.com/aws/smithy-go/transport/http"

	"api/internal/config"
	"api/internal/services/storage/credentials/managed"
)

const PermissionRulesKey = "internal/permissions.ts"

var (
	GetPermissionRulesError = errors.New("Failed to load permission rules")
	PutPermissionRulesError = errors.New("Failed to save permission rules")
)

type PermissionRules interface {
	GetPermissionRules(ctx context.Context) (string, bool, error)
	PutPermissionRules(ctx context.Context, rules string) error
}

func NewPermissionRules(cfg *config.Config, client *s3.Client) (PermissionRules, error) {
	if cfg.ManagedHostingConfig.IsManaged {
		return managed.New(&cfg.ManagedHostingConfig)
	}
	return &s3PermissionRules{client: client, bucket: cfg.S3Config.BucketName}, nil
}

type objectStore interface {
	GetObject(ctx context.Context, params *s3.GetObjectInput, optFns ...func(*s3.Options)) (*s3.GetObjectOutput, error)
	PutObject(ctx context.Context, params *s3.PutObjectInput, optFns ...func(*s3.Options)) (*s3.PutObjectOutput, error)
}

type s3PermissionRules struct {
	client objectStore
	bucket string
}

func (r *s3PermissionRules) GetPermissionRules(ctx context.Context) (string, bool, error) {
	if r.bucket == "" {
		return "", false, nil
	}
	out, err := r.client.GetObject(ctx, &s3.GetObjectInput{
		Bucket: aws.String(r.bucket),
		Key:    aws.String(PermissionRulesKey),
	})
	if err != nil {
		if isObjectNotFound(err) {
			return "", false, nil
		}
		return "", false, fmt.Errorf("%w: %w", GetPermissionRulesError, err)
	}
	defer out.Body.Close()

	rules, err := io.ReadAll(out.Body)
	if err != nil {
		return "", false, fmt.Errorf("%w: %w", GetPermissionRulesError, err)
	}
	return string(rules), true, nil
}

func (r *s3PermissionRules) PutPermissionRules(ctx context.Context, rules string) error {
	if _, err := r.client.PutObject(ctx, &s3.PutObjectInput{
		Bucket:      aws.String(r.bucket),
		Key:         aws.String(PermissionRulesKey),
		Body:        strings.NewReader(rules),
		ContentType: aws.String("text/plain; charset=utf-8"),
	}); err != nil {
		return fmt.Errorf("%w: %w", PutPermissionRulesError, err)
	}
	return nil
}

func isObjectNotFound(err error) bool {
	var notFound *s3types.NotFound
	if errors.As(err, &notFound) {
		return true
	}
	var noSuchKey *s3types.NoSuchKey
	if errors.As(err, &noSuchKey) {
		return true
	}
	var responseErr *smithyhttp.ResponseError
	if errors.As(err, &responseErr) {
		return responseErr.HTTPStatusCode() == http.StatusNotFound
	}
	return false
}
