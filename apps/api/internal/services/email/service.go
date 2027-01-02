package email

import (
	"context"
	"errors"
	"net/url"
	"strconv"
	"strings"

	"api/internal/database/repository"
	"api/internal/logger"
	"api/internal/services/email_senders"
	"api/internal/services/email_senders/backend"
)

var InvalidSMTPURIError = errors.New("Invalid SMTP connection URI")

type Senders interface {
	Deliver(ctx context.Context, args email_senders.DeliverArgs) (*email_senders.Delivery, error)
}

type Service struct {
	repo            repository.Querier
	senders         Senders
	project         backend.ProjectMailer
	capSource       CapSource
	host            string
	port            string
	username        string
	password        string
	defaultFrom     string
	disableStartTLS bool
	extraHeaders    []string
}

type Deps struct {
	Repo          repository.Querier
	Senders       Senders
	Project       backend.ProjectMailer
	CapSource     CapSource
	ConnectionURI string
	DefaultFrom   string
	ExtraHeaders  []string
}

func New(deps Deps) (*Service, error) {
	if deps.ConnectionURI == "" && deps.Project == nil {
		return nil, InvalidSMTPURIError
	}

	parsed, err := url.Parse(deps.ConnectionURI)
	if err != nil {
		return nil, InvalidSMTPURIError
	}

	hostParts := strings.Split(parsed.Host, ":")
	host := hostParts[0]
	port := "587"
	if len(hostParts) > 1 {
		port = hostParts[1]
	}

	username := ""
	password := ""
	if parsed.User != nil {
		username = parsed.User.Username()
		password, _ = parsed.User.Password()
	}

	disableStartTLS, _ := strconv.ParseBool(parsed.Query().Get("disable_starttls"))

	logger.Logger.Debug("Initialized email service", "host", host, "port", port, "disable_starttls", disableStartTLS)

	return &Service{
		repo:            deps.Repo,
		senders:         deps.Senders,
		project:         deps.Project,
		capSource:       deps.CapSource,
		host:            host,
		port:            port,
		username:        username,
		password:        password,
		defaultFrom:     deps.DefaultFrom,
		disableStartTLS: disableStartTLS,
		extraHeaders:    deps.ExtraHeaders,
	}, nil
}
