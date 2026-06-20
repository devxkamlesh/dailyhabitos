-- =============================================
-- Daily Habit OS - V3 Role Grants (FIX for error 42501)
-- =============================================
-- Symptom: "permission denied for table user" (Postgres code 42501),
--   e.g. the middleware ban check failing and blocking login.
-- Cause: the `authenticated` / `anon` roles were never granted table-level
--   privileges. RLS policies alone are NOT enough — PostgREST also requires a
--   GRANT on the table (RLS then filters the rows).
-- Safe to run multiple times. Run this in the Supabase SQL editor.
-- =============================================

-- Schema usage
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Existing objects
GRANT ALL ON ALL TABLES    IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

-- Future objects created by the migration owner (so new tables auto-grant)
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;

-- NOTE: Row-level security still gates every row. These grants only give the
-- roles table-level access; the existing RLS policies (e.g. id = auth.uid())
-- continue to restrict what each user can actually read/write.
