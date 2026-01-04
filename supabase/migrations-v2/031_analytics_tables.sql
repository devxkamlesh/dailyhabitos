-- =============================================
-- 031: Analytics Intelligence Tables
-- Pre-computed metrics for fast analytics queries
-- =============================================

-- 1. Daily Snapshot (pre-computed daily metrics)
CREATE TABLE IF NOT EXISTS analytics_daily_snapshot (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  
  -- Habit metrics
  habits_total INTEGER DEFAULT 0,
  habits_completed INTEGER DEFAULT 0,
  completion_rate DECIMAL(5,2) DEFAULT 0,
  
  -- Streak metrics
  total_streak_days INTEGER DEFAULT 0,
  habits_with_active_streak INTEGER DEFAULT 0,
  
  -- Focus metrics
  focus_sessions INTEGER DEFAULT 0,
  focus_minutes INTEGER DEFAULT 0,
  focus_completed INTEGER DEFAULT 0,
  
  -- Mood metrics
  mood_score INTEGER CHECK (mood_score >= 1 AND mood_score <= 5),
  journal_word_count INTEGER DEFAULT 0,
  
  -- Rewards
  xp_earned INTEGER DEFAULT 0,
  coins_earned INTEGER DEFAULT 0,
  
  -- Computed scores (0-100)
  consistency_score INTEGER DEFAULT 0 CHECK (consistency_score >= 0 AND consistency_score <= 100),
  productivity_score INTEGER DEFAULT 0 CHECK (productivity_score >= 0 AND productivity_score <= 100),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, snapshot_date)
);

CREATE INDEX idx_analytics_snapshot_user_date ON analytics_daily_snapshot(user_id, snapshot_date DESC);
CREATE INDEX idx_analytics_snapshot_date ON analytics_daily_snapshot(snapshot_date DESC);

-- 2. Habit Correlation (tracks co-completion patterns)
CREATE TABLE IF NOT EXISTS habit_correlation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  habit_a_id UUID NOT NULL REFERENCES habit(id) ON DELETE CASCADE,
  habit_b_id UUID NOT NULL REFERENCES habit(id) ON DELETE CASCADE,
  co_completion_count INTEGER DEFAULT 0,
  total_days_tracked INTEGER DEFAULT 0,
  correlation_score DECIMAL(5,4) DEFAULT 0,
  is_anchor BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, habit_a_id, habit_b_id),
  CHECK (habit_a_id < habit_b_id) -- Ensure consistent ordering
);

CREATE INDEX idx_habit_correlation_user ON habit_correlation(user_id);
CREATE INDEX idx_habit_correlation_anchor ON habit_correlation(user_id) WHERE is_anchor = true;

