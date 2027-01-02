package selfhosted

import (
	"context"
	"net"
	"strings"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/cloudwatch"
	"github.com/aws/aws-sdk-go-v2/service/sesv2"

	"api/internal/config"
	"api/internal/database/repository"
)

type Resolver interface {
	LookupTXT(ctx context.Context, name string) ([]string, error)
	LookupMX(ctx context.Context, name string) ([]*net.MX, error)
}

type Backend struct {
	repo      repository.Querier
	ses       *sesv2.Client
	metrics   *cloudwatch.Client
	dns       Resolver
	region    string
	configSet string
	prefix    string
	fromEmail string
	now       func() time.Time
}

type Deps struct {
	Repo      repository.Querier
	Config    config.SESConfig
	FromEmail string
	DNS       Resolver
	Now       func() time.Time
}

func New(deps Deps) *Backend {
	awsConfig := aws.Config{
		Region:      deps.Config.Region,
		Credentials: credentials.NewStaticCredentialsProvider(deps.Config.AccessKey, deps.Config.SecretKey, ""),
	}
	if deps.Config.Endpoint != "" {
		awsConfig.BaseEndpoint = aws.String(deps.Config.Endpoint)
	}
	dns := deps.DNS
	if dns == nil {
		dns = net.DefaultResolver
	}
	now := deps.Now
	if now == nil {
		now = time.Now
	}
	return &Backend{
		repo:      deps.Repo,
		ses:       sesv2.NewFromConfig(awsConfig),
		metrics:   cloudwatch.NewFromConfig(awsConfig),
		dns:       dns,
		region:    deps.Config.Region,
		configSet: deps.Config.ConfigurationSet,
		prefix:    strings.Trim(deps.Config.TenantPrefix, "-"),
		fromEmail: deps.FromEmail,
		now:       now,
	}
}
