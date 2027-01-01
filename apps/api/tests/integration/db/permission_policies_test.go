package db_test

import (
	"context"
	"encoding/json"
	"testing"

	"github.com/jackc/pgx/v5"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const (
	acme   = "a0000000-0000-0000-0000-000000000001"
	globex = "a0000000-0000-0000-0000-000000000002"

	acmeApp    = "b0000000-0000-0000-0000-000000000001"
	acmeShared = "b0000000-0000-0000-0000-000000000002"

	policyRules = `[
		{"namespace":"Tenant","permit":"delete_project","kind":"relation","source":"can_delete_project"},
		{"namespace":"Project","permit":"delete","kind":"relation","source":"can_delete"},
		{"namespace":"Project","permit":"delete","kind":"traverse","source":"tenant","via_permit":"delete_project","target":"Tenant"},
		{"namespace":"Project","permit":"manage","kind":"permit","source":"delete"},
		{"namespace":"StorageObject","permit":"read","kind":"relation","source":"can_read"},
		{"namespace":"StorageObject","permit":"read","kind":"traverse","source":"tenant","via_permit":"delete_project","target":"Tenant"}
	]`
	policySteps = `[
		{"namespace":"Tenant","relation":"can_delete_project"},
		{"namespace":"Tenant","relation":"delete_project"},
		{"namespace":"Project","relation":"can_delete"},
		{"namespace":"Project","relation":"delete"},
		{"namespace":"StorageObject","relation":"can_read"},
		{"namespace":"Group","relation":"members"}
	]`
)

func TestPermissionPolicies(t *testing.T) {
	if testing.Short() {
		t.Skip("skipping integration test in -short")
	}

	admin := connect(t, sharedPostgres(t)+"/db?sslmode=disable")
	execSQL(t, admin, "CREATE DATABASE permission_policies")
	conn := connect(t, sharedURL+"/permission_policies?sslmode=disable")
	applyMigrationsThrough(t, conn, "000031")
	execSQL(t, conn, permissionPolicyFixtures)
	_, err := conn.Exec(context.Background(), `SELECT permissions.set_policy_rules($1::jsonb, $2::jsonb)`, policyRules, policySteps)
	require.NoError(t, err)

	t.Run("a_role_on_the_team_covers_every_row_in_it", func(t *testing.T) {
		assert.Equal(t, []string{acmeApp, acmeShared}, deletedProjects(t, conn, "owner", acme))
	})

	t.Run("a_direct_share_covers_only_that_row", func(t *testing.T) {
		assert.Equal(t, []string{acmeShared}, deletedProjects(t, conn, "helper", acme))
	})

	t.Run("a_share_with_a_group_reaches_its_members", func(t *testing.T) {
		assert.Equal(t, []string{acmeApp}, deletedProjects(t, conn, "grouped", acme))
	})

	t.Run("other_teams_and_strangers_get_nothing", func(t *testing.T) {
		assert.Empty(t, deletedProjects(t, conn, "owner", globex))
		assert.Empty(t, deletedProjects(t, conn, "helper", globex))
		assert.Empty(t, deletedProjects(t, conn, "stranger", acme))
	})

	t.Run("permits_can_use_other_permits", func(t *testing.T) {
		asUser(t, conn, "owner", acme, func(tx pgx.Tx) {
			assert.True(t, queryBool(t, tx, `SELECT auth.tenant_can('Project', 'manage')`))
		})
	})

	t.Run("storage_follows_the_deployed_rules", func(t *testing.T) {
		for user, want := range map[string]int{"owner": 1, "helper": 1, "stranger": 0} {
			asUser(t, conn, user, acme, func(tx pgx.Tx) {
				var n int
				require.NoError(t, tx.QueryRow(context.Background(), `SELECT count(*) FROM storage.objects`).Scan(&n))
				assert.Equal(t, want, n, user)
			})
		}
	})

	t.Run("users_cannot_change_the_rules", func(t *testing.T) {
		asUser(t, conn, "owner", acme, func(tx pgx.Tx) {
			_, err := tx.Exec(context.Background(), `SELECT permissions.set_policy_rules('[]', '[]')`)
			assert.Equal(t, "42501", pgErrCode(err))
		})
	})

	t.Run("invalid_rules_leave_the_old_ones", func(t *testing.T) {
		_, err := conn.Exec(context.Background(),
			`SELECT permissions.set_policy_rules('[{"namespace":"Project","permit":"delete","kind":"traverse","source":"tenant"}]', '[]')`)
		require.Error(t, err)
		assert.Equal(t, []string{acmeApp, acmeShared}, deletedProjects(t, conn, "owner", acme))
	})
}

func asUser(t *testing.T, conn *pgx.Conn, user, tenant string, fn func(tx pgx.Tx)) {
	t.Helper()
	claims, err := json.Marshal(map[string]string{"user_id": user, "tenant_id": tenant})
	require.NoError(t, err)
	asRole(t, conn, "anon_user", string(claims), fn)
}

func queryBool(t *testing.T, tx pgx.Tx, sql string) bool {
	t.Helper()
	var ok bool
	require.NoError(t, tx.QueryRow(context.Background(), sql).Scan(&ok))
	return ok
}

func deletedProjects(t *testing.T, conn *pgx.Conn, user, tenant string) []string {
	t.Helper()
	var ids []string
	asUser(t, conn, user, tenant, func(tx pgx.Tx) {
		rows, err := tx.Query(context.Background(),
			`WITH gone AS (DELETE FROM public.projects RETURNING id::text) SELECT id FROM gone ORDER BY id`)
		require.NoError(t, err)
		ids, err = pgx.CollectRows(rows, pgx.RowTo[string])
		require.NoError(t, err)
	})
	return ids
}

const permissionPolicyFixtures = `
CREATE TABLE permissions.networks (
    id uuid PRIMARY KEY,
    created_at timestamp NOT NULL
);
CREATE TABLE permissions.keto_uuid_mappings (
    id uuid PRIMARY KEY,
    string_representation text NOT NULL
);
CREATE TABLE permissions.keto_relation_tuples (
    shard_id uuid NOT NULL DEFAULT gen_random_uuid(),
    nid uuid NOT NULL,
    namespace varchar(200) NOT NULL,
    object uuid NOT NULL,
    relation varchar(64) NOT NULL,
    subject_id uuid,
    subject_set_namespace varchar(200),
    subject_set_object uuid,
    subject_set_relation varchar(64),
    PRIMARY KEY (shard_id, nid)
);
GRANT SELECT ON permissions.networks, permissions.keto_uuid_mappings, permissions.keto_relation_tuples TO rls_definer;

INSERT INTO permissions.networks VALUES ('c0000000-0000-0000-0000-000000000001', now());

CREATE FUNCTION public.keto_id(value text) RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE
    mapped uuid := public.uuid_generate_v5('c0000000-0000-0000-0000-000000000001', value);
BEGIN
    INSERT INTO permissions.keto_uuid_mappings VALUES (mapped, value) ON CONFLICT DO NOTHING;
    RETURN mapped;
END;
$$;

CREATE FUNCTION public.grant_to(ns text, obj text, rel text, subject_ns text, subject text, subject_rel text) RETURNS void LANGUAGE sql AS $$
    INSERT INTO permissions.keto_relation_tuples
        (nid, namespace, object, relation, subject_set_namespace, subject_set_object, subject_set_relation)
    VALUES ('c0000000-0000-0000-0000-000000000001', ns, public.keto_id(obj), rel, subject_ns, public.keto_id(subject), subject_rel);
$$;

SELECT public.grant_to('Tenant', 'a0000000-0000-0000-0000-000000000001', 'can_delete_project', 'User', 'owner', '');
SELECT public.grant_to('Project', 'b0000000-0000-0000-0000-000000000001', 'can_delete', 'Group', 'testers', 'members');
SELECT public.grant_to('Group', 'testers', 'members', 'User', 'grouped', '');
SELECT public.grant_to('StorageObject', 'd0000000-0000-0000-0000-000000000001', 'can_read', 'User', 'helper', '');

INSERT INTO permissions.keto_relation_tuples (nid, namespace, object, relation, subject_id)
VALUES ('c0000000-0000-0000-0000-000000000001', 'Project', public.keto_id('b0000000-0000-0000-0000-000000000002'), 'can_delete', public.keto_id('helper'));

CREATE TABLE public.projects (
    id uuid PRIMARY KEY,
    tenant_id uuid NOT NULL
);
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
GRANT SELECT, DELETE ON public.projects TO anon_user;
CREATE POLICY projects_read ON public.projects FOR SELECT TO anon_user USING (true);
CREATE POLICY projects_delete ON public.projects FOR DELETE TO anon_user
    USING (
        tenant_id::text = auth.active_tenant_id()
        AND (
            (SELECT auth.tenant_can('Project', 'delete'))
            OR id IN (SELECT auth.allowed_uuids('Project', 'delete'))
        )
    );

INSERT INTO public.projects VALUES
    ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001'),
    ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001'),
    ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000002');

INSERT INTO auth.tenants (id, name, type) VALUES
    ('a0000000-0000-0000-0000-000000000001', 'acme', 'team');
INSERT INTO storage.objects (id, bucket_name, path, tenant_id, user_id) VALUES
    ('d0000000-0000-0000-0000-000000000001', 'bucket', 'file.txt',
     'a0000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222');
`
