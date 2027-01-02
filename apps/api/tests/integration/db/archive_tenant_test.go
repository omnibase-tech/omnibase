package db_test

import (
	"context"
	"testing"
	"time"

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
	token := uuid.NewString()
	_, err = repo.CreateTenantInvite(ctx, repository.CreateTenantInviteParams{
		ID: uuid.NewString(), TenantID: id.String(), Email: "new@example.com", Role: "member", Token: token,
		InviterID: uuid.NewString(), ExpiresAt: time.Now().Add(time.Hour),
	})
	require.NoError(t, err)
	execSQL(t, conn, `CREATE TABLE public.app_rows (tenant_id text NOT NULL REFERENCES auth.tenants(id) ON DELETE CASCADE)`)
	_, err = conn.Exec(ctx, `INSERT INTO public.app_rows VALUES ($1)`, id.String())
	require.NoError(t, err)

	require.NoError(t, repo.ArchiveTenant(ctx, id.String()))

	_, err = repo.GetTenantByID(ctx, id.String())
	require.ErrorIs(t, err, pgx.ErrNoRows)
	_, err = repo.GetTenantByStripeCustomerID(ctx, &customer)
	require.ErrorIs(t, err, pgx.ErrNoRows)
	_, err = repo.GetActiveInviteByToken(ctx, token)
	require.ErrorIs(t, err, pgx.ErrNoRows)
	members, err := repo.ListTenantUsersByTenant(ctx, id.String())
	require.NoError(t, err)
	assert.Empty(t, members)

	var kept int
	require.NoError(t, conn.QueryRow(ctx, `SELECT count(*) FROM public.app_rows WHERE tenant_id = $1`, id.String()).Scan(&kept))
	assert.Equal(t, 1, kept)

	tenant, err := store.Get(ctx, id)
	require.NoError(t, err)
	assert.Equal(t, stripe_proxy.Tenant{Name: "Acme", CustomerID: customer}, tenant)
	_, err = store.Get(ctx, uuid.New())
	require.ErrorIs(t, err, stripe_proxy.ErrTenantNotFound)
}
