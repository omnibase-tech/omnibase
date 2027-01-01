package email_senders

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"

	"api/internal/database/repository"
	"api/internal/logger"
	"api/internal/services/email_senders/backend"
)

const (
	maxDomainLength  = 200
	pendingFreshness = 15 * time.Second
	settledFreshness = 10 * time.Minute

	refreshConcurrency = 5
)

var domainPattern = regexp.MustCompile(`^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])$`)

type EmailDomain struct {
	ID         uuid.UUID                `json:"id"`
	Domain     string                   `json:"domain" example:"mail.example.com"`
	Status     string                   `json:"status" enum:"pending,verified,taken,failed,expired"`
	Records    []backend.EmailDNSRecord `json:"records"`
	VerifiedAt *time.Time               `json:"verified_at"`
	CheckedAt  *time.Time               `json:"checked_at"`
	CreatedAt  time.Time                `json:"created_at"`
}

func (s *Service) ListDomains(ctx context.Context, scope Scope) ([]EmailDomain, error) {
	rows, err := s.repo.ListEmailDomains(ctx, scope.TenantID)
	if err != nil {
		return nil, storeError(err)
	}
	s.freshenAll(ctx, rows)
	domains := make([]EmailDomain, 0, len(rows))
	for _, row := range rows {
		domain, err := toDomain(row)
		if err != nil {
			return nil, err
		}
		domains = append(domains, *domain)
	}
	return domains, nil
}

func (s *Service) CreateDomain(ctx context.Context, scope Scope, name string) (*EmailDomain, error) {
	if s.backend == nil {
		return nil, NotSupportedError
	}
	name = strings.TrimSuffix(strings.ToLower(strings.TrimSpace(name)), ".")
	if len(name) > maxDomainLength || !domainPattern.MatchString(name) {
		return nil, backend.InvalidDomainError
	}
	count, err := s.repo.CountEmailDomains(ctx, scope.TenantID)
	if err != nil {
		return nil, storeError(err)
	}
	if s.overLimit(scope, count) {
		return nil, TenantLimitError
	}

	row, err := s.repo.CreateEmailDomain(ctx, repository.CreateEmailDomainParams{
		TenantID: scope.TenantID, Domain: name, Token: strings.ToLower(rand.Text()),
	})
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == uniqueViolation {
			return nil, DomainTakenError
		}
		if errors.As(err, &pgErr) && pgErr.Code == foreignKeyViolation {
			return nil, TenantNotFoundError
		}
		return nil, storeError(err)
	}

	state, err := s.backend.ClaimDomain(ctx, *domainRef(&row))
	if err != nil {
		if deleteErr := s.removeDomain(context.WithoutCancel(ctx), row); deleteErr != nil {
			logger.Logger.Error("Failed to remove rejected email domain", "domain_id", row.ID, "error", deleteErr)
		}
		return nil, err
	}
	saved, err := s.saveDomain(ctx, row, state)
	if err != nil {
		return nil, err
	}
	return toDomain(saved)
}

func (s *Service) GetDomain(ctx context.Context, scope Scope, id uuid.UUID) (*EmailDomain, error) {
	row, err := s.domain(ctx, scope, id)
	if err != nil {
		return nil, err
	}
	return toDomain(s.freshDomain(ctx, row, freshnessFor(row)))
}

func freshnessFor(row repository.EmailDomain) time.Duration {
	if row.Status == backend.StatusPending {
		return pendingFreshness
	}
	return settledFreshness
}

func (s *Service) freshenAll(ctx context.Context, rows []repository.EmailDomain) {
	slots := make(chan struct{}, refreshConcurrency)
	var wait sync.WaitGroup
	for i := range rows {
		wait.Go(func() {
			slots <- struct{}{}
			defer func() { <-slots }()
			rows[i] = s.freshDomain(ctx, rows[i], freshnessFor(rows[i]))
		})
	}
	wait.Wait()
}

func (s *Service) CheckDomain(ctx context.Context, scope Scope, id uuid.UUID) (*EmailDomain, error) {
	if s.backend == nil {
		return nil, NotSupportedError
	}
	row, err := s.domain(ctx, scope, id)
	if err != nil {
		return nil, err
	}
	state, err := s.backend.CheckDomain(ctx, *domainRef(&row))
	if err != nil {
		return nil, err
	}
	saved, err := s.saveDomain(ctx, row, state)
	if err != nil {
		return nil, err
	}
	return toDomain(saved)
}

