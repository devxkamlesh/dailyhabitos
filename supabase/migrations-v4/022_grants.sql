-- =============================================
-- Daily Habit OS - V4 Role Grants  (RUN LAST)
-- =============================================
-- 000_reset.sql does DROP SCHEMA public CASCADE + CREATE SCHEMA public, which
-- wipes Supabase's default privileges. Without this file, every table created
-- in 001–021 would be inaccessible to the `authenticated`/`anon` roles and the
-- app would fail with "permission denied for table ..." (Postgres code 42501).
--
-- Run this AFTER all other v4 migrations (000 → 021). Idempotent.
-- =============================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Existing objects (everything created in 001–021)
GRANT ALL ON ALL TABLES    IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

-- Future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;

-- RLS still gates rows; these grants only provide table-level access.
