DROP POLICY IF EXISTS storage_objects_read ON storage.objects;
CREATE POLICY storage_objects_read ON storage.objects
    FOR SELECT TO anon_user
    USING (
        tenant_id::text = auth.active_tenant_id()
        AND auth.has_any_relation('StorageObject', id::text, ARRAY['owner', 'can_read'])
    );

DROP POLICY IF EXISTS storage_objects_delete ON storage.objects;
CREATE POLICY storage_objects_delete ON storage.objects
    FOR DELETE TO anon_user
    USING (
        tenant_id::text = auth.active_tenant_id()
        AND auth.has_any_relation('StorageObject', id::text, ARRAY['owner', 'can_delete'])
    );

DROP FUNCTION IF EXISTS auth.tenant_can(text, text);
DROP FUNCTION IF EXISTS auth.can(text, text, text);
DROP FUNCTION IF EXISTS auth.allowed_uuids(text, text);
DROP FUNCTION IF EXISTS auth.allowed_ids(text, text);
DROP FUNCTION IF EXISTS auth.allowed_objects(text, text);
DROP FUNCTION IF EXISTS permissions.set_policy_rules(jsonb, jsonb);
DROP TABLE IF EXISTS permissions.policy_steps;
DROP TABLE IF EXISTS permissions.policy_rules;
