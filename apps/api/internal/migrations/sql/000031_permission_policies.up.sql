CREATE TABLE permissions.policy_rules (
    namespace  text NOT NULL,
    permit     text NOT NULL,
    kind       text NOT NULL CHECK (kind IN ('relation', 'permit', 'traverse')),
    source     text NOT NULL,
    via_permit text NOT NULL DEFAULT '',
    target     text NOT NULL DEFAULT '',
    PRIMARY KEY (namespace, permit, kind, source, via_permit, target),
    CHECK ((kind = 'traverse') = (via_permit <> '' AND target <> ''))
);

CREATE INDEX policy_rules_source_idx ON permissions.policy_rules (namespace, source) WHERE kind <> 'traverse';
CREATE INDEX policy_rules_target_idx ON permissions.policy_rules (target, via_permit) WHERE kind = 'traverse';

CREATE TABLE permissions.policy_steps (
    namespace text NOT NULL,
    relation  text NOT NULL,
    PRIMARY KEY (namespace, relation)
);

GRANT SELECT ON permissions.policy_rules, permissions.policy_steps TO rls_definer;

INSERT INTO permissions.policy_rules (namespace, permit, kind, source) VALUES
    ('StorageObject', 'read',        'relation', 'owner'),
    ('StorageObject', 'read',        'relation', 'can_read'),
    ('StorageObject', 'delete',      'relation', 'owner'),
    ('StorageObject', 'delete',      'relation', 'can_delete'),
    ('StorageObject', 'make_public', 'relation', 'owner'),
    ('StorageObject', 'make_public', 'relation', 'can_make_public');

INSERT INTO permissions.policy_steps (namespace, relation) VALUES
    ('StorageObject', 'owner'),
    ('StorageObject', 'can_read'),
    ('StorageObject', 'can_delete'),
    ('StorageObject', 'can_make_public');

CREATE FUNCTION permissions.set_policy_rules(new_rules jsonb, new_steps jsonb) RETURNS void AS $$
BEGIN
    LOCK TABLE permissions.policy_rules, permissions.policy_steps IN SHARE ROW EXCLUSIVE MODE;

    DELETE FROM permissions.policy_rules;
    INSERT INTO permissions.policy_rules (namespace, permit, kind, source, via_permit, target)
    SELECT DISTINCT r.namespace, r.permit, r.kind, r.source, coalesce(r.via_permit, ''), coalesce(r.target, '')
    FROM jsonb_to_recordset(new_rules)
        AS r(namespace text, permit text, kind text, source text, via_permit text, target text);

    DELETE FROM permissions.policy_steps;
    INSERT INTO permissions.policy_steps (namespace, relation)
    SELECT DISTINCT s.namespace, s.relation
    FROM jsonb_to_recordset(new_steps) AS s(namespace text, relation text);
END;
$$ LANGUAGE plpgsql SET search_path TO '';

REVOKE EXECUTE ON FUNCTION permissions.set_policy_rules(jsonb, jsonb) FROM PUBLIC;

CREATE FUNCTION auth.allowed_objects(check_namespace text, check_permit text)
RETURNS SETOF uuid AS $$
DECLARE
    net uuid;
    subject uuid;
