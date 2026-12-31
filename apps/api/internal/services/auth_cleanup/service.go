package auth_cleanup

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgconn"

	"api/internal/logger"
)

const (
	checkEvery = time.Minute
	runEvery   = 24 * time.Hour
	retryAfter = time.Hour
	batchSize  = 1000
)

var CleanError = errors.New("failed to delete old auth records")

type record struct {
	table string
	age   string
}

var records = []record{
	{table: "auth.sessions", age: "expires_at"},
	{table: "auth.continuity_containers", age: "expires_at"},
	{table: "auth.selfservice_login_flows", age: "expires_at"},
	{table: "auth.selfservice_registration_flows", age: "expires_at"},
	{table: "auth.selfservice_recovery_flows", age: "expires_at"},
	{table: "auth.selfservice_verification_flows", age: "expires_at"},
	{table: "auth.selfservice_settings_flows", age: "expires_at"},
	{table: "auth.session_token_exchanges", age: "created_at"},
}

type Database interface {
	Exec(ctx context.Context, sql string, args ...any) (pgconn.CommandTag, error)
}

type Service struct {
	db   Database
	keep time.Duration
	now  func() time.Time
	next time.Time
}

type Deps struct {
	Database Database
	Keep     time.Duration
	Now      func() time.Time
}

func New(deps Deps) *Service {
	now := deps.Now
	if now == nil {
		now = time.Now
	}
	return &Service{db: deps.Database, keep: deps.Keep, now: now}
}

func (s *Service) Run(ctx context.Context) {
	if s.keep <= 0 {
		return
	}
	ticker := time.NewTicker(checkEvery)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			s.cleanWhenDue(ctx)
		}
	}
}

func (s *Service) cleanWhenDue(ctx context.Context) {
	now := s.now().Round(0)
	if now.Before(s.next) {
		return
	}
	deleted, err := s.Clean(ctx)
	if err != nil {
		s.next = now.Add(retryAfter)
		logger.Logger.Warn("Could not delete old auth records", "deleted", deleted, "error", err)
		return
	}
	s.next = now.Add(runEvery)
	logger.Logger.Info("Deleted old auth records", "deleted", deleted)
}

func (s *Service) Clean(ctx context.Context) (int64, error) {
	before := s.now().Add(-s.keep).UTC()
	var total int64
	for _, record := range records {
		statement := fmt.Sprintf(
			"DELETE FROM %[1]s WHERE id IN (SELECT id FROM %[1]s WHERE %[2]s <= $1 LIMIT %[3]d FOR UPDATE SKIP LOCKED)",
			record.table, record.age, batchSize)
		for {
			result, err := s.db.Exec(ctx, statement, before)
			if err != nil {
				return total, fmt.Errorf("%w: %s: %w", CleanError, record.table, err)
			}
			total += result.RowsAffected()
			if result.RowsAffected() < batchSize {
				break
			}
		}
	}
	return total, nil
}
