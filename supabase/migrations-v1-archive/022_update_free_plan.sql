-- =============================================
-- 022: Update Free Plan Limits
-- Increase free plan habits from 5 to 12
-- =============================================

-- Update free plan limits
UPDATE plan_limits
SET 
  max_habits = 12,              -- Increased from 5 to 12
  max_categories = 5,           -- Increased from 3 to 5
  max_focus_sessions_daily = 5, -- Increased from 3 to 5
  max_friends = 10,             -- Increased from 5 to 10
  history_retention_days = 90,  -- Increased from 30 to 90 days
  has_analytics_weekly = true,  -- Enable weekly analytics for free
  has_habit_notes = true,       -- Enable habit notes for free
  has_leaderboard_participate = true  -- Enable leaderboard participation
WHERE plan_type = 'free';

-- Also update Pro plan to maintain differentiation
UPDATE plan_limits
SET 
  max_habits = 50,              -- Increased from 30 to 50
  max_categories = 10,          -- Increased from 5 to 10
  max_friends = 100,            -- Increased from 50 to 100
  max_streak_freezes_monthly = 14  -- Increased from 7 to 14 (2 weeks)
WHERE plan_type = 'pro';