BEGIN
    IF auth.user_id() IS NULL THEN
        RETURN;
    END IF;
    SELECT id INTO net FROM permissions.networks ORDER BY created_at LIMIT 1;
    IF net IS NULL THEN
        RETURN;
    END IF;
    subject := public.uuid_generate_v5(net, auth.user_id());

    RETURN QUERY
    WITH RECURSIVE reach(ns, obj, rel) AS (
        SELECT granted.ns, granted.obj, granted.rel
        FROM (
            SELECT t.namespace::text AS ns, t.object AS obj, t.relation::text AS rel
            FROM permissions.keto_relation_tuples t
            WHERE t.nid = net
              AND t.subject_id = subject
              AND t.subject_set_namespace IS NULL
              AND t.subject_set_object IS NULL
              AND t.subject_set_relation IS NULL
            UNION ALL
            SELECT t.namespace::text, t.object, t.relation::text
            FROM permissions.keto_relation_tuples t
            WHERE t.nid = net
              AND t.subject_id IS NULL
              AND t.subject_set_namespace = 'User'
              AND t.subject_set_object = subject
              AND t.subject_set_relation = ''
        ) granted
    UNION
        SELECT x.ns, x.obj, x.rel
        FROM reach p
        CROSS JOIN LATERAL (
            SELECT t.namespace::text AS ns, t.object AS obj, t.relation::text AS rel
            FROM permissions.keto_relation_tuples t
            WHERE t.nid = net
              AND t.subject_id IS NULL
              AND t.subject_set_namespace = p.ns
              AND t.subject_set_object = p.obj
              AND t.subject_set_relation = p.rel
            UNION ALL
            SELECT p.ns, p.obj, r.permit
            FROM permissions.policy_rules r
            WHERE r.namespace = p.ns
              AND r.source = p.rel
              AND r.kind <> 'traverse'
            UNION ALL
            SELECT t.namespace::text, t.object, r.permit
            FROM permissions.policy_rules r
            JOIN permissions.keto_relation_tuples t
              ON t.nid = net
             AND t.subject_id IS NULL
             AND t.subject_set_namespace = p.ns
             AND t.subject_set_object = p.obj
             AND t.subject_set_relation = ''
             AND t.namespace = r.namespace
             AND t.relation = r.source
            WHERE r.kind = 'traverse'
              AND r.target = p.ns
              AND r.via_permit = p.rel
        ) x
        WHERE EXISTS (
            SELECT 1 FROM permissions.policy_steps s
            WHERE s.namespace = p.ns AND s.relation = p.rel
        )
    )
    SELECT reach.obj
    FROM reach
    WHERE reach.ns = check_namespace
      AND reach.rel = check_permit;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '';

CREATE FUNCTION auth.allowed_ids(check_namespace text, check_permit text)
RETURNS SETOF text AS $$
BEGIN
    RETURN QUERY
    SELECT m.string_representation::text
    FROM auth.allowed_objects(check_namespace, check_permit) o
    JOIN permissions.keto_uuid_mappings m ON m.id = o;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '';

CREATE FUNCTION auth.allowed_uuids(check_namespace text, check_permit text)
RETURNS SETOF uuid AS $$
BEGIN
    RETURN QUERY
    SELECT CASE WHEN pg_catalog.pg_input_is_valid(i, 'uuid') THEN i::uuid END
    FROM auth.allowed_ids(check_namespace, check_permit) i
    WHERE pg_catalog.pg_input_is_valid(i, 'uuid');
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '';

CREATE FUNCTION auth.can(check_namespace text, check_object text, check_permit text)
RETURNS boolean AS $$
DECLARE
    net uuid;
    subject uuid;
