-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 020_views.sql
-- Domain: Materialized views (read-heavy aggregates)
-- V4 CHANGES: leaderboard is a materialized view, refreshed by cron, instead of
--             live aggregation / snapshot writes.
-- =============================================

-- All-time leaderboard: pre-joined + ranked, opt-in users only.
CREATE MATERIALIZED VIEW mv_leaderboard AS
SELECT
  rb.user_id,
  p.username,
  p.display_name,
  p.avatar_url,
  rb.total_xp,
  rb.level,
  COALESCE(MAX(hs.current_streak), 0)  AS current_streak,
  COALESCE(MAX(hs.longest_streak), 0)  AS longest_streak,
  RANK() OVER (ORDER BY rb.total_xp DESC) AS rank_xp,
  RANK() OVER (ORDER BY rb.level DESC, rb.total_xp DESC) AS rank_level,
  RANK() OVER (ORDER BY COALESCE(MAX(hs.current_streak), 0) DESC) AS rank_streak
FROM reward_balance rb
JOIN user_profile p ON p.user_id = rb.user_id AND p.show_on_leaderboard = true
LEFT JOIN habit_streak hs ON hs.user_id = rb.user_id
GROUP BY rb.user_id, p.username, p.display_name, p.avatar_url, rb.total_xp, rb.level;

-- Unique index required for CONCURRENT refresh
CREATE UNIQUE INDEX idx_mv_leaderboard_user ON mv_leaderboard(user_id);
CREATE INDEX idx_mv_leaderboard_rank_xp ON mv_leaderboard(rank_xp);
CREATE INDEX idx_mv_leaderboard_rank_level ON mv_leaderboard(rank_level);
CREATE INDEX idx_mv_leaderboard_rank_streak ON mv_leaderboard(rank_streak);

-- Refresh helper (call from cron, e.g. every 5-15 min)
CREATE OR REPLACE FUNCTION refresh_leaderboard()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_leaderboard;
EXCEPTION WHEN OTHERS THEN
  -- first refresh (or no unique index yet) falls back to non-concurrent
  REFRESH MATERIALIZED VIEW mv_leaderboard;
END;
$$;

GRANT SELECT ON mv_leaderboard TO authenticated, anon;
GRANT EXECUTE ON FUNCTION refresh_leaderboard() TO service_role;

COMMENT ON MATERIALIZED VIEW mv_leaderboard IS 'V4 pre-computed leaderboard; refresh via refresh_leaderboard() cron';
