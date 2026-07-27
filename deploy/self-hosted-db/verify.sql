-- Post-migration sanity checks for the self-hosted Daily Habit OS database.
-- Run: sudo docker exec -i dailyhabitos-postgres psql -U postgres -d dailyhabitos -f - < verify.sql

\echo '== object counts'
SELECT
  (SELECT count(*) FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS tables,
  (SELECT count(*) FROM information_schema.views WHERE table_schema = 'public') AS views,
  (SELECT count(*) FROM pg_policies WHERE schemaname = 'public') AS rls_policies,
  (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public') AS functions;

\echo '== interview prep tables'
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public' AND table_name LIKE 'interview%'
ORDER BY table_name;

\echo '== interview prep RLS policies'
SELECT tablename, policyname, cmd
FROM pg_policies
WHERE schemaname = 'public' AND tablename LIKE 'interview%'
ORDER BY tablename, policyname;

\echo '== auth shim (NULL is correct: app.current_user_id is unset, so RLS fails closed)'
SELECT auth.uid() AS auth_uid, auth.role() AS auth_role;

\echo '== tables with RLS enabled but no policy (would be unreachable)'
SELECT c.relname
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relrowsecurity
  AND NOT EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname = 'public' AND p.tablename = c.relname)
ORDER BY 1;

\echo '== tables that 021_seed populated (discovered, not hardcoded)'
-- Reads live row counts rather than naming tables, so this survives schema
-- changes instead of failing on a renamed table.
SELECT relname AS table_name, n_live_tup AS rows
FROM pg_stat_user_tables
WHERE schemaname = 'public' AND n_live_tup > 0
ORDER BY n_live_tup DESC, relname;
