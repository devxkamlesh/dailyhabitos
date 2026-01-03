-- =============================================
-- 010: Leaderboard System
-- leaderboard_history, rank_milestones, functions
-- =============================================

-- Leaderboard history table (stores daily snapshots)
CREATE TABLE leaderboard_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  rank_global INTEGER,
  rank_streak INTEGER,
  rank_level INTEGER,
  total_xp INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Rank milestones table
CREATE TABLE rank_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  milestone_type VARCHAR(30) NOT NULL,
  leaderboard_type VARCHAR(20) NOT NULL,
  achieved_at TIMESTAMPTZ DEFAULT NOW(),
  rank_achieved INTEGER NOT NULL,
  UNIQUE(user_id, milestone_type, leaderboard_type)
);

-- Indexes
CREATE INDEX idx_leaderboard_history_user ON leaderboard_history(user_id);
CREATE INDEX idx_leaderboard_history_date ON leaderboard_history(date);
CREATE INDEX idx_rank_milestones_user ON rank_milestones(user_id);

-- RLS
ALTER TABLE leaderboard_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE rank_milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view leaderboard history" ON leaderboard_history FOR SELECT USING (true);
CREATE POLICY "Users can view rank milestones" ON rank_milestones FOR SELECT USING (true);

-- Get time-filtered leaderboard
CREATE OR REPLACE FUNCTION get_leaderboard_by_time(
  time_filter VARCHAR(20), sort_by VARCHAR(20), result_limit INTEGER DEFAULT 100
)
RETURNS TABLE (
  user_id UUID, display_name TEXT, username TEXT, avatar_url TEXT,
  total_xp BIGINT, current_streak INTEGER, level INTEGER, rank BIGINT,
  xp_gained BIGINT, show_on_leaderboard BOOLEAN
) AS $$
DECLARE start_date DATE;
BEGIN
  CASE time_filter
    WHEN 'daily' THEN start_date := CURRENT_DATE;
    WHEN 'weekly' THEN start_date := CURRENT_DATE - INTERVAL '7 days';
    WHEN 'monthly' THEN start_date := CURRENT_DATE - INTERVAL '30 days';
    ELSE start_date := NULL;
  END CASE;

  RETURN QUERY
  WITH user_stats AS (
    SELECT ur.user_id, ur.total_xp, ur.current_streak, FLOOR(ur.total_xp / 100) + 1 as calc_level,
      COALESCE(CASE WHEN start_date IS NOT NULL THEN
        (SELECT SUM(hl.xp_earned) FROM habit_logs hl JOIN habits h ON hl.habit_id = h.id WHERE h.user_id = ur.user_id AND hl.date >= start_date)
      ELSE ur.total_xp END, 0) as period_xp
    FROM user_rewards ur
  )
  SELECT us.user_id, p.display_name, p.username, p.avatar_url, us.total_xp, us.current_streak, us.calc_level::INTEGER,
    ROW_NUMBER() OVER (ORDER BY CASE sort_by WHEN 'streak' THEN us.current_streak WHEN 'level' THEN us.calc_level ELSE us.period_xp END DESC),
    us.period_xp, COALESCE(p.show_on_leaderboard, true)
  FROM user_stats us JOIN profiles p ON p.id = us.user_id
  WHERE COALESCE(p.show_on_leaderboard, true) = true
  ORDER BY CASE sort_by WHEN 'streak' THEN us.current_streak WHEN 'level' THEN us.calc_level ELSE us.period_xp END DESC
  LIMIT result_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get user's rank history
CREATE OR REPLACE FUNCTION get_rank_history(p_user_id UUID, days INTEGER DEFAULT 30)
RETURNS TABLE (date DATE, rank_global INTEGER, rank_streak INTEGER, rank_level INTEGER) AS $$
BEGIN
  RETURN QUERY SELECT lh.date, lh.rank_global, lh.rank_streak, lh.rank_level
  FROM leaderboard_history lh WHERE lh.user_id = p_user_id AND lh.date >= CURRENT_DATE - (days || ' days')::INTERVAL
  ORDER BY lh.date DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
