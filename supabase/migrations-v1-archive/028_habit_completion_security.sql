-- =============================================
-- 028: Habit Completion Security Fixes
-- Prevents race conditions and double XP exploits
-- =============================================

-- Add unique constraint on focus_session_id to prevent same session being used twice
-- This prevents race conditions where two requests try to claim the same focus session
ALTER TABLE habit_logs 
ADD CONSTRAINT unique_focus_session_per_log 
UNIQUE (focus_session_id) 
WHERE focus_session_id IS NOT NULL;

-- Add index for faster focus session lookups
CREATE INDEX IF NOT EXISTS idx_habit_logs_focus_session 
ON habit_logs(focus_session_id) 
WHERE focus_session_id IS NOT NULL;

-- Add unique constraint on habit_id + date to prevent duplicate completions
-- This is a backup to the application-level idempotency check
-- Note: This may already exist from onConflict: 'habit_id,date' in the upsert
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'habit_logs_habit_id_date_key'
  ) THEN
    ALTER TABLE habit_logs 
    ADD CONSTRAINT habit_logs_habit_id_date_key 
    UNIQUE (habit_id, date);
  END IF;
END $$;

-- Create function for atomic habit completion with race condition protection
CREATE OR REPLACE FUNCTION complete_habit_atomic(
  p_user_id UUID,
  p_habit_id UUID,
  p_date DATE,
  p_completed BOOLEAN,
  p_value INTEGER DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_mood TEXT DEFAULT NULL,
  p_source TEXT DEFAULT 'manual',
  p_focus_session_id UUID DEFAULT NULL,
  p_xp_earned INTEGER DEFAULT 0,
  p_coins_earned INTEGER DEFAULT 0,
  p_streak_bonus INTEGER DEFAULT 0
)
RETURNS TABLE (
  log_id UUID,
  already_completed BOOLEAN,
  xp_awarded INTEGER,
  coins_awarded INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_existing_log_id UUID;
  v_existing_xp INTEGER;
  v_log_id UUID;
BEGIN
  -- Check if already completed today with XP (idempotency)
  SELECT id, xp_earned INTO v_existing_log_id, v_existing_xp
  FROM habit_logs
  WHERE habit_id = p_habit_id 
    AND user_id = p_user_id 
    AND date = p_date
    AND completed = true
    AND xp_earned > 0
  FOR UPDATE; -- Lock the row to prevent race conditions
  
  IF v_existing_log_id IS NOT NULL THEN
    -- Already completed with XP, return without awarding more
    RETURN QUERY SELECT v_existing_log_id, true, 0, 0;
    RETURN;
  END IF;
  
  -- Insert or update the habit log
  INSERT INTO habit_logs (
    user_id, habit_id, date, completed, value, notes, mood,
    completion_source, focus_session_id, xp_earned, coins_earned, streak_bonus,
    completed_at
  )
  VALUES (
    p_user_id, p_habit_id, p_date, p_completed, p_value, p_notes, p_mood,
    p_source, p_focus_session_id, p_xp_earned, p_coins_earned, p_streak_bonus,
    CASE WHEN p_completed THEN NOW() ELSE NULL END
  )
  ON CONFLICT (habit_id, date) DO UPDATE SET
    completed = EXCLUDED.completed,
    value = EXCLUDED.value,
    notes = EXCLUDED.notes,
    mood = EXCLUDED.mood,
    completion_source = EXCLUDED.completion_source,
    focus_session_id = COALESCE(habit_logs.focus_session_id, EXCLUDED.focus_session_id),
    xp_earned = CASE 
      WHEN habit_logs.xp_earned > 0 THEN habit_logs.xp_earned -- Don't overwrite existing XP
      ELSE EXCLUDED.xp_earned 
    END,
    coins_earned = CASE 
      WHEN habit_logs.coins_earned > 0 THEN habit_logs.coins_earned
      ELSE EXCLUDED.coins_earned 
    END,
    streak_bonus = EXCLUDED.streak_bonus,
    completed_at = CASE WHEN EXCLUDED.completed THEN NOW() ELSE NULL END,
    updated_at = NOW()
  RETURNING id INTO v_log_id;
  
  -- Award XP and coins if this is a new completion
  IF p_xp_earned > 0 OR p_coins_earned > 0 THEN
    UPDATE user_rewards SET
      xp = xp + p_xp_earned,
      total_xp = total_xp + p_xp_earned,
      coins = coins + p_coins_earned,
      updated_at = NOW()
    WHERE user_id = p_user_id;
  END IF;
  
  RETURN QUERY SELECT v_log_id, false, p_xp_earned, p_coins_earned;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION complete_habit_atomic TO authenticated;
GRANT EXECUTE ON FUNCTION complete_habit_atomic TO service_role;
