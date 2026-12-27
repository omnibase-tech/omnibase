ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE SELECT ON TABLES FROM anon_user, authenticated;

DO $$
DECLARE
    tbl regclass;
BEGIN
    FOR tbl IN
        SELECT c.oid::regclass
        FROM pg_class c
        WHERE c.relnamespace = 'public'::regnamespace
          AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
          AND NOT c.relrowsecurity
    LOOP
        BEGIN
            EXECUTE format('REVOKE ALL PRIVILEGES ON %s FROM anon_user, authenticated', tbl);
        EXCEPTION WHEN insufficient_privilege THEN
            RAISE NOTICE 'Skipping REVOKE on %', tbl;
        END;
    END LOOP;
END $$;
