-- =============================================
-- OPTIONAL - Interview Prep feature flag row
--
-- Deliberately NOT part of the numbered migrations-v4 sequence. Do not run it
-- as part of a rebuild; run it by hand only if you want /interview-prep gated
-- by the admin feature-flag UI instead of being available to every signed-in
-- user.
--
-- WHY THIS IS SEPARATE
-- src/middleware.ts queries feature_flag for the columns `route`,
-- `required_plan`, `status`, `disabled_title` and `disabled_message`, but the
-- feature_flag table created in 011_admin.sql has none of them. Production must
-- have been altered outside the migration files, so migrations-v4 can no longer
-- rebuild production as-is. That drift is worth fixing separately; this file
-- works either way because the ALTERs are idempotent.
--
-- Nothing below is required for the feature to work. Without it,
-- /interview-prep is protected (login required) but not flag-gated, because
-- middleware only flag-checks routes listed in FEATURE_FLAG_ROUTES.
-- =============================================

-- Bring the table up to what the middleware expects. No-ops where present.
ALTER TABLE feature_flag ADD COLUMN IF NOT EXISTS route VARCHAR(200);
ALTER TABLE feature_flag ADD COLUMN IF NOT EXISTS required_plan VARCHAR(20);
ALTER TABLE feature_flag ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'active';
ALTER TABLE feature_flag ADD COLUMN IF NOT EXISTS show_in_sidebar BOOLEAN DEFAULT true;
ALTER TABLE feature_flag ADD COLUMN IF NOT EXISTS disabled_title VARCHAR(200);
ALTER TABLE feature_flag ADD COLUMN IF NOT EXISTS disabled_message TEXT;

-- middleware looks the flag up by exact route match, so this needs to be unique.
CREATE UNIQUE INDEX IF NOT EXISTS idx_feature_flag_route
  ON feature_flag(route) WHERE route IS NOT NULL;

INSERT INTO feature_flag (key, name, description, route, is_enabled, required_plan, status, show_in_sidebar)
VALUES (
  'interview_prep',
  'Interview Prep',
  'Spaced-repetition interview preparation: 22 modules, 300+ topics, FSRS review scheduling and timed mock rounds',
  '/interview-prep',
  true,
  NULL,          -- available on every plan; set to 'pro' to gate it
  'active',
  true
)
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  route = EXCLUDED.route,
  status = EXCLUDED.status,
  show_in_sidebar = EXCLUDED.show_in_sidebar,
  updated_at = NOW();

-- Reminder: gating only takes effect once '/interview-prep' is also added to
-- FEATURE_FLAG_ROUTES in src/middleware.ts. That check uses `pathname ===`, so
-- sub-routes such as /interview-prep/review are never flag-gated.
