-- ============================================
-- Habit Completion Race Condition Fix
-- Migration: 044_habit_completion_unique.sql
-- Date: January 10, 2026
-- 
-- Adds unique constraint to prevent duplicate completions
-- for the same habit on the same day by the same user
-- ============================================

-- First, clean up any existing duplicates (keep the first one)
WITH duplicates AS (
  SELECT id, ROW_NUMBER() OVER (
    PARTITION BY user_id, habit_id, completion_date 
    ORDER BY completed_at ASC
  ) as rn
  FROM habit_completion
)
DELETE FROM habit_completion 
WHERE id IN (SELECT id FROM duplicates WHERE rn > 1);

-- Add unique constraint to prevent race conditions
-- This ensures only one completion per user per habit per day
-- Note: user_id is included for RLS policy optimization
ALTER TABLE habit_completion 
ADD CONSTRAINT unique_habit_completion_per_day 
UNIQUE (user_id, habit_id, completion_date);

-- Create index to support the constraint and upsert operations
CREATE INDEX IF NOT EXISTS idx_habit_completion_unique_check 
ON habit_completion(habit_id, completion_date);

-- Comment explaining the constraint
COMMENT ON CONSTRAINT unique_habit_completion_per_day ON habit_completion IS 
'Prevents duplicate completions for the same habit on the same day. 
This fixes the race condition where rapid double-clicks could create duplicate XP/coins.';
