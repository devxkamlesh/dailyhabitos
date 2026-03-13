-- =============================================
-- MIGRATION: Atomic Streak Update Function
-- Version: 023
-- Date: 2026-01-23
-- Purpose: Fix race condition in streak calculation
-- =============================================

-- Drop function if exists
DROP FUNCTION IF EXISTS update_habit_streak_atomic(UUID, UUID, DATE);

-- Create atomic streak update function
-- This prevents race conditions by using row-level locking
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
BEGIN
  -- Calculate yesterday's date
  v_yesterday := p_completion_date - INTERVAL '1 day';
  
  -- Get current streak with row lock (prevents concurrent updates)
  SELECT current_streak, longest_streak, last_completion_date
  INTO v_current_streak, v_longest, v_last_date
  FROM habit_streak
  WHERE habit_id = p_habit_id
  FOR UPDATE;
  
  -- If no streak record exists, create initial values
  IF NOT FOUND THEN
    v_current_streak := 0;
    v_longest := 0;
    v_last_date := NULL;
  END IF;
  
  -- Calculate new streak based on last completion date
  IF v_last_date = v_yesterday THEN
    -- Continue streak (completed yesterday)
    v_new_streak := COALESCE(v_current_streak, 0) + 1;
  ELSIF v_last_date = p_completion_date THEN
    -- Already completed today, keep same streak
    v_new_streak := COALESCE(v_current_streak, 0);
  ELSE
    -- Gap detected, reset to 1
    v_new_streak := 1;
  END IF;
  
  -- Update longest streak if new record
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
  
  -- Return results
  RETURN QUERY SELECT v_new_streak, v_longest, v_is_new_record;
END;
$$ LANGUAGE plpgsql;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION update_habit_streak_atomic(UUID, UUID, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION update_habit_streak_atomic(UUID, UUID, DATE) TO service_role;

-- Add comment
COMMENT ON FUNCTION update_habit_streak_atomic IS 
'Atomically updates habit streak with row-level locking to prevent race conditions. Returns new streak, longest streak, and whether it is a new record.';
