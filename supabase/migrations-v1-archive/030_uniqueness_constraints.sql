-- =============================================
-- 030: Uniqueness Constraints
-- Add missing uniqueness constraints for data integrity
-- =============================================

-- Focus Sessions: Only one active (incomplete) session per user
-- This prevents multiple simultaneous focus sessions
CREATE UNIQUE INDEX IF NOT EXISTS idx_focus_sessions_one_active_per_user 
ON focus_sessions (user_id) 
WHERE completed_at IS NULL;

-- Add abandoned column if not exists (for tracking abandoned sessions)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'focus_sessions' AND column_name = 'abandoned'
  ) THEN
    ALTER TABLE focus_sessions ADD COLUMN abandoned BOOLEAN DEFAULT false;
  END IF;
END $$;

-- Habit logs: Ensure focus_session_id is unique (one completion per focus session)
-- This prevents double-claiming XP from the same focus session
-- Note: This index already exists in 004_habits.sql but adding IF NOT EXISTS for safety
CREATE UNIQUE INDEX IF NOT EXISTS idx_habit_logs_unique_focus_session 
ON habit_logs (focus_session_id) 
WHERE focus_session_id IS NOT NULL;

-- Orders: Ensure order_id is unique (Razorpay order IDs)
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_unique_order_id 
ON orders (order_id);

-- User plans: Only one active plan per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_plans_one_active_per_user 
ON user_plans (user_id) 
WHERE status = 'active';

-- Deletion requests: Only one pending deletion per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_deletion_requests_one_pending_per_user 
ON deletion_requests (user_id) 
WHERE status = 'pending';

-- Add notification types for plan expiry
DO $$
BEGIN
  -- Check if the constraint exists and drop it to recreate with new values
  IF EXISTS (
    SELECT 1 FROM information_schema.check_constraints 
    WHERE constraint_name = 'notifications_type_check'
  ) THEN
    ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
  END IF;
  
  -- Add updated constraint with expiry notification types
  ALTER TABLE notifications ADD CONSTRAINT notifications_type_check 
  CHECK (type IN (
    'habit_reminder', 'streak_warning', 'friend_request', 'achievement', 
    'level_up', 'system', 'expiry_7_days', 'expiry_3_days', 'expiry_1_day', 'expiry_today'
  ));
EXCEPTION
  WHEN others THEN
    -- Constraint might not exist or have different name, ignore
    NULL;
END $$;

-- Comment for documentation
COMMENT ON INDEX idx_focus_sessions_one_active_per_user IS 'Ensures only one active focus session per user at a time';
COMMENT ON INDEX idx_orders_unique_order_id IS 'Ensures Razorpay order IDs are unique';
