-- =============================================
-- 018: Leaderboard RLS Policies
-- Adds policies to allow reading reward_balance for leaderboard
-- =============================================

-- =============================================
-- OPTION 1: Add RLS policy for leaderboard (RECOMMENDED)
-- This allows reading other users' reward_balance if they opted into leaderboard
-- =============================================

-- Drop existing restrictive policy
DROP POLICY IF EXISTS "balance_read_own" ON reward_balance;

-- Create new policies for reward_balance
-- Policy 1: Users can always read their own balance
CREATE POLICY "balance_read_own" ON reward_balance 
  FOR SELECT 
  USING (user_id = auth.uid());

-- Policy 2: Anyone can read balances for leaderboard (users who opted in)
-- This checks if the user has show_on_leaderboard = true in user_profile
CREATE POLICY "balance_read_leaderboard" ON reward_balance 
  FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM user_profile 
      WHERE user_profile.user_id = reward_balance.user_id 
      AND user_profile.show_on_leaderboard = true
    )
  );

-- =============================================
-- Add index for leaderboard queries (performance)
-- =============================================
CREATE INDEX IF NOT EXISTS idx_reward_balance_total_xp ON reward_balance(total_xp DESC);
CREATE INDEX IF NOT EXISTS idx_reward_balance_level ON reward_balance(level DESC);

-- =============================================
-- Add policy for habit_streak (for leaderboard streak display)
-- =============================================
DROP POLICY IF EXISTS "streak_read_own" ON habit_streak;

-- Users can read their own streaks
CREATE POLICY "streak_read_own" ON habit_streak 
  FOR SELECT 
  USING (user_id = auth.uid());

-- Anyone can read streaks for leaderboard users
CREATE POLICY "streak_read_leaderboard" ON habit_streak 
  FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM user_profile 
      WHERE user_profile.user_id = habit_streak.user_id 
      AND user_profile.show_on_leaderboard = true
    )
  );

-- =============================================
-- VERIFICATION QUERIES (run these to test)
-- =============================================

-- Check if policies are created:
-- SELECT * FROM pg_policies WHERE tablename = 'reward_balance';
-- SELECT * FROM pg_policies WHERE tablename = 'habit_streak';

-- Test leaderboard query (should return users with show_on_leaderboard = true):
-- SELECT rb.user_id, rb.total_xp, rb.level, up.display_name
-- FROM reward_balance rb
-- JOIN user_profile up ON up.user_id = rb.user_id
-- WHERE up.show_on_leaderboard = true
-- ORDER BY rb.total_xp DESC
-- LIMIT 10;