BEGIN
    IF auth.user_id() IS NULL OR check_object IS NULL THEN
        RETURN false;
    END IF;
    SELECT id INTO net FROM permissions.networks ORDER BY created_at LIMIT 1;
    IF net IS NULL THEN
        RETURN false;
    END IF;
    subject := public.uuid_generate_v5(net, auth.user_id());

    RETURN EXISTS (
        WITH RECURSIVE need(ns, obj, rel) AS (
            SELECT check_namespace, public.uuid_generate_v5(net, check_object), check_permit
        UNION
            SELECT x.ns, x.obj, x.rel
            FROM need n
            CROSS JOIN LATERAL (
                SELECT n.ns AS ns, n.obj AS obj, r.source AS rel
                FROM permissions.policy_rules r
                WHERE r.namespace = n.ns
                  AND r.permit = n.rel
                  AND r.kind <> 'traverse'
                UNION ALL
                SELECT t.subject_set_namespace::text, t.subject_set_object, r.via_permit
                FROM permissions.policy_rules r
                JOIN permissions.keto_relation_tuples t
                  ON t.nid = net
                 AND t.namespace = n.ns
                 AND t.object = n.obj
                 AND t.relation = r.source
                 AND t.subject_id IS NULL
                 AND t.subject_set_namespace = r.target
                 AND t.subject_set_relation = ''
                WHERE r.namespace = n.ns
                  AND r.permit = n.rel
                  AND r.kind = 'traverse'
                UNION ALL
                SELECT t.subject_set_namespace::text, t.subject_set_object, t.subject_set_relation::text
                FROM permissions.keto_relation_tuples t
                WHERE t.nid = net
                  AND t.namespace = n.ns
                  AND t.object = n.obj
                  AND t.relation = n.rel
                  AND t.subject_id IS NULL
                  AND t.subject_set_relation <> ''
            ) x
        )
        SELECT 1
        FROM need n
        JOIN permissions.keto_relation_tuples t
          ON t.nid = net
         AND t.namespace = n.ns
         AND t.object = n.obj
         AND t.relation = n.rel
        WHERE (t.subject_id = subject AND t.subject_set_namespace IS NULL)
           OR (t.subject_id IS NULL
               AND t.subject_set_namespace = 'User'
               AND t.subject_set_object = subject
               AND t.subject_set_relation = '')
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '';

CREATE FUNCTION auth.tenant_can(check_namespace text, check_permit text)
RETURNS boolean AS $$
BEGIN
    RETURN EXISTS (
        WITH RECURSIVE need(rel) AS (
            SELECT check_permit
        UNION
            SELECT r.source
            FROM need n
            JOIN permissions.policy_rules r
              ON r.namespace = check_namespace
             AND r.permit = n.rel
             AND r.kind = 'permit'
        )
        SELECT 1
        FROM need n
        JOIN permissions.policy_rules r
          ON r.namespace = check_namespace
         AND r.permit = n.rel
         AND r.kind = 'traverse'
         AND r.source = 'tenant'
         AND r.target = 'Tenant'
        WHERE auth.can('Tenant', auth.active_tenant_id(), r.via_permit)
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '';

ALTER FUNCTION auth.allowed_objects(text, text) OWNER TO rls_definer;
ALTER FUNCTION auth.allowed_ids(text, text) OWNER TO rls_definer;
ALTER FUNCTION auth.allowed_uuids(text, text) OWNER TO rls_definer;
ALTER FUNCTION auth.can(text, text, text) OWNER TO rls_definer;
ALTER FUNCTION auth.tenant_can(text, text) OWNER TO rls_definer;

REVOKE EXECUTE ON FUNCTION auth.allowed_objects(text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION auth.allowed_ids(text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION auth.allowed_uuids(text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION auth.can(text, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION auth.tenant_can(text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION auth.allowed_ids(text, text) TO anon_user, authenticated;
GRANT EXECUTE ON FUNCTION auth.allowed_uuids(text, text) TO anon_user, authenticated;
GRANT EXECUTE ON FUNCTION auth.can(text, text, text) TO anon_user, authenticated;
GRANT EXECUTE ON FUNCTION auth.tenant_can(text, text) TO anon_user, authenticated;

DROP POLICY IF EXISTS storage_objects_read ON storage.objects;
CREATE POLICY storage_objects_read ON storage.objects
    FOR SELECT TO anon_user
    USING (
        tenant_id::text = auth.active_tenant_id()
        AND (
            (SELECT auth.tenant_can('StorageObject', 'read'))
            OR id IN (SELECT auth.allowed_uuids('StorageObject', 'read'))
        )
    );

DROP POLICY IF EXISTS storage_objects_delete ON storage.objects;
CREATE POLICY storage_objects_delete ON storage.objects
    FOR DELETE TO anon_user
    USING (
        tenant_id::text = auth.active_tenant_id()
        AND (
            (SELECT auth.tenant_can('StorageObject', 'delete'))
            OR id IN (SELECT auth.allowed_uuids('StorageObject', 'delete'))
        )
    );
