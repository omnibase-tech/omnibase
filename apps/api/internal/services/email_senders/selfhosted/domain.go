package selfhosted

import (
	"context"
	"errors"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/sesv2"
	"github.com/aws/aws-sdk-go-v2/service/sesv2/types"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"

	"api/internal/database/repository"
	"api/internal/services/email_senders/backend"
)

const (
	senderDomainTag       = "omnibase-sender-domain"
	defaultDKIMHostedZone = "dkim.amazonses.com"
	ownershipGrace        = 72 * time.Hour
	uniqueViolation       = "23505"
)

func (b *Backend) ClaimDomain(ctx context.Context, domain backend.DomainRef) (*backend.DomainState, error) {
	return b.CheckDomain(ctx, domain)
}

func (b *Backend) GetDomain(ctx context.Context, domain backend.DomainRef) (*backend.DomainState, error) {
	return b.CheckDomain(ctx, domain)
}

func (b *Backend) CheckDomain(ctx context.Context, domain backend.DomainRef) (*backend.DomainState, error) {
	row, err := b.repo.GetEmailDomainByID(ctx, domain.ID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, backend.DomainNotFoundError
	}
	if err != nil {
		return nil, unavailable(err)
	}
	identity, err := b.ensureIdentity(ctx, row.Domain)
	if err != nil {
		return nil, unavailable(err)
	}

	records := b.checkRecords(ctx, row, identity)
	status, err := b.judge(ctx, row, records[0].Status, identity.VerifiedForSendingStatus)
	if err != nil {
		return nil, unavailable(err)
	}
	state := &backend.DomainState{Status: status, Records: records}
	if status == backend.StatusVerified {
		state.VerifiedAt = row.VerifiedAt
		if state.VerifiedAt == nil {
			state.VerifiedAt = aws.Time(b.now())
		}
	}
	return state, nil
}

func (b *Backend) ensureIdentity(ctx context.Context, domain string) (*sesv2.GetEmailIdentityOutput, error) {
	get := func() (*sesv2.GetEmailIdentityOutput, error) {
		return b.ses.GetEmailIdentity(ctx, &sesv2.GetEmailIdentityInput{EmailIdentity: aws.String(domain)})
	}
	identity, err := get()
	if isNotFound(err) {
		if _, err := b.ses.CreateEmailIdentity(ctx, &sesv2.CreateEmailIdentityInput{
			EmailIdentity: aws.String(domain),
			Tags:          []types.Tag{{Key: aws.String(senderDomainTag), Value: aws.String(b.prefix)}},
		}); err != nil && !isAlreadyExists(err) {
			return nil, err
		}
		identity, err = get()
	}
	if err != nil {
		return nil, err
	}

	if b.manages(identity) && (identity.MailFromAttributes == nil ||
		aws.ToString(identity.MailFromAttributes.MailFromDomain) != mailFromDomain(domain)) {
		if _, err := b.ses.PutEmailIdentityMailFromAttributes(ctx, &sesv2.PutEmailIdentityMailFromAttributesInput{
			EmailIdentity:       aws.String(domain),
			MailFromDomain:      aws.String(mailFromDomain(domain)),
			BehaviorOnMxFailure: types.BehaviorOnMxFailureUseDefaultValue,
		}); err != nil {
			return nil, err
		}
	}
	return identity, nil
}

func (b *Backend) manages(identity *sesv2.GetEmailIdentityOutput) bool {
	for _, tag := range identity.Tags {
		if aws.ToString(tag.Key) == senderDomainTag && aws.ToString(tag.Value) == b.prefix {
			return true
		}
	}
	return false
}

func (b *Backend) judge(ctx context.Context, row repository.EmailDomain, ownership string, sesVerified bool) (string, error) {
	owned := row.OwnedAt != nil
	switch {
	case ownership == recordFound && !owned:
		taken, err := b.takeOwnership(ctx, row)
		if err != nil {
			return "", err
		}
		if !taken {
			return backend.StatusTaken, nil
		}
		owned = true
	case ownership == recordFound && row.MissingSince != nil:
		if err := b.repo.SetEmailDomainMissing(ctx, repository.SetEmailDomainMissingParams{ID: row.ID}); err != nil {
			return "", err
		}
	case ownership == recordMissing && owned:
		now := b.now()
		since := row.MissingSince
		if since == nil {
			since = &now
		}
		release := now.Sub(*since) >= ownershipGrace
		params := repository.SetEmailDomainMissingParams{ID: row.ID, MissingSince: since, Release: release}
		if release {
			params.MissingSince = nil
		}
		if err := b.repo.SetEmailDomainMissing(ctx, params); err != nil {
			return "", err
		}
		if release {
			return backend.StatusFailed, nil
		}
	}
	if owned && sesVerified {
		return backend.StatusVerified, nil
	}
	return backend.StatusPending, nil
}

func (b *Backend) takeOwnership(ctx context.Context, row repository.EmailDomain) (bool, error) {
	rows, err := b.repo.TakeEmailDomainOwnership(ctx, row.ID)
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == uniqueViolation {
		return false, nil
	}
	return rows == 1, err
}

func (b *Backend) DeleteDomain(ctx context.Context, domain backend.DomainRef) error {
	others, err := b.repo.CountOtherEmailDomainClaims(ctx, repository.CountOtherEmailDomainClaimsParams{
		Domain: domain.Name, ID: domain.ID,
	})
	if err != nil {
		return unavailable(err)
	}
	if others > 0 {
		return nil
	}
	identity, err := b.ses.GetEmailIdentity(ctx, &sesv2.GetEmailIdentityInput{EmailIdentity: aws.String(domain.Name)})
	if isNotFound(err) {
		return nil
	}
	if err != nil {
		return unavailable(err)
	}
	if !b.manages(identity) {
		return nil
	}
	if _, err := b.ses.DeleteEmailIdentity(ctx, &sesv2.DeleteEmailIdentityInput{
		EmailIdentity: aws.String(domain.Name),
	}); err != nil && !isNotFound(err) {
		return unavailable(err)
	}
	return nil
}
