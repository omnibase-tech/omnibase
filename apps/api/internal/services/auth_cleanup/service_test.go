package auth_cleanup

import (
	"context"
	"fmt"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgconn"
	"github.com/stretchr/testify/require"
)

type fakeDatabase struct {
	rows    map[string]int
	before  []time.Time
	fail    string
	queries int
}

func (f *fakeDatabase) Exec(_ context.Context, sql string, args ...any) (pgconn.CommandTag, error) {
	f.queries++
	f.before = append(f.before, args[0].(time.Time))
	table := strings.Fields(sql)[2]
	if table == f.fail {
		return pgconn.CommandTag{}, fmt.Errorf("no such table")
	}
	deleted := min(f.rows[table], batchSize)
	f.rows[table] -= deleted
	return pgconn.NewCommandTag(fmt.Sprintf("DELETE %d", deleted)), nil
}

func TestCleanDeletesInBatchesUntilNothingIsLeft(t *testing.T) {
	now := time.Date(2026, 12, 31, 12, 0, 0, 0, time.UTC)
	db := &fakeDatabase{rows: map[string]int{"auth.selfservice_login_flows": 2500, "auth.sessions": 3}}
	deleted, err := New(Deps{Database: db, Keep: 24 * time.Hour, Now: func() time.Time { return now }}).Clean(t.Context())

	require.NoError(t, err)
	require.EqualValues(t, 2503, deleted)
	require.Equal(t, len(records)+2, db.queries)
	require.Equal(t, now.Add(-24*time.Hour), db.before[0])
}

func TestCleanWhenDueRunsOnceADay(t *testing.T) {
	now := time.Date(2026, 12, 31, 12, 0, 0, 0, time.UTC)
	db := &fakeDatabase{rows: map[string]int{}}
	s := New(Deps{Database: db, Keep: 24 * time.Hour, Now: func() time.Time { return now }})

	s.cleanWhenDue(t.Context())
	require.Equal(t, len(records), db.queries)

	now = now.Add(23 * time.Hour)
	s.cleanWhenDue(t.Context())
	require.Equal(t, len(records), db.queries)

	now = now.Add(time.Hour)
	s.cleanWhenDue(t.Context())
	require.Equal(t, 2*len(records), db.queries)
}

func TestCleanWhenDueRetriesAFailureAfterAnHour(t *testing.T) {
	now := time.Date(2026, 12, 31, 12, 0, 0, 0, time.UTC)
	db := &fakeDatabase{rows: map[string]int{}, fail: "auth.sessions"}
	s := New(Deps{Database: db, Keep: 24 * time.Hour, Now: func() time.Time { return now }})

	s.cleanWhenDue(t.Context())
	now = now.Add(30 * time.Minute)
	s.cleanWhenDue(t.Context())
	require.Equal(t, 1, db.queries)

	db.fail = ""
	now = now.Add(30 * time.Minute)
	s.cleanWhenDue(t.Context())
	require.Equal(t, 1+len(records), db.queries)
}

func TestRunDoesNothingWhenTurnedOff(t *testing.T) {
	db := &fakeDatabase{}
	New(Deps{Database: db}).Run(t.Context())
	require.Zero(t, db.queries)
}
