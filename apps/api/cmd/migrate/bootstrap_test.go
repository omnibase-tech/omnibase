package main

import (
	"strings"
	"testing"

	"github.com/stretchr/testify/require"
)

func TestBootstrapStatementsDefaultRoles(t *testing.T) {
	sql := strings.Join(bootstrapStatements(bootstrapConfig{
		AuthUser:     "auth",
		AuthPassword: "auth",
		PermUser:     "perm",
		PermPassword: "perm",
	}), "\n")

	require.Contains(t, sql, `CREATE ROLE "auth" WITH LOGIN`)
	require.Contains(t, sql, `CREATE ROLE "perm" WITH LOGIN`)
	require.Contains(t, sql, `ALTER ROLE "perm" SET search_path = "permissions", public`)
	require.Contains(t, sql, `GRANT ALL PRIVILEGES ON SCHEMA "permissions" TO "perm"`)
	require.Contains(t, sql, `GRANT USAGE ON SCHEMA "permissions" TO "auth"`)
	require.NotContains(t, sql, "authenticator")
}

func TestBootstrapStatementsAuthenticator(t *testing.T) {
	sql := strings.Join(bootstrapStatements(bootstrapConfig{
		AuthUser:              "auth",
		AuthPassword:          "auth",
		PermUser:              "perm",
		PermPassword:          "perm",
		AuthenticatorUser:     "authenticator",
		AuthenticatorPassword: "secret",
	}), "\n")

	require.Contains(t, sql, `CREATE ROLE "authenticator" WITH LOGIN NOINHERIT NOBYPASSRLS`)
	require.Contains(t, sql, `GRANT anon_user TO "authenticator"`)
	require.Contains(t, sql, `GRANT authenticated TO "authenticator"`)
	require.Contains(t, sql, `GRANT super_user TO "authenticator"`)
}

func TestBootstrapStatementsAppRole(t *testing.T) {
	sql := strings.Join(bootstrapStatements(bootstrapConfig{
		AuthUser:     "auth",
		AuthPassword: "auth",
		PermUser:     "perm",
		PermPassword: "perm",
		AppRole:      "app",
	}), "\n")

	require.Contains(t, sql, `ALTER ROLE "app" SUPERUSER CREATEDB CREATEROLE BYPASSRLS`)
}

func TestBootstrapQuotesLiteralsAndIdentifiers(t *testing.T) {
	require.Equal(t, "'pa''ss'", quoteLiteral("pa'ss"))
	require.Equal(t, `"weird name"`, quoteIdent("weird name"))

	sql := ensureLoginRole("weird name", "pa'ss", "auth", false)
	require.Contains(t, sql, `CREATE ROLE "weird name" WITH LOGIN PASSWORD 'pa''ss'`)
}

func TestBootstrapDollarTagAvoidsEmbeddedValue(t *testing.T) {
	sql := ensureLoginRole("auth", "$omnibase$", "auth", false)
	require.Contains(t, sql, "DO $omnibase1$ BEGIN")
	require.NotContains(t, sql, "DO $omnibase$ BEGIN")
}

func TestBootstrapLeavesUnchangedPasswordsAlone(t *testing.T) {
	statements := func(unchanged map[string]bool) string {
		return strings.Join(bootstrapStatements(bootstrapConfig{
			AuthUser:              "auth",
			AuthPassword:          "a",
			PermUser:              "perm",
			PermPassword:          "p",
			AuthenticatorUser:     "authenticator",
			AuthenticatorPassword: "s",
			UnchangedPasswords:    unchanged,
		}), "\n")
	}

	changed := statements(nil)
	require.Contains(t, changed, `ALTER ROLE "auth" WITH LOGIN PASSWORD 'a';`)
	require.Contains(t, changed, `ALTER ROLE "perm" WITH LOGIN PASSWORD 'p';`)
	require.Contains(t, changed, `ALTER ROLE "authenticator" WITH LOGIN NOINHERIT NOBYPASSRLS PASSWORD 's';`)

	kept := statements(map[string]bool{"auth": true, "authenticator": true})
	require.Contains(t, kept, `ALTER ROLE "auth" WITH LOGIN;`)
	require.Contains(t, kept, `ALTER ROLE "perm" WITH LOGIN PASSWORD 'p';`)
	require.Contains(t, kept, `ALTER ROLE "authenticator" WITH LOGIN NOINHERIT NOBYPASSRLS;`)
}

func TestBootstrapLetsPermissionRulesReadKetoTables(t *testing.T) {
	sql := strings.Join(bootstrapStatements(bootstrapConfig{AuthUser: "auth", PermUser: "keto-user"}), "\n")

	require.Contains(t, sql, `GRANT SELECT ON ALL TABLES IN SCHEMA permissions TO rls_definer;`)
	require.Contains(t, sql, `ALTER DEFAULT PRIVILEGES FOR ROLE "keto-user" IN SCHEMA permissions GRANT SELECT ON TABLES TO rls_definer;`)
}
