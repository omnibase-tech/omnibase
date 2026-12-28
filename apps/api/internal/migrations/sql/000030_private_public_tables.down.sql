GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon_user, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO anon_user, authenticated;