func (s *Service) DeleteDomain(ctx context.Context, scope Scope, id uuid.UUID) error {
	row, err := s.domain(ctx, scope, id)
	if err != nil {
		return err
	}
	return s.removeDomain(ctx, row)
}

func (s *Service) removeDomain(ctx context.Context, row repository.EmailDomain) error {
	if s.backend == nil {
		if err := s.repo.DeleteEmailDomain(ctx, row.ID); err != nil {
			return storeError(err)
		}
		return nil
	}
	senders, err := s.repo.ListEmailSendersByDomain(ctx, &row.ID)
	if err != nil {
		return storeError(err)
	}
	for _, sender := range senders {
		if err := s.ensure(ctx, &sender, nil); err != nil {
			return err
		}
		if _, err := s.repo.UpdateEmailSender(ctx, repository.UpdateEmailSenderParams{
			ID: sender.ID, FromName: sender.FromName, IsDefault: sender.IsDefault,
		}); err != nil {
			return storeError(err)
		}
	}
	if err := s.backend.DeleteDomain(ctx, *domainRef(&row)); err != nil && !errors.Is(err, backend.DomainNotFoundError) {
		return err
	}
	if err := s.repo.DeleteEmailDomain(ctx, row.ID); err != nil {
		return storeError(err)
	}
	return nil
}

func (s *Service) domain(ctx context.Context, scope Scope, id uuid.UUID) (repository.EmailDomain, error) {
	row, err := s.repo.GetEmailDomain(ctx, repository.GetEmailDomainParams{ID: id, TenantID: scope.TenantID})
	if errors.Is(err, pgx.ErrNoRows) {
		return row, backend.DomainNotFoundError
	}
	if err != nil {
		return row, storeError(err)
	}
	return row, nil
}

func (s *Service) freshDomain(ctx context.Context, row repository.EmailDomain, freshness time.Duration) repository.EmailDomain {
	if s.backend == nil || (row.CheckedAt != nil && s.now().Sub(*row.CheckedAt) < freshness) {
		return row
	}
	return s.refreshDomain(ctx, row)
}

func (s *Service) refreshDomain(ctx context.Context, row repository.EmailDomain) repository.EmailDomain {
	state, err := s.backend.GetDomain(ctx, *domainRef(&row))
	if err != nil {
		logger.Logger.Warn("Failed to refresh email domain", "domain_id", row.ID, "error", err)
		return row
	}
	saved, err := s.saveDomain(ctx, row, state)
	if err != nil {
		logger.Logger.Warn("Failed to save email domain", "domain_id", row.ID, "error", err)
		return row
	}
	return saved
}

func (s *Service) saveDomain(ctx context.Context, row repository.EmailDomain, state *backend.DomainState) (repository.EmailDomain, error) {
	records, err := json.Marshal(state.Records)
	if err != nil {
		return row, storeError(err)
	}
	if (row.Status == backend.StatusVerified) != (state.Status == backend.StatusVerified) {
		changed := row
		changed.Status = state.Status
		senders, err := s.repo.ListEmailSendersByDomain(ctx, &row.ID)
		if err != nil {
			return row, storeError(err)
		}
		for _, sender := range senders {
			if err := s.ensure(ctx, &sender, &changed); err != nil {
				return row, err
			}
		}
	}
	saved, err := s.repo.SaveEmailDomainStatus(ctx, repository.SaveEmailDomainStatusParams{
		ID: row.ID, Status: state.Status, Records: records, VerifiedAt: state.VerifiedAt,
	})
	if err != nil {
		return row, storeError(err)
	}
	return saved, nil
}

func toDomain(row repository.EmailDomain) (*EmailDomain, error) {
	records := []backend.EmailDNSRecord{}
	if len(row.Records) > 0 {
		if err := json.Unmarshal(row.Records, &records); err != nil {
			return nil, storeError(err)
		}
	}
	return &EmailDomain{
		ID:         row.ID,
		Domain:     row.Domain,
		Status:     row.Status,
		Records:    records,
		VerifiedAt: row.VerifiedAt,
		CheckedAt:  row.CheckedAt,
		CreatedAt:  row.CreatedAt,
	}, nil
}
