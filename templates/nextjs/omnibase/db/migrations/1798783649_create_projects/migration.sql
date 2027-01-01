-- CreateTable
CREATE TABLE "projects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "projects_tenant_id_created_at_idx" ON "projects"("tenant_id", "created_at");

-- RLS policies
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "projects_insert_auth" ON projects;
CREATE POLICY "projects_insert_auth" ON projects
  FOR INSERT
  WITH CHECK ((auth.user_id() IS NOT NULL AND (projects.tenant_id::text = auth.active_tenant_id()
    AND (SELECT auth.can('Tenant', auth.active_tenant_id(), 'create_project')))));

DROP POLICY IF EXISTS "projects_select_auth" ON projects;
CREATE POLICY "projects_select_auth" ON projects
  FOR SELECT
  USING ((auth.user_id() IS NOT NULL AND (projects.tenant_id::text = auth.active_tenant_id()
    AND ((SELECT auth.tenant_can('Project', 'view'))
    OR projects.id IN (SELECT auth.allowed_uuids('Project', 'view'))))));

DROP POLICY IF EXISTS "projects_update_auth" ON projects;
CREATE POLICY "projects_update_auth" ON projects
  FOR UPDATE
  USING ((auth.user_id() IS NOT NULL AND (projects.tenant_id::text = auth.active_tenant_id()
    AND ((SELECT auth.tenant_can('Project', 'update'))
    OR projects.id IN (SELECT auth.allowed_uuids('Project', 'update'))))))
  WITH CHECK ((auth.user_id() IS NOT NULL AND (projects.tenant_id::text = auth.active_tenant_id()
    AND ((SELECT auth.tenant_can('Project', 'update'))
    OR projects.id IN (SELECT auth.allowed_uuids('Project', 'update'))))));

DROP POLICY IF EXISTS "projects_delete_auth" ON projects;
CREATE POLICY "projects_delete_auth" ON projects
  FOR DELETE
  USING ((auth.user_id() IS NOT NULL AND (projects.tenant_id::text = auth.active_tenant_id()
    AND ((SELECT auth.tenant_can('Project', 'delete'))
    OR projects.id IN (SELECT auth.allowed_uuids('Project', 'delete'))))));

GRANT SELECT, INSERT, UPDATE, DELETE ON projects TO anon_user;
