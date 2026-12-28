package db_test

import (
	"io/fs"
	"testing"

	"api/internal/migrations"

	"github.com/jackc/pgx/v5"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const privateTablesVersion = "000030_private_public_tables"

func TestPrivatePublicTables(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	admin := connect(t, sharedPostgres(t)+"/db?sslmode=disable")
	execSQL(t, admin, "CREATE DATABASE private_public_tables")
	conn := connect(t, sharedURL+"/private_public_tables?sslmode=disable")
	applyMigrationsThrough(t, conn, "000029")
	execSQL(t, conn, `
		CREATE TABLE public.open_notes (id int, body text);
		GRANT INSERT ON public.open_notes TO anon_user;
		CREATE VIEW public.open_notes_view AS SELECT * FROM public.open_notes;
		CREATE TABLE public."Mixed Case" (id int);
		CREATE TABLE public.guarded (id int);
		ALTER TABLE public.guarded ENABLE ROW LEVEL SECURITY;
		CREATE POLICY guarded_read ON public.guarded FOR SELECT USING (id = 1);
		INSERT INTO public.guarded VALUES (1), (2);
	`)

	roles := []string{"anon_user", "authenticated"}
	locked := []string{"public.open_notes", "public.open_notes_view", `public."Mixed Case"`}

	for _, role := range roles {
		for _, table := range locked {
			require.True(t, hasTablePrivilege(t, conn, role, table, "SELECT"), "%s %s", role, table)
		}
	}

	runMigration(t, conn, privateTablesVersion+".up.sql")

	t.Run("existing_tables_without_rls_are_locked", func(t *testing.T) {
		for _, role := range roles {
			for _, table := range locked {
				assert.False(t, hasTablePrivilege(t, conn, role, table, "SELECT"), "%s %s", role, table)
			}
			assert.False(t, hasTablePrivilege(t, conn, role, "public.open_notes", "INSERT"), role)
		}
		assert.Equal(t, "42501", pgErrCode(anonQueryErr(t, conn, `SELECT count(*) FROM public.open_notes`)))
	})

	t.Run("existing_tables_with_rls_keep_access", func(t *testing.T) {
		assert.Equal(t, 1, scopeCount(t, conn, `SELECT count(*) FROM public.guarded`))
		assert.True(t, hasTablePrivilege(t, conn, "authenticated", "public.guarded", "SELECT"))
	})

	t.Run("new_tables_are_private_until_granted", func(t *testing.T) {
		execSQL(t, conn, `CREATE TABLE public.plans (id int); INSERT INTO public.plans VALUES (1)`)
		for _, role := range roles {
			assert.False(t, hasTablePrivilege(t, conn, role, "public.plans", "SELECT"), role)
		}
		assert.True(t, hasTablePrivilege(t, conn, "super_user", "public.plans", "SELECT"))

		execSQL(t, conn, `GRANT SELECT ON public.plans TO anon_user`)
		assert.Equal(t, 1, scopeCount(t, conn, `SELECT count(*) FROM public.plans`))
		assert.True(t, hasTablePrivilege(t, conn, "authenticated", "public.plans", "SELECT"))
		assert.False(t, hasTablePrivilege(t, conn, "anon_user", "public.plans", "INSERT"))
	})

	t.Run("grant_to_authenticated_stays_closed_to_anon", func(t *testing.T) {
		execSQL(t, conn, `CREATE TABLE public.members (id int); GRANT SELECT ON public.members TO authenticated`)
		assert.True(t, hasTablePrivilege(t, conn, "authenticated", "public.members", "SELECT"))
		assert.False(t, hasTablePrivilege(t, conn, "anon_user", "public.members", "SELECT"))
	})

	t.Run("platform_schemas_keep_their_grants", func(t *testing.T) {
		assert.True(t, hasTablePrivilege(t, conn, "anon_user", "storage.objects", "SELECT"))
		assert.True(t, hasTablePrivilege(t, conn, "anon_user", "auth.tenants", "SELECT"))
	})

	t.Run("down_restores_default_read_access", func(t *testing.T) {
		runMigration(t, conn, privateTablesVersion+".down.sql")
		assert.True(t, hasTablePrivilege(t, conn, "anon_user", "public.open_notes", "SELECT"))
		assert.True(t, defaultSelectForAnon(t, conn, "public"))
	})
}

func runMigration(t *testing.T, conn *pgx.Conn, name string) {
	t.Helper()
	fsys, err := migrations.Platform()
	require.NoError(t, err)
	body, err := fs.ReadFile(fsys, name)
	require.NoError(t, err)
	execSQL(t, conn, string(body))
}
