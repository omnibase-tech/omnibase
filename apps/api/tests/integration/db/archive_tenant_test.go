package db_test

import (
	"context"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"

	"api/internal/database/repository"
	"api/internal/services/stripe_proxy"
)

func TestArchiveTenant(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	ctx := context.Background()
	admin := connect(t, sharedPostgres(t)+"/db?sslmode=disable")
	conn := scopedDB(t, admin, "000033")
	repo := repository.New(conn)
	gormDB, err := gorm.Open(postgres.Open(conn.Config().ConnString()), &gorm.Config{})
	require.NoError(t, err)
	t.Cleanup(func() {
		if db, err := gormDB.DB(); err == nil {
			_ = db.Close()
		}
	})
	store := stripe_proxy.NewTenantStore(gormDB)

	id := uuid.New()
	customer := "cus_" + id.String()
	_, err = repo.CreateTenant(ctx, repository.CreateTenantParams{ID: id.String(), Name: "Acme", StripeCustomerID: &customer, Type: "team"})
	require.NoError(t, err)
	_, err = repo.CreateTenantUser(ctx, repository.CreateTenantUserParams{ID: uuid.NewString(), TenantID: id.String(), UserID: uuid.NewString(), Role: "owner"})
	require.NoError(t, err)
	execSQL(t, conn, `CREATE TABLE public.app_rows (tenant_id text NOT NULL REFERENCES auth.tenants(id) ON DELETE CASCADE)`)
	_, err = conn.Exec(ctx, `INSERT INTO public.app_rows VALUES ($1)`, id.String())
	require.NoError(t, err)

	require.NoError(t, repo.ArchiveTenant(ctx, id.String()))

	_, err = repo.GetTenantByID(ctx, id.String())
	require.ErrorIs(t, err, pgx.ErrNoRows)
	_, err = repo.GetTenantByStripeCustomerID(ctx, &customer)
	require.ErrorIs(t, err, pgx.ErrNoRows)
	for _, table := range []string{"auth.tenant_users", "public.app_rows"} {
		var rows int
		require.NoError(t, conn.QueryRow(ctx, "SELECT count(*) FROM "+table+" WHERE tenant_id = $1", id.String()).Scan(&rows))
		assert.Zero(t, rows, table)
	}

	tenant, err := store.Get(ctx, id)
	require.NoError(t, err)
	assert.Equal(t, stripe_proxy.Tenant{Name: "Acme", CustomerID: customer}, tenant)
	_, err = store.Get(ctx, uuid.New())
	require.ErrorIs(t, err, stripe_proxy.ErrTenantNotFound)

	assert.False(t, hasTablePrivilege(t, conn, "anon_user", "auth.archived_tenants", "SELECT"))
}
