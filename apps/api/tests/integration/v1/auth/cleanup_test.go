package auth_test

import (
	"encoding/json"
	"net/http"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/stretchr/testify/require"

	"api/internal/services/auth_cleanup"
	"api/tests/testenv"
)

func TestAuthCleanupDeletesOnlyOldLogins(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	env := testenv.Start(t)
	testenv.StartAPI(t, env)
	pool, err := pgxpool.New(t.Context(), env.PostgresDSN)
	require.NoError(t, err)
	t.Cleanup(pool.Close)

	openLogin := func() string {
		resp := testenv.APIRequest(t, http.MethodGet, "/self-service/login/api", nil, nil)
		defer resp.Body.Close()
		require.Equal(t, http.StatusOK, resp.StatusCode)
		var flow struct {
			ID string `json:"id"`
		}
		require.NoError(t, json.NewDecoder(resp.Body).Decode(&flow))
		return flow.ID
	}
	old, recent := openLogin(), openLogin()
	_, err = pool.Exec(t.Context(),
		"UPDATE auth.selfservice_login_flows SET expires_at = now() - interval '2 days' WHERE id = $1", old)
	require.NoError(t, err)

	deleted, err := auth_cleanup.New(auth_cleanup.Deps{Database: pool, Keep: 24 * time.Hour}).Clean(t.Context())
	require.NoError(t, err)
	require.GreaterOrEqual(t, deleted, int64(1))

	var left []string
	rows, err := pool.Query(t.Context(),
		"SELECT id::text FROM auth.selfservice_login_flows WHERE id::text = ANY($1)", []string{old, recent})
	require.NoError(t, err)
	defer rows.Close()
	for rows.Next() {
		var id string
		require.NoError(t, rows.Scan(&id))
		left = append(left, id)
	}
	require.NoError(t, rows.Err())
	require.Equal(t, []string{recent}, left)
}
