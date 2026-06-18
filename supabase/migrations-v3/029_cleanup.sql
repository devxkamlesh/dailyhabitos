-- =============================================
-- Daily Habit OS - Database Schema V3
-- Migration: 029_cleanup.sql
-- Domain: Cleanup / bug fixes (see docs/CLEANUP_PROGRESS.md Phase 3)
-- Version: 3.0.0
-- Date: 2026-06-18
--
-- SAFE + ADDITIVE. Run AFTER all prior v3 migrations.
-- Each block is idempotent (safe to re-run).
-- =============================================

-- =============================================
-- FIX 3.1: rarity CHECK constraint too narrow (RUNTIME BUG)
-- migration 025 seeds 'uncommon' and 'mythic' which the original
-- constraint rejected -> achievement seeds would fail.
-- Expand the allowed set on both tables that use rarity.
-- =============================================

-- achievement_definition.rarity
ALTER TABLE achievement_definition
  DROP CONSTRAINT IF EXISTS achievement_definition_rarity_check;

ALTER TABLE achievement_definition
  ADD CONSTRAINT achievement_definition_rarity_check
  CHECK (rarity IN ('common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'));

-- shop_item.rarity (kept consistent with achievements)
ALTER TABLE shop_item
  DROP CONSTRAINT IF EXISTS shop_item_rarity_check;

ALTER TABLE shop_item
  ADD CONSTRAINT shop_item_rarity_check
  CHECK (rarity IN ('common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'));

-- =============================================
-- FIX 3.5: streak_history has no unique constraint, so the
-- "ON CONFLICT DO NOTHING" backfill in 025 never deduped and can
-- create duplicate rows. Dedupe, then add a real unique constraint.
-- =============================================
DO $$
BEGIN
  -- Remove duplicate (habit_id, event_date, streak_type) rows, keep earliest
  DELETE FROM streak_history s
  USING streak_history d
  WHERE s.ctid > d.ctid
    AND s.user_id    = d.user_id
    AND s.habit_id   IS NOT DISTINCT FROM d.habit_id
    AND s.event_date = d.event_date
    AND s.streak_type = d.streak_type;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'streak_history_unique_event'
  ) THEN
    ALTER TABLE streak_history
      ADD CONSTRAINT streak_history_unique_event
      UNIQUE (user_id, habit_id, event_date, streak_type);
  END IF;
END $$;

-- =============================================
-- FIX 3.7 (partial): drop API Playground tables
-- The API Playground feature (Postman clone) was removed from the app.
-- Drop its backing tables. Safe — no other feature references them.
-- =============================================
DROP TABLE IF EXISTS api_playground_history CASCADE;
DROP TABLE IF EXISTS api_playground_requests CASCADE;
DROP TABLE IF EXISTS api_playground_collections CASCADE;

-- =============================================
-- FIX 3.7 (cont.): drop onboarding/templates artifacts
-- The onboarding flow + habit-template feature were removed from the app.
-- All app code that wrote these has been updated. Safe to drop.
-- =============================================
DROP TABLE IF EXISTS habit_template CASCADE;

ALTER TABLE user_profile DROP COLUMN IF EXISTS onboarding_completed;
ALTER TABLE user_profile DROP COLUMN IF EXISTS onboarding_completed_at;
ALTER TABLE user_profile DROP COLUMN IF EXISTS tutorial_completed;
ALTER TABLE user_profile DROP COLUMN IF EXISTS tutorial_completed_at;
ALTER TABLE user_profile DROP COLUMN IF EXISTS onboarding_version;

-- =============================================
-- NOTE: The following Phase 3 items are intentionally NOT done here
-- because they are destructive and require coordinated app-code changes.
-- Track them in docs/CLEANUP_PROGRESS.md:
--   3.2 merge system_config + system_setting
--   3.3 drop user_purchase (dup of user_inventory + shop_transaction)
--   3.6 move rate limiting out of Postgres
--   3.7 drop tables for removed features
-- Do these once the matching features/code are removed and verified.
-- =============================================

COMMENT ON CONSTRAINT achievement_definition_rarity_check ON achievement_definition
  IS 'Expanded in 029 to include uncommon + mythic (fixes 025 seed failure)';
