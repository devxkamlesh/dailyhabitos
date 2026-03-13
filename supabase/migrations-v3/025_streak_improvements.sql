-- =============================================
-- MIGRATION: Streak System Improvements
-- Version: 025
-- Date: 2026-01-23
-- Purpose: Move milestones to DB, add history, fix sync
-- =============================================

-- =============================================
-- 1. MILESTONE REWARDS IN DATABASE
-- =============================================

-- Insert streak milestone achievements into achievement_definition
-- This replaces hardcoded values in streak-service.ts
INSERT INTO achievement_definition (
  key,
  name,
  description,
  category,
  xp_reward,
  coin_reward,
  rarity,
  icon,
  requirement_type,
  requirement_value
) VALUES
  (
    'streak_7',
    'Week Warrior',
    'Maintain a 7-day streak',
    'streak',
    50,
    25,
    'common',
    'flame',
    'streak_days',
    7
  ),
  (
    'streak_14',
    'Fortnight Fighter',
    'Maintain a 14-day streak',
    'streak',
    100,
    50,
    'uncommon',
    'flame',
    'streak_days',
    14
  ),
  (
    'streak_30',
    'Monthly Master',
    'Maintain a 30-day streak',
    'streak',
    200,
    100,
    'rare',
    'flame',
    'streak_days',
    30
  ),
  (
    'streak_60',
    'Discipline Warrior',
    'Maintain a 60-day streak',
    'streak',
    400,
    200,
    'epic',
    'flame',
    'streak_days',
    60
  ),
  (
    'streak_100',
    'Century Champion',
    'Maintain a 100-day streak',
    'streak',
    750,
    400,
    'legendary',
    'crown',
    'streak_days',
    100
  ),
  (
    'streak_365',
    'Year Legend',
    'Maintain a 365-day streak',
    'streak',
    2000,
    1000,
    'mythic',
    'trophy',
    'streak_days',
    365
  )
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  xp_reward = EXCLUDED.xp_reward,
  coin_reward = EXCLUDED.coin_reward,
  rarity = EXCLUDED.rarity,
  icon = EXCLUDED.icon,
  requirement_type = EXCLUDED.requirement_type,
  requirement_value = EXCLUDED.requirement_value;

-- =============================================
-- 2. STREAK HISTORY TRACKING
-- =============================================

-- Create streak_history table to track streak changes over time
CREATE TABLE IF NOT EXISTS streak_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  habit_id UUID REFERENCES habit(id) ON DELETE SET NULL,
  streak_value INTEGER NOT NULL,
  streak_type VARCHAR(20) NOT NULL CHECK (streak_type IN ('started', 'continued', 'broken', 'milestone', 'frozen')),
  event_date DATE NOT NULL,
  recorded_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create indexes for efficient queries
CREATE INDEX idx_streak_history_user_date ON streak_history(user_id, event_date DESC);
CREATE INDEX idx_streak_history_habit ON streak_history(habit_id, event_date DESC);
CREATE INDEX idx_streak_history_type ON streak_history(user_id, streak_type);

-- Enable RLS
ALTER TABLE streak_history ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "streak_history_own" 
ON streak_history FOR ALL 
USING (user_id = auth.uid());

-- Function to log streak events
CREATE OR REPLACE FUNCTION log_streak_event(
  p_user_id UUID,
  p_habit_id UUID,
  p_streak_value INTEGER,
  p_streak_type VARCHAR(20),
  p_event_date DATE DEFAULT CURRENT_DATE
) RETURNS UUID AS $$
DECLARE
  v_history_id UUID;
BEGIN
  INSERT INTO streak_history (
    user_id,
    habit_id,
    streak_value,
    streak_type,
    event_date
  ) VALUES (
    p_user_id,
    p_habit_id,
    p_streak_value,
    p_streak_type,
    p_event_date
  )
  RETURNING id INTO v_history_id;
  
  RETURN v_history_id;
END;
$$ LANGUAGE plpgsql;

-- Update atomic streak function to log history
CREATE OR REPLACE FUNCTION update_habit_streak_atomic(
  p_habit_id UUID,
  p_user_id UUID,
  p_completion_date DATE
) RETURNS TABLE(
  new_streak INTEGER,
  longest_streak INTEGER,
  is_new_record BOOLEAN
) AS $$
DECLARE
  v_last_date DATE;
  v_current_streak INTEGER;
  v_new_streak INTEGER;
  v_longest INTEGER;
  v_yesterday DATE;
  v_is_new_record BOOLEAN := false;
  v_streak_type VARCHAR(20);
