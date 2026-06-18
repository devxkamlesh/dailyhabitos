-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 004_habits.sql
-- Domain: Habits (habit, completion, streak, streak_history)
-- V4 CHANGES: streak_history has a real UNIQUE constraint (dedupe-safe)
-- =============================================

CREATE TABLE habit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  color VARCHAR(20),
  category VARCHAR(50) NOT NULL DEFAULT 'general' CHECK (
    category IN ('morning','afternoon','evening','night','health','fitness',
                 'work','learning','mindfulness','social','finance','creative','general')
  ),
  tags TEXT[] DEFAULT '{}',
  type VARCHAR(20) NOT NULL DEFAULT 'boolean' CHECK (type IN ('boolean', 'numeric')),
  target_value INTEGER,
  target_unit VARCHAR(50),
  frequency VARCHAR(20) DEFAULT 'daily' CHECK (frequency IN ('daily','weekdays','weekends','custom')),
  days_of_week INTEGER[] DEFAULT '{1,2,3,4,5,6,7}',
  start_time TIME,
  end_time TIME,
  reminder_time TIME,
  reminder_enabled BOOLEAN DEFAULT false,
  start_date DATE DEFAULT CURRENT_DATE,
  end_date DATE,
  xp_reward INTEGER DEFAULT 10 CHECK (xp_reward >= 5 AND xp_reward <= 100),
  requires_focus BOOLEAN DEFAULT false,
  min_focus_minutes INTEGER DEFAULT 25,
  total_completions INTEGER DEFAULT 0,    -- denormalized (read-cheap)
  total_xp_earned INTEGER DEFAULT 0,      -- denormalized
  is_active BOOLEAN DEFAULT true,
  is_deleted BOOLEAN DEFAULT false,
  deleted_at TIMESTAMPTZ,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT numeric_requires_target CHECK (
    (type = 'numeric' AND target_value IS NOT NULL AND target_value > 0) OR (type = 'boolean')
  ),
  CONSTRAINT valid_time_window CHECK (
    (start_time IS NULL AND end_time IS NULL) OR
    (start_time IS NOT NULL AND end_time IS NOT NULL AND end_time > start_time)
  )
);

CREATE UNIQUE INDEX idx_habit_unique_name_per_user ON habit(user_id, name) WHERE is_deleted = false;

CREATE TABLE habit_completion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  habit_id UUID NOT NULL REFERENCES habit(id) ON DELETE CASCADE,
  completion_date DATE NOT NULL,
  value INTEGER,
  notes TEXT,
  source VARCHAR(20) DEFAULT 'manual' CHECK (source IN ('manual','focus','api','auto')),
  focus_session_id UUID,
  time_spent INTEGER,
  xp_earned INTEGER DEFAULT 0,
  coins_earned INTEGER DEFAULT 0,
  streak_bonus INTEGER DEFAULT 0,
  completed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT unique_habit_completion_per_day UNIQUE (user_id, habit_id, completion_date)
);

CREATE UNIQUE INDEX idx_habit_completion_unique_focus
  ON habit_completion(focus_session_id) WHERE focus_session_id IS NOT NULL;

CREATE TABLE habit_streak (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  habit_id UUID NOT NULL UNIQUE REFERENCES habit(id) ON DELETE CASCADE,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_completion_date DATE,
  streak_start_date DATE,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE streak_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  habit_id UUID REFERENCES habit(id) ON DELETE SET NULL,
  streak_value INTEGER NOT NULL,
  streak_type VARCHAR(20) NOT NULL CHECK (streak_type IN ('started','continued','broken','milestone','frozen')),
  event_date DATE NOT NULL,
  recorded_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  -- V4: prevents duplicate event rows
  CONSTRAINT streak_history_unique_event UNIQUE (user_id, habit_id, event_date, streak_type)
);

-- Indexes
CREATE INDEX idx_habit_user_id ON habit(user_id);
CREATE INDEX idx_habit_user_active ON habit(user_id) WHERE is_active = true AND is_deleted = false;
CREATE INDEX idx_habit_category ON habit(user_id, category);
CREATE INDEX idx_habit_tags ON habit USING GIN(tags);
CREATE INDEX idx_habit_reminder ON habit(user_id, reminder_time)
  WHERE reminder_time IS NOT NULL AND is_active = true AND is_deleted = false AND reminder_enabled = true;
CREATE INDEX idx_habit_completion_user_date ON habit_completion(user_id, completion_date DESC);
CREATE INDEX idx_habit_completion_habit_date ON habit_completion(habit_id, completion_date DESC);
CREATE INDEX idx_habit_streak_user_id ON habit_streak(user_id);
CREATE INDEX idx_habit_streak_current ON habit_streak(current_streak DESC);
CREATE INDEX idx_streak_history_user_date ON streak_history(user_id, event_date DESC);
CREATE INDEX idx_streak_history_type ON streak_history(user_id, streak_type);

-- RLS
ALTER TABLE habit ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_completion ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_streak ENABLE ROW LEVEL SECURITY;
ALTER TABLE streak_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "habit_own" ON habit FOR ALL USING (user_id = auth.uid());
CREATE POLICY "completion_own" ON habit_completion FOR ALL USING (user_id = auth.uid());
CREATE POLICY "streak_own" ON habit_streak FOR ALL USING (user_id = auth.uid());
CREATE POLICY "streak_read_leaderboard" ON habit_streak FOR SELECT USING (
  EXISTS (SELECT 1 FROM user_profile p WHERE p.user_id = habit_streak.user_id AND p.show_on_leaderboard = true)
);
CREATE POLICY "streak_history_own" ON streak_history FOR ALL USING (user_id = auth.uid());

-- Triggers
CREATE TRIGGER trigger_habit_updated_at BEFORE UPDATE ON habit
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_habit_streak_updated_at BEFORE UPDATE ON habit_streak
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Auto-maintain denormalized habit stats on completion
CREATE OR REPLACE FUNCTION update_habit_stats()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND NEW.value IS DISTINCT FROM OLD.value) THEN
    UPDATE habit SET
      total_completions = (SELECT COUNT(*) FROM habit_completion WHERE habit_id = NEW.habit_id),
      total_xp_earned  = (SELECT COALESCE(SUM(xp_earned),0) FROM habit_completion WHERE habit_id = NEW.habit_id),
      updated_at = NOW()
    WHERE id = NEW.habit_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_habit_stats
  AFTER INSERT OR UPDATE ON habit_completion
  FOR EACH ROW EXECUTE FUNCTION update_habit_stats();

COMMENT ON TABLE habit IS 'User-defined habits (denormalized counters for cheap reads)';
COMMENT ON TABLE habit_completion IS 'Immutable completion records';
COMMENT ON TABLE habit_streak IS 'Cached streak data';
COMMENT ON TABLE streak_history IS 'Streak events (V4 unique constraint)';