-- 3. User Insight (AI-generated insights)
CREATE TABLE IF NOT EXISTS user_insight (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  insight_type VARCHAR(50) NOT NULL CHECK (insight_type IN (
    'streak_risk', 'momentum', 'burnout', 'habit_pairing', 
    'optimal_time', 'mood_correlation', 'consistency', 'milestone', 'recovery'
  )),
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  icon VARCHAR(10),
  color VARCHAR(20) DEFAULT 'blue',
  priority INTEGER DEFAULT 0,
  data JSONB DEFAULT '{}',
  action_url VARCHAR(255),
  action_label VARCHAR(100),
  is_read BOOLEAN DEFAULT false,
  is_dismissed BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_user_insight_user ON user_insight(user_id, created_at DESC);
CREATE INDEX idx_user_insight_unread ON user_insight(user_id) WHERE is_read = false AND is_dismissed = false;
CREATE INDEX idx_user_insight_type ON user_insight(user_id, insight_type);

-- RLS Policies
ALTER TABLE analytics_daily_snapshot ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_correlation ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_insight ENABLE ROW LEVEL SECURITY;

CREATE POLICY "snapshot_own" ON analytics_daily_snapshot FOR ALL USING (user_id = auth.uid());
CREATE POLICY "correlation_own" ON habit_correlation FOR ALL USING (user_id = auth.uid());
CREATE POLICY "insight_own" ON user_insight FOR ALL USING (user_id = auth.uid());

-- =============================================
-- Function: Generate daily snapshot
-- Called by cron job at end of each day
-- =============================================

CREATE OR REPLACE FUNCTION generate_daily_snapshot(target_user_id UUID, target_date DATE)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_habits_total INTEGER;
  v_habits_completed INTEGER;
  v_completion_rate DECIMAL(5,2);
  v_total_streak INTEGER;
  v_active_streaks INTEGER;
  v_focus_sessions INTEGER;
  v_focus_minutes INTEGER;
  v_focus_completed INTEGER;
  v_mood INTEGER;
  v_word_count INTEGER;
  v_xp INTEGER;
  v_coins INTEGER;
  v_consistency INTEGER;
  v_productivity INTEGER;
BEGIN
  -- Get habit counts
  SELECT COUNT(*) INTO v_habits_total
  FROM habit
  WHERE user_id = target_user_id AND is_active = true AND is_deleted = false;

  SELECT COUNT(*) INTO v_habits_completed
  FROM habit_completion
  WHERE user_id = target_user_id AND completion_date = target_date;

  v_completion_rate := CASE WHEN v_habits_total > 0 
    THEN (v_habits_completed::DECIMAL / v_habits_total) * 100 
    ELSE 0 END;

  -- Get streak data
  SELECT COALESCE(SUM(current_streak), 0), COUNT(*) FILTER (WHERE current_streak > 0)
  INTO v_total_streak, v_active_streaks
  FROM habit_streak
  WHERE user_id = target_user_id;

  -- Get focus data
  SELECT COUNT(*), COALESCE(SUM(duration_minutes), 0), COUNT(*) FILTER (WHERE status = 'completed')
  INTO v_focus_sessions, v_focus_minutes, v_focus_completed
  FROM focus_session
  WHERE user_id = target_user_id AND DATE(started_at) = target_date;

  -- Get mood from journal
  SELECT mood_score, word_count INTO v_mood, v_word_count
  FROM journal_entry
  WHERE user_id = target_user_id AND entry_date = target_date;

  -- Get rewards earned today
  SELECT COALESCE(SUM(xp_earned), 0), COALESCE(SUM(coins_earned), 0)
  INTO v_xp, v_coins
  FROM habit_completion
  WHERE user_id = target_user_id AND completion_date = target_date;

  -- Calculate scores
  v_consistency := LEAST(100, GREATEST(0, 
    (v_completion_rate * 0.6) + 
    (LEAST(v_total_streak, 30) * 1.3)
  ))::INTEGER;

  v_productivity := LEAST(100, GREATEST(0,
    (v_completion_rate * 0.4) +
    (LEAST(v_focus_minutes, 120) * 0.5)
  ))::INTEGER;

  -- Upsert snapshot
  INSERT INTO analytics_daily_snapshot (
    user_id, snapshot_date, habits_total, habits_completed, completion_rate,
    total_streak_days, habits_with_active_streak, focus_sessions, focus_minutes,
    focus_completed, mood_score, journal_word_count, xp_earned, coins_earned,
    consistency_score, productivity_score
  ) VALUES (
    target_user_id, target_date, v_habits_total, v_habits_completed, v_completion_rate,
    v_total_streak, v_active_streaks, v_focus_sessions, v_focus_minutes,
    v_focus_completed, v_mood, COALESCE(v_word_count, 0), v_xp, v_coins,
    v_consistency, v_productivity
  )
  ON CONFLICT (user_id, snapshot_date) DO UPDATE SET
    habits_total = EXCLUDED.habits_total,
    habits_completed = EXCLUDED.habits_completed,
    completion_rate = EXCLUDED.completion_rate,
    total_streak_days = EXCLUDED.total_streak_days,
    habits_with_active_streak = EXCLUDED.habits_with_active_streak,
    focus_sessions = EXCLUDED.focus_sessions,
    focus_minutes = EXCLUDED.focus_minutes,
    focus_completed = EXCLUDED.focus_completed,
    mood_score = EXCLUDED.mood_score,
    journal_word_count = EXCLUDED.journal_word_count,
    xp_earned = EXCLUDED.xp_earned,
    coins_earned = EXCLUDED.coins_earned,
    consistency_score = EXCLUDED.consistency_score,
    productivity_score = EXCLUDED.productivity_score;
END;
$$;
