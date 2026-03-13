-- =============================================
-- MIGRATION: Perfect Days Optimization
-- Version: 024
-- Date: 2026-01-23
-- Purpose: Pre-calculate perfect days to avoid expensive queries
-- =============================================

-- Add perfect_days_count column to user_profile
ALTER TABLE user_profile 
ADD COLUMN IF NOT EXISTS perfect_days_count INTEGER DEFAULT 0;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_profile_perfect_days 
ON user_profile(user_id, perfect_days_count);

-- Function to check if a date is a perfect day
CREATE OR REPLACE FUNCTION is_perfect_day(
  p_user_id UUID,
  p_date DATE
) RETURNS BOOLEAN AS $$
DECLARE
  v_total_habits INTEGER;
  v_completed_habits INTEGER;
BEGIN
  -- Count total active habits for user
  SELECT COUNT(DISTINCT id)
  INTO v_total_habits
  FROM habit
  WHERE user_id = p_user_id
    AND is_active = true
    AND is_deleted = false;
  
  -- If no active habits, not a perfect day
  IF v_total_habits = 0 THEN
    RETURN false;
  END IF;
  
  -- Count completed habits for this date
  SELECT COUNT(DISTINCT hc.habit_id)
  INTO v_completed_habits
  FROM habit_completion hc
  JOIN habit h ON h.id = hc.habit_id
  WHERE hc.user_id = p_user_id
    AND hc.completion_date = p_date
    AND h.is_active = true
    AND h.is_deleted = false;
  
  -- Perfect day if all active habits completed
  RETURN v_completed_habits >= v_total_habits;
END;
$$ LANGUAGE plpgsql;

-- Function to update perfect days count
CREATE OR REPLACE FUNCTION update_perfect_days_count()
RETURNS TRIGGER AS $$
DECLARE
  v_is_perfect BOOLEAN;
  v_was_perfect BOOLEAN;
BEGIN
  -- Check if this completion makes today a perfect day
  v_is_perfect := is_perfect_day(NEW.user_id, NEW.completion_date);
  
  -- If it's a perfect day, check if we already counted it
  IF v_is_perfect THEN
    -- Check if this date was already counted as perfect
    SELECT EXISTS(
      SELECT 1 FROM user_profile
      WHERE user_id = NEW.user_id
        AND perfect_days_count > 0
    ) INTO v_was_perfect;
    
    -- Increment counter if this is a new perfect day
    -- Note: We use a separate tracking table to avoid double-counting
    INSERT INTO perfect_day_log (user_id, perfect_date)
    VALUES (NEW.user_id, NEW.completion_date)
    ON CONFLICT (user_id, perfect_date) DO NOTHING;
    
    -- Update counter based on distinct dates in log
    UPDATE user_profile
    SET perfect_days_count = (
      SELECT COUNT(DISTINCT perfect_date)
      FROM perfect_day_log
      WHERE user_id = NEW.user_id
    )
    WHERE user_id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create perfect_day_log table to track which dates were perfect
CREATE TABLE IF NOT EXISTS perfect_day_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  perfect_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, perfect_date)
);

-- Create index
CREATE INDEX idx_perfect_day_log_user_date 
ON perfect_day_log(user_id, perfect_date DESC);

-- Enable RLS
ALTER TABLE perfect_day_log ENABLE ROW LEVEL SECURITY;

-- RLS policy
CREATE POLICY "perfect_day_log_own" 
ON perfect_day_log FOR ALL 
USING (user_id = auth.uid());

-- Create trigger on habit_completion
DROP TRIGGER IF EXISTS trigger_update_perfect_days ON habit_completion;
CREATE TRIGGER trigger_update_perfect_days
AFTER INSERT ON habit_completion
FOR EACH ROW
EXECUTE FUNCTION update_perfect_days_count();

-- Grant permissions
GRANT EXECUTE ON FUNCTION is_perfect_day(UUID, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION is_perfect_day(UUID, DATE) TO service_role;
GRANT EXECUTE ON FUNCTION update_perfect_days_count() TO authenticated;
GRANT EXECUTE ON FUNCTION update_perfect_days_count() TO service_role;

-- Backfill perfect days for existing users
-- This calculates perfect days from existing completion data
DO $$
DECLARE
  v_user RECORD;
  v_date RECORD;
BEGIN
  -- For each user
  FOR v_user IN 
    SELECT DISTINCT user_id FROM habit
    WHERE is_active = true AND is_deleted = false
  LOOP
    -- For each date they have completions
    FOR v_date IN
      SELECT DISTINCT completion_date
      FROM habit_completion
      WHERE user_id = v_user.user_id
      ORDER BY completion_date
    LOOP
      -- Check if it was a perfect day
      IF is_perfect_day(v_user.user_id, v_date.completion_date) THEN
        -- Insert into log
        INSERT INTO perfect_day_log (user_id, perfect_date)
        VALUES (v_user.user_id, v_date.completion_date)
        ON CONFLICT (user_id, perfect_date) DO NOTHING;
      END IF;
    END LOOP;
    
    -- Update counter
    UPDATE user_profile
    SET perfect_days_count = (
      SELECT COUNT(DISTINCT perfect_date)
      FROM perfect_day_log
      WHERE user_id = v_user.user_id
    )
    WHERE user_id = v_user.user_id;
  END LOOP;
END $$;

-- Add comments
COMMENT ON TABLE perfect_day_log IS 
'Tracks dates when user completed all active habits (perfect days). Used to efficiently calculate perfect_days_count.';

COMMENT ON COLUMN user_profile.perfect_days_count IS 
'Pre-calculated count of perfect days (days when all active habits were completed). Updated by trigger.';

COMMENT ON FUNCTION is_perfect_day IS 
'Checks if a given date is a perfect day for a user (all active habits completed).';

COMMENT ON FUNCTION update_perfect_days_count IS 
'Trigger function that updates perfect_days_count when habits are completed.';
