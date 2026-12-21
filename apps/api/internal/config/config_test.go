package config

import (
	"testing"

	"github.com/stretchr/testify/require"
)

func validConfig() *Config {
	return &Config{
		Environment:        "production",
		CORSAllowedOrigins: []string{"https://example.com"},
		APIServiceKey:      "a-real-secret",
		Database: DatabaseConfig{
			DirectHost: "postgres",
			DirectPort: "5432",
		},
	}
}

func TestValidateRequiresCORSOrigins(t *testing.T) {
	cfg := &Config{APIServiceKey: "secret"}

	err := cfg.Validate()

	require.EqualError(t, err, "CORS_ALLOWED_ORIGINS environment variable must be set")
}

func TestValidateRequiresServiceKey(t *testing.T) {
	for _, key := range []string{"", "   "} {
		t.Run("key="+key, func(t *testing.T) {
			cfg := &Config{
				CORSAllowedOrigins: []string{"https://example.com"},
				APIServiceKey:      key,
			}

			err := cfg.Validate()

			require.EqualError(t, err, "API_SERVICE_KEY environment variable must be set")
		})
	}
}

func TestValidateRejectsComposeDefaultSecretOutsideLocal(t *testing.T) {
	cfg := &Config{
		Environment:        "production",
		CORSAllowedOrigins: []string{"https://example.com"},
		APIServiceKey:      defaultComposeSecret,
	}

	err := cfg.Validate()

	require.ErrorContains(t, err, "compose default")
}

func TestValidateAllowsComposeDefaultSecretLocally(t *testing.T) {
	for _, environment := range []string{"local", "development", "dev", "test"} {
		t.Run(environment, func(t *testing.T) {
			cfg := validConfig()
			cfg.Environment = environment
			cfg.APIServiceKey = defaultComposeSecret

			require.NoError(t, cfg.Validate())
		})
	}
}

func TestValidateAllowsConfiguredOriginsAndSecret(t *testing.T) {
	cfg := validConfig()

	require.NoError(t, cfg.Validate())
}

func TestValidateAllowsWildcardCORS(t *testing.T) {
	cfg := validConfig()
	cfg.CORSAllowedOrigins = []string{"*"}

	require.NoError(t, cfg.Validate())
}

func TestDirectDSNUsesDirectSSLMode(t *testing.T) {
	cfg := DatabaseConfig{
		User:          "postgres",
		Password:      "secret",
		DirectHost:    "pg-rw",
		DirectPort:    "5432",
		DirectSSLMode: "require",
		SSLMode:       "disable",
		Name:          "db",
	}

	require.Contains(t, cfg.DirectDSN(), "sslmode=require")
}

func TestDirectDSNFallsBackToDatabaseSSLMode(t *testing.T) {
	cfg := DatabaseConfig{
		User:       "postgres",
		Password:   "secret",
		DirectHost: "postgres",
		DirectPort: "5432",
		SSLMode:    "disable",
		Name:       "db",
	}

	require.Contains(t, cfg.DirectDSN(), "sslmode=disable")
}

func TestValidateRequiresDirectDatabase(t *testing.T) {
	cfg := validConfig()
	cfg.Database.DirectHost = ""

	err := cfg.Validate()

	require.ErrorContains(t, err, "DB_DIRECT_HOST")
}

func TestStripeManagedFlagIsIndependentFromGlobalManaged(t *testing.T) {
	t.Run("global managed does not enable stripe proxy", func(t *testing.T) {
		t.Setenv("OMNIBASE_MANAGED", "true")
		t.Setenv("STRIPE_MANAGED", "false")
		t.Setenv("INTERNAL_SERVICE_TOKEN", "branch-secret")
		t.Setenv("MANAGED_HOSTING_API_URL", "http://managed-hosting")
		t.Setenv("MANAGED_BRANCH_ID", "branch-id")
		t.Setenv("STRIPE_SECRET_KEY", "sk_test_direct")

		cfg := New()

		require.True(t, cfg.ManagedHostingConfig.IsManaged)
		require.False(t, cfg.StripeConfig.IsManaged)
		require.Equal(t, "sk_test_direct", cfg.StripeConfig.SecretKey)
	})

	t.Run("stripe managed does not enable global managed", func(t *testing.T) {
		t.Setenv("OMNIBASE_MANAGED", "false")
		t.Setenv("STRIPE_MANAGED", "true")
		t.Setenv("INTERNAL_SERVICE_TOKEN", "branch-secret")
		t.Setenv("MANAGED_HOSTING_API_URL", "http://managed-hosting")
		t.Setenv("MANAGED_BRANCH_ID", "branch-id")

		cfg := New()

		require.False(t, cfg.ManagedHostingConfig.IsManaged)
		require.True(t, cfg.StripeConfig.IsManaged)
		require.Equal(t, "http://managed-hosting", cfg.StripeConfig.ProxyURL)
		require.Equal(t, "branch-secret", cfg.StripeConfig.ProxyToken)
		require.Equal(t, "branch-id", cfg.StripeConfig.BranchID)
	})
}

func TestInviteAllowedOrigins(t *testing.T) {
	t.Run("explicit origins take precedence", func(t *testing.T) {
		t.Setenv("INVITE_ALLOWED_ORIGINS", "https://invites.example.com, https://other.example.com")
		t.Setenv("FRONTEND_URL", "https://app.example.com")
		t.Setenv("WEBSITE_URL", "https://website.example.com")
		t.Setenv("CORS_ALLOWED_ORIGINS", "https://cors.example.com")

		require.Equal(t, []string{"https://invites.example.com", "https://other.example.com"}, inviteAllowedOrigins())
	})

	t.Run("falls back to frontend url", func(t *testing.T) {
		t.Setenv("INVITE_ALLOWED_ORIGINS", "")
		t.Setenv("FRONTEND_URL", "https://app.example.com")
		t.Setenv("WEBSITE_URL", "https://website.example.com")
		t.Setenv("CORS_ALLOWED_ORIGINS", "https://cors.example.com")

		require.Equal(t, []string{"https://app.example.com"}, inviteAllowedOrigins())
	})

	t.Run("falls back to website url", func(t *testing.T) {
		t.Setenv("INVITE_ALLOWED_ORIGINS", "")
		t.Setenv("FRONTEND_URL", "")
		t.Setenv("WEBSITE_URL", "https://website.example.com")
		t.Setenv("CORS_ALLOWED_ORIGINS", "https://cors.example.com")

		require.Equal(t, []string{"https://website.example.com"}, inviteAllowedOrigins())
	})

	t.Run("falls back to specific cors origins without wildcard", func(t *testing.T) {
		t.Setenv("INVITE_ALLOWED_ORIGINS", "")
		t.Setenv("FRONTEND_URL", "")
		t.Setenv("WEBSITE_URL", "")
		t.Setenv("CORS_ALLOWED_ORIGINS", "*, https://cors.example.com")

		require.Equal(t, []string{"https://cors.example.com"}, inviteAllowedOrigins())
	})
}
