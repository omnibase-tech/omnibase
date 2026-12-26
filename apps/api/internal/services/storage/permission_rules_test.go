package storage

import (
	"context"
	"io"
	"strings"
	"testing"

	"github.com/aws/aws-sdk-go-v2/service/s3"
	s3types "github.com/aws/aws-sdk-go-v2/service/s3/types"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

type fakeObjectStore struct {
	body string
	err  error
	put  string
}

func (f *fakeObjectStore) GetObject(context.Context, *s3.GetObjectInput, ...func(*s3.Options)) (*s3.GetObjectOutput, error) {
	if f.err != nil {
		return nil, f.err
	}
	return &s3.GetObjectOutput{Body: io.NopCloser(strings.NewReader(f.body))}, nil
}

func (f *fakeObjectStore) PutObject(_ context.Context, in *s3.PutObjectInput, _ ...func(*s3.Options)) (*s3.PutObjectOutput, error) {
	body, err := io.ReadAll(in.Body)
	if err != nil {
		return nil, err
	}
	f.put = *in.Bucket + "/" + *in.Key + ": " + string(body)
	return nil, f.err
}

func TestS3PermissionRules_Get(t *testing.T) {
	for name, tt := range map[string]struct {
		store  fakeObjectStore
		bucket string
		rules  string
		found  bool
		want   error
	}{
		"deployed":      {fakeObjectStore{body: "class A {}"}, "bucket", "class A {}", true, nil},
		"none deployed": {fakeObjectStore{err: &s3types.NoSuchKey{}}, "bucket", "", false, nil},
		"no bucket":     {fakeObjectStore{err: assert.AnError}, "", "", false, nil},
		"s3 is down":    {fakeObjectStore{err: assert.AnError}, "bucket", "", false, GetPermissionRulesError},
	} {
		t.Run(name, func(t *testing.T) {
			rules, found, err := (&s3PermissionRules{client: &tt.store, bucket: tt.bucket}).GetPermissionRules(t.Context())
			require.ErrorIs(t, err, tt.want)
			assert.Equal(t, tt.found, found)
			assert.Equal(t, tt.rules, rules)
		})
	}
}

func TestS3PermissionRules_Put(t *testing.T) {
	store := &fakeObjectStore{}
	rules := &s3PermissionRules{client: store, bucket: "bucket"}
	require.NoError(t, rules.PutPermissionRules(t.Context(), "class A {}"))
	assert.Equal(t, "bucket/internal/permissions.ts: class A {}", store.put)
	store.err = assert.AnError
	require.ErrorIs(t, rules.PutPermissionRules(t.Context(), "x"), PutPermissionRulesError)
}
