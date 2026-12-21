package db

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
)

func (h *Handler) reloadPostgREST(ctx context.Context) error {
	connectCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	conn, err := pgx.Connect(connectCtx, h.directDSN)
	if err != nil {
		return fmt.Errorf("connect database for PostgREST reload: %w", err)
	}
	defer conn.Close(context.Background())

	if _, err := conn.Exec(connectCtx, "NOTIFY pgrst, 'reload schema'"); err != nil {
		return fmt.Errorf("notify PostgREST schema reload: %w", err)
	}
	return nil
}
