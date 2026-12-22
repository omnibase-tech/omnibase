
DROP POLICY IF EXISTS "projects_insert_auth" ON projects;

DROP POLICY IF EXISTS "projects_select_auth" ON projects;

DROP POLICY IF EXISTS "projects_update_auth" ON projects;

DROP POLICY IF EXISTS "projects_delete_auth" ON projects;

REVOKE SELECT, INSERT, UPDATE, DELETE ON projects FROM anon_user;

ALTER TABLE projects DISABLE ROW LEVEL SECURITY;
-- DropTable
DROP TABLE "public"."projects";