BEGIN
  v_yesterday := p_completion_date - INTERVAL '1 day';
  
  SELECT current_streak, longest_streak, last_completion_date
  INTO v_current_streak, v_longest, v_last_date
  FROM habit_streak
  WHERE habit_id = p_habit_id
  FOR UPDATE;
  
  IF NOT FOUND THEN
    v_current_streak := 0;
    v_longest := 0;
    v_last_date := NULL;
  END IF;
  
  -- Calculate new streak and determine event type
  IF v_last_date = v_yesterday THEN
    v_new_streak := COALESCE(v_current_streak, 0) + 1;
    v_streak_type := 'continued';
  ELSIF v_last_date = p_completion_date THEN
    v_new_streak := COALESCE(v_current_streak, 0);
    v_streak_type := 'continued';
  ELSE
    -- Check if streak was broken (gap > 1 day)
    IF v_last_date IS NOT NULL AND v_current_streak > 0 THEN
      v_streak_type := 'broken';
      -- Log the broken streak before resetting
      PERFORM log_streak_event(p_user_id, p_habit_id, v_current_streak, 'broken', p_completion_date);
    ELSE
      v_streak_type := 'started';
    END IF;
    v_new_streak := 1;
  END IF;
  
  IF v_new_streak > COALESCE(v_longest, 0) THEN
    v_longest := v_new_streak;
    v_is_new_record := true;
  ELSE
    v_longest := COALESCE(v_longest, 0);
  END IF;
  
  -- Upsert streak record
  INSERT INTO habit_streak (
    user_id,
    habit_id,
    current_streak,
    longest_streak,
    last_completion_date,
    streak_start_date,
    updated_at
  ) VALUES (
    p_user_id,
    p_habit_id,
    v_new_streak,
    v_longest,
    p_completion_date,
    CASE WHEN v_new_streak = 1 THEN p_completion_date ELSE v_last_date END,
    NOW()
  )
  ON CONFLICT (habit_id) DO UPDATE SET
    current_streak = v_new_streak,
    longest_streak = v_longest,
    last_completion_date = p_completion_date,
    streak_start_date = CASE 
      WHEN v_new_streak = 1 THEN p_completion_date 
      ELSE habit_streak.streak_start_date 
    END,
    updated_at = NOW();
  
  -- Log streak event (except for same-day completions)
  IF v_streak_type != 'continued' OR v_last_date != p_completion_date THEN
    PERFORM log_streak_event(p_user_id, p_habit_id, v_new_streak, v_streak_type, p_completion_date);
  END IF;
  
  -- Log milestone events (7, 14, 30, 60, 100, 365)
  IF v_new_streak IN (7, 14, 30, 60, 100, 365) THEN
    PERFORM log_streak_event(p_user_id, p_habit_id, v_new_streak, 'milestone', p_completion_date);
  END IF;
  
  RETURN QUERY SELECT v_new_streak, v_longest, v_is_new_record;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- 3. IMPROVED SYNC ENDPOINT
-- =============================================

-- Function to fully sync streak data from completions
-- This replaces the redundant /api/streaks/sync endpoint
CREATE OR REPLACE FUNCTION sync_streak_from_completions(
  p_user_id UUID,
  p_habit_id UUID DEFAULT NULL
) RETURNS TABLE(
  habit_id UUID,
  calculated_streak INTEGER,
  db_streak INTEGER,
  synced BOOLEAN
) AS $$
DECLARE
  v_habit RECORD;
  v_dates DATE[];
  v_streak INTEGER;
  v_check_date DATE;
  v_today DATE := CURRENT_DATE;
  v_yesterday DATE := CURRENT_DATE - INTERVAL '1 day';
