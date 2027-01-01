package main

import (
	"context"
	"fmt"
	"os"
	"strings"

	"github.com/jackc/pgx/v5"
)

type bootstrapConfig struct {
	AuthUser              string
	AuthPassword          string
	PermUser              string
	PermPassword          string
	AuthenticatorUser     string
	AuthenticatorPassword string
	AppRole               string
	UnchangedPasswords    map[string]bool
}

func bootstrapConfigFromEnv() bootstrapConfig {
	return bootstrapConfig{
		AuthUser:              envOrDefault("AUTH_DB_USER", "auth"),
		AuthPassword:          envOrDefault("AUTH_DB_PASSWORD", "auth"),
		PermUser:              envOrDefault("PERM_DB_USER", "perm"),
		PermPassword:          envOrDefault("PERM_DB_PASSWORD", "perm"),
		AuthenticatorUser:     os.Getenv("AUTHENTICATOR_DB_USER"),
		AuthenticatorPassword: os.Getenv("AUTHENTICATOR_DB_PASSWORD"),
		AppRole:               os.Getenv("APP_DB_ROLE"),
	}
}

func bootstrapDatabase(ctx context.Context, dsn string, cfg bootstrapConfig) error {
	conn, err := pgx.Connect(ctx, dsn)
	if err != nil {
		return fmt.Errorf("connect direct database: %w", err)
	}
	defer conn.Close(ctx)

	cfg.UnchangedPasswords, err = unchangedPasswords(ctx, conn, cfg)
	if err != nil {
		return fmt.Errorf("check database passwords: %w", err)
	}

	for _, statement := range bootstrapStatements(cfg) {
		if _, err := conn.Exec(ctx, statement); err != nil {
			return fmt.Errorf("bootstrap database roles: %w", err)
		}
	}
	return nil
}

func bootstrapStatements(cfg bootstrapConfig) []string {
	statements := []string{
		ensureLoginRole(cfg.AuthUser, cfg.AuthPassword, "auth", cfg.UnchangedPasswords[cfg.AuthUser]),
		schemaGrants(cfg.AuthUser, "auth"),
		authPermissionsReadGrants(cfg.AuthUser),
	}
	statements = append(statements,
		ensureLoginRole(cfg.PermUser, cfg.PermPassword, "permissions", cfg.UnchangedPasswords[cfg.PermUser]),
		schemaGrants(cfg.PermUser, "permissions"),
		rlsPermissionsReadGrants(cfg.PermUser),
	)
	if cfg.AppRole != "" {
		statements = append(statements, fmt.Sprintf(
			"ALTER ROLE %s SUPERUSER CREATEDB CREATEROLE BYPASSRLS;",
			quoteIdent(cfg.AppRole),
		))
	}
	if cfg.AuthenticatorUser != "" {
		statements = append(statements,
			ensureAuthenticatorRole(cfg.AuthenticatorUser, cfg.AuthenticatorPassword, cfg.UnchangedPasswords[cfg.AuthenticatorUser]),
			authenticatorGrants(cfg.AuthenticatorUser),
		)
	}
	return statements
}

func ensureLoginRole(user, password, schema string, passwordUnchanged bool) string {
	tag := dollarTag(user, password, schema)
	role := quoteIdent(user)
	return fmt.Sprintf(`
DO %[1]s BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = %[2]s) THEN
    CREATE ROLE %[3]s WITH LOGIN PASSWORD %[4]s;
  ELSE
    ALTER ROLE %[3]s WITH LOGIN%[6]s;
  END IF;
END %[1]s;
ALTER ROLE %[3]s SET search_path = %[5]s, public;`,
		tag, quoteLiteral(user), role, quoteLiteral(password), quoteIdent(schema), passwordChange(password, passwordUnchanged))
}

func ensureAuthenticatorRole(user, password string, passwordUnchanged bool) string {
	tag := dollarTag(user, password)
	role := quoteIdent(user)
	return fmt.Sprintf(`
DO %[1]s BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = %[2]s) THEN
    CREATE ROLE %[3]s WITH LOGIN NOINHERIT NOBYPASSRLS PASSWORD %[4]s;
  ELSE
    ALTER ROLE %[3]s WITH LOGIN NOINHERIT NOBYPASSRLS%[5]s;
  END IF;
END %[1]s;`,
		tag, quoteLiteral(user), role, quoteLiteral(password), passwordChange(password, passwordUnchanged))
}

func passwordChange(password string, unchanged bool) string {
	if unchanged {
		return ""
	}
	return " PASSWORD " + quoteLiteral(password)
}

func schemaGrants(role, schema string) string {
	ident := quoteIdent(role)
	schemaIdent := quoteIdent(schema)
	return fmt.Sprintf(`
GRANT ALL PRIVILEGES ON SCHEMA %[1]s TO %[2]s;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA %[1]s TO %[2]s;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA %[1]s TO %[2]s;
ALTER DEFAULT PRIVILEGES IN SCHEMA %[1]s GRANT ALL PRIVILEGES ON TABLES TO %[2]s;
ALTER DEFAULT PRIVILEGES IN SCHEMA %[1]s GRANT ALL PRIVILEGES ON SEQUENCES TO %[2]s;`,
		schemaIdent, ident)
}

func authPermissionsReadGrants(authUser string) string {
	ident := quoteIdent(authUser)
	schema := quoteIdent("permissions")
	return fmt.Sprintf(`
GRANT USAGE ON SCHEMA %[1]s TO %[2]s;
GRANT SELECT ON ALL TABLES IN SCHEMA %[1]s TO %[2]s;
ALTER DEFAULT PRIVILEGES IN SCHEMA %[1]s GRANT SELECT ON TABLES TO %[2]s;`,
		schema, ident)
}

func rlsPermissionsReadGrants(permUser string) string {
	return fmt.Sprintf(`
GRANT SELECT ON ALL TABLES IN SCHEMA permissions TO rls_definer;
ALTER DEFAULT PRIVILEGES FOR ROLE %s IN SCHEMA permissions GRANT SELECT ON TABLES TO rls_definer;`,
		quoteIdent(permUser))
}

func authenticatorGrants(user string) string {
	ident := quoteIdent(user)
	return fmt.Sprintf(`
GRANT anon_user TO %[1]s;
GRANT authenticated TO %[1]s;
GRANT super_user TO %[1]s;`, ident)
}

func quoteIdent(name string) string {
	return pgx.Identifier{name}.Sanitize()
}

func dollarTag(values ...string) string {
	for i := 0; ; i++ {
		tag := "$omnibase$"
		if i > 0 {
			tag = fmt.Sprintf("$omnibase%d$", i)
		}
		conflict := false
		for _, value := range values {
			if strings.Contains(value, tag) {
				conflict = true
				break
			}
		}
		if !conflict {
			return tag
		}
	}
}

func quoteLiteral(value string) string {
	return "'" + strings.ReplaceAll(value, "'", "''") + "'"
}

func envOrDefault(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}
