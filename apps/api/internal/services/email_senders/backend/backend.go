package backend

import (
	"context"
	"errors"
	"time"

	"github.com/google/uuid"
)

const (
	StatusPending  = "pending"
	StatusVerified = "verified"
	StatusTaken    = "taken"
	StatusFailed   = "failed"
	StatusExpired  = "expired"
)

var (
	UnavailableError       = errors.New("Email senders are temporarily unavailable")
	SenderNotFoundError    = errors.New("Email sender not found")
	SenderLimitError       = errors.New("This project has reached its email sender limit")
	DomainNotFoundError    = errors.New("Email domain not found")
	DomainLimitError       = errors.New("This project has reached its email domain limit")
	DomainUnavailableError = errors.New("This domain can't be used")
	InvalidDomainError     = errors.New("Enter a domain such as mail.example.com")
	FromNotAllowedError    = errors.New("The from address must be on the sender's verified domain")
	SendingPausedError     = errors.New("Sending is paused for this sender")
	RejectedError          = errors.New("The email was rejected")
	MonthlyLimitError      = errors.New("Email monthly limit reached")
	AuthLimitError         = errors.New("Too many sign-in emails this hour")
)

type EmailDNSRecord struct {
	Purpose  string `json:"purpose" enum:"ownership,dkim,mail_from,spf,dmarc"`
	Type     string `json:"type" enum:"TXT,CNAME,MX"`
	Name     string `json:"name" example:"_omnibase.mail.example.com"`
	Value    string `json:"value"`
	Priority int    `json:"priority,omitempty"`
	Required bool   `json:"required"`
	Status   string `json:"status" enum:"found,missing,unknown"`
}

type DomainRef struct {
	ID       uuid.UUID
	Name     string
	Verified bool
}

type SenderArgs struct {
	SenderID      uuid.UUID
	SESTenantName string
	Domain        *DomainRef
}

type SendArgs struct {
	SenderID      uuid.UUID
	SESTenantName string
	From          string
	FromName      string
	To            string
	Subject       string
	HTML          string
	Text          string
}

type UsageArgs struct {
	SenderID      uuid.UUID
	SESTenantName string
	Start         time.Time
	End           time.Time
}

type EmailSenderUsage struct {
	Sent           int64 `json:"sent"`
	Bounced        int64 `json:"bounced"`
	SpamComplaints int64 `json:"spam_complaints"`
}

type DomainState struct {
	Status     string           `json:"status"`
	Records    []EmailDNSRecord `json:"records"`
	VerifiedAt *time.Time       `json:"verified_at"`
}

const (
	KindApp  = "app"
	KindAuth = "auth"
)

type ProjectEmail struct {
	Kind    string
	To      string
	Subject string
	HTML    string
	Text    string
}

type ProjectMailer interface {
	SendProjectEmail(ctx context.Context, email ProjectEmail) (messageID string, err error)
}

type Backend interface {
	EnsureSender(ctx context.Context, args SenderArgs) (sesTenantName string, err error)
	DeleteSender(ctx context.Context, args SenderArgs) error
	Send(ctx context.Context, args SendArgs) (messageID string, err error)
	Usage(ctx context.Context, args UsageArgs) (*EmailSenderUsage, error)
	ClaimDomain(ctx context.Context, domain DomainRef) (*DomainState, error)
	GetDomain(ctx context.Context, domain DomainRef) (*DomainState, error)
	CheckDomain(ctx context.Context, domain DomainRef) (*DomainState, error)
	DeleteDomain(ctx context.Context, domain DomainRef) error
}