BEGIN
  -- If specific habit provided, sync only that habit
  -- Otherwise sync all habits for user
  FOR v_habit IN 
    SELECT h.id, h.user_id
    FROM habit h
    WHERE h.user_id = p_user_id
      AND h.is_active = true
      AND h.is_deleted = false
      AND (p_habit_id IS NULL OR h.id = p_habit_id)
  LOOP
    -- Get all completion dates for this habit (sorted desc)
    SELECT ARRAY_AGG(completion_date ORDER BY completion_date DESC)
    INTO v_dates
    FROM habit_completion
    WHERE habit_id = v_habit.id
      AND user_id = p_user_id;
    
    -- Calculate streak from completions
    v_streak := 0;
    
    IF v_dates IS NOT NULL AND array_length(v_dates, 1) > 0 THEN
      -- Start from today or yesterday
      IF v_dates[1] = v_today OR v_dates[1] = v_yesterday THEN
        v_check_date := v_dates[1];
        v_streak := 1;
        
        -- Count consecutive days backwards
        FOR i IN 2..array_length(v_dates, 1) LOOP
          v_check_date := v_check_date - INTERVAL '1 day';
          IF v_dates[i] = v_check_date THEN
            v_streak := v_streak + 1;
          ELSE
            EXIT;
          END IF;
        END LOOP;
      END IF;
    END IF;
    
    -- Get current DB streak
    DECLARE
      v_db_streak INTEGER;
    BEGIN
      SELECT current_streak INTO v_db_streak
      FROM habit_streak
      WHERE habit_id = v_habit.id;
      
      -- Update if different
      IF v_db_streak IS NULL OR v_db_streak != v_streak THEN
        PERFORM update_habit_streak_atomic(v_habit.id, p_user_id, v_today);
        
        RETURN QUERY SELECT 
          v_habit.id,
          v_streak,
          COALESCE(v_db_streak, 0),
          true;
      ELSE
        RETURN QUERY SELECT 
          v_habit.id,
          v_streak,
          v_db_streak,
          false;
      END IF;
    END;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- 4. CACHE INVALIDATION HELPER
-- =============================================

-- Function to get all user IDs that need cache invalidation
-- This can be called by the application layer
CREATE OR REPLACE FUNCTION get_users_needing_cache_refresh(
  p_since TIMESTAMPTZ DEFAULT NOW() - INTERVAL '5 minutes'
) RETURNS TABLE(user_id UUID) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT hc.user_id
  FROM habit_completion hc
  WHERE hc.completed_at >= p_since
  UNION
  SELECT DISTINCT ua.user_id
  FROM user_achievement ua
  WHERE ua.earned_at >= p_since;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- GRANT PERMISSIONS
-- =============================================

GRANT EXECUTE ON FUNCTION log_streak_event(UUID, UUID, INTEGER, VARCHAR, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION log_streak_event(UUID, UUID, INTEGER, VARCHAR, DATE) TO service_role;

GRANT EXECUTE ON FUNCTION sync_streak_from_completions(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION sync_streak_from_completions(UUID, UUID) TO service_role;

GRANT EXECUTE ON FUNCTION get_users_needing_cache_refresh(TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION get_users_needing_cache_refresh(TIMESTAMPTZ) TO service_role;

-- =============================================
-- COMMENTS
-- =============================================

COMMENT ON TABLE streak_history IS 
'Tracks all streak events (started, continued, broken, milestone, frozen) for analytics and history graphs.';

COMMENT ON FUNCTION log_streak_event IS 
'Logs a streak event to streak_history table. Called automatically by update_habit_streak_atomic.';

COMMENT ON FUNCTION sync_streak_from_completions IS 
'Recalculates and syncs streak data from habit_completion records. Use for data recovery or migration.';

COMMENT ON FUNCTION get_users_needing_cache_refresh IS 
'Returns user IDs who have recent activity and may need cache invalidation.';

-- =============================================
-- BACKFILL STREAK HISTORY
-- =============================================

-- Backfill existing streaks as 'continued' events
INSERT INTO streak_history (user_id, habit_id, streak_value, streak_type, event_date)
SELECT 
  user_id,
  habit_id,
  current_streak,
  'continued',
  last_completion_date
FROM habit_streak
WHERE current_streak > 0 
  AND last_completion_date IS NOT NULL
ON CONFLICT DO NOTHING;

-- Log milestone achievements as history events
INSERT INTO streak_history (user_id, habit_id, streak_value, streak_type, event_date)
SELECT 
  hs.user_id,
  hs.habit_id,
  CAST(SUBSTRING(ua.achievement_key FROM 'streak_(\d+)') AS INTEGER) as streak_value,
  'milestone',
  ua.earned_at::DATE
FROM user_achievement ua
JOIN habit_streak hs ON hs.user_id = ua.user_id
WHERE ua.achievement_key LIKE 'streak_%'
  AND ua.achievement_key ~ 'streak_\d+'
ON CONFLICT DO NOTHING;
