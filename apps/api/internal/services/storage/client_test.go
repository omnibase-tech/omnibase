package storage

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	v4 "github.com/aws/aws-sdk-go-v2/aws/signer/v4"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"api/internal/config"
	"api/internal/services/storage/credentials"
)

type rotatingProvider struct {
	secrets []string
	calls   int
}

func (p *rotatingProvider) Retrieve(context.Context) (aws.Credentials, error) {
	secret := p.secrets[min(p.calls, len(p.secrets)-1)]
	p.calls++
	return aws.Credentials{
		AccessKeyID:     "shared-access-key",
		SecretAccessKey: secret,
		SessionToken:    "token-for-" + secret,
		CanExpire:       true,
		Expires:         time.Now().Add(-time.Second),
	}, nil
}

func expectedAuthorization(t *testing.T, r *http.Request, secret string) string {
	t.Helper()
	signedAt, err := time.Parse("20060102T150405Z", r.Header.Get("X-Amz-Date"))
	require.NoError(t, err)
	_, rest, _ := strings.Cut(r.Header.Get("Authorization"), "SignedHeaders=")
	signed, _, _ := strings.Cut(rest, ",")

	check, err := http.NewRequest(r.Method, "http://"+r.Host+r.URL.RequestURI(), nil)
	require.NoError(t, err)
	check.Host = r.Host
	for _, name := range strings.Split(signed, ";") {
		switch name {
		case "host", "x-amz-date", "x-amz-security-token":
		case "content-length":
			check.ContentLength = r.ContentLength
		default:
			check.Header[http.CanonicalHeaderKey(name)] = r.Header.Values(name)
		}
	}
	creds := aws.Credentials{AccessKeyID: "shared-access-key", SecretAccessKey: secret, SessionToken: r.Header.Get("X-Amz-Security-Token")}
	err = v4.NewSigner(func(o *v4.SignerOptions) { o.DisableURIPathEscaping = true }).
		SignHTTP(context.Background(), creds, check, r.Header.Get("X-Amz-Content-Sha256"), "s3", "auto", signedAt)
	require.NoError(t, err)
	return check.Header.Get("Authorization")
}

func TestNewClients_SignsWithTheNewSecretAfterRenewal(t *testing.T) {
	var got, want []string
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = io.Copy(io.Discard, r.Body)
		secret := strings.TrimPrefix(r.Header.Get("X-Amz-Security-Token"), "token-for-")
		got = append(got, r.Header.Get("Authorization"))
		want = append(want, expectedAuthorization(t, r, secret))
	}))
	defer server.Close()

	creds := credentials.NewService(&rotatingProvider{secrets: []string{"first", "second"}}, "bucket", server.URL, "auto", credentials.Options{})
	clients, err := NewClients(context.Background(), &config.Config{S3Config: config.S3Config{
		Endpoint: server.URL, PublicEndpoint: server.URL, BucketName: "bucket", Region: "auto", ForcePathStyle: true,
	}}, creds)
	require.NoError(t, err)

	for range 2 {
		_, err := clients.Internal.HeadBucket(context.Background(), &s3.HeadBucketInput{Bucket: aws.String("bucket")})
		require.NoError(t, err)
	}
	require.Len(t, got, 2)
	assert.Equal(t, want[0], got[0])
	assert.Equal(t, want[1], got[1])
}
