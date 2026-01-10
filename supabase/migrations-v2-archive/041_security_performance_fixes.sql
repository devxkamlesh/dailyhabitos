-- =============================================
-- 041: Security & Performance Fixes (Consolidated)
-- Combines fixes from migrations 037-040 into a single clean migration
-- Created: January 2026
-- =============================================

-- =============================================
-- PART 1: Rate Limit RLS Fix (from 037)
-- Allow public access to rate_limit_bucket for distributed rate limiting
-- =============================================

-- Drop existing restrictive policy
DROP POLICY IF EXISTS "rate_limit_service" ON rate_limit_bucket;
DROP POLICY IF EXISTS "rate_limit_read" ON rate_limit_bucket;
DROP POLICY IF EXISTS "rate_limit_insert" ON rate_limit_bucket;
DROP POLICY IF EXISTS "rate_limit_update" ON rate_limit_bucket;

-- Create policies that allow rate limiting to work with anon key
CREATE POLICY "rate_limit_read" ON rate_limit_bucket 
  FOR SELECT USING (true);

CREATE POLICY "rate_limit_insert" ON rate_limit_bucket 
  FOR INSERT WITH CHECK (true);

CREATE POLICY "rate_limit_update" ON rate_limit_bucket 
  FOR UPDATE USING (true);

COMMENT ON TABLE rate_limit_bucket IS 
  'Distributed rate limiting storage. Public RLS policies are intentional - 
   rate limit keys are anonymized and no sensitive data is stored.';

-- =============================================
-- PART 2: Performance Indexes (from 038)
-- Add indexes for frequently queried columns
-- =============================================

-- Habit Completion
CREATE INDEX IF NOT EXISTS idx_habit_completion_user_date 
  ON habit_completion(user_id, completion_date DESC);
CREATE INDEX IF NOT EXISTS idx_habit_completion_habit_date 
  ON habit_completion(habit_id, completion_date DESC);
CREATE INDEX IF NOT EXISTS idx_habit_completion_date 
  ON habit_completion(completion_date DESC);

-- Habit Streak
CREATE INDEX IF NOT EXISTS idx_habit_streak_user 
  ON habit_streak(user_id);
CREATE INDEX IF NOT EXISTS idx_habit_streak_current 
  ON habit_streak(current_streak DESC);

-- Friendship
CREATE INDEX IF NOT EXISTS idx_friendship_user_status 
  ON friendship(user_id, status);
CREATE INDEX IF NOT EXISTS idx_friendship_friend_status 
  ON friendship(friend_id, status);

-- Notification
CREATE INDEX IF NOT EXISTS idx_notification_user_read 
  ON notification(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notification_queue_status 
  ON notification_queue(status, scheduled_at);

-- Reward Balance (leaderboard)
CREATE INDEX IF NOT EXISTS idx_reward_balance_xp 
  ON reward_balance(total_xp DESC);
CREATE INDEX IF NOT EXISTS idx_reward_balance_level 
  ON reward_balance(level DESC);

-- User Subscription
CREATE INDEX IF NOT EXISTS idx_user_subscription_status 
  ON user_subscription(user_id, status);
CREATE INDEX IF NOT EXISTS idx_user_subscription_expires 
  ON user_subscription(status, expires_at) WHERE status = 'active';

-- Payment Order
CREATE INDEX IF NOT EXISTS idx_payment_order_provider 
  ON payment_order(provider_order_id);
CREATE INDEX IF NOT EXISTS idx_payment_order_user 
  ON payment_order(user_id, created_at DESC);

-- Focus Session
CREATE INDEX IF NOT EXISTS idx_focus_session_user_date 
  ON focus_session(user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_focus_session_active 
  ON focus_session(user_id, status) WHERE status = 'active';

-- Journal Entry
CREATE INDEX IF NOT EXISTS idx_journal_entry_user_date 
  ON journal_entry(user_id, entry_date DESC);

-- API Logs
CREATE INDEX IF NOT EXISTS idx_api_logs_created 
  ON api_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_logs_user 
  ON api_logs(user_id, created_at DESC) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_api_logs_errors 
  ON api_logs(status_code, created_at DESC) WHERE status_code >= 400;

-- Rate Limit Bucket
CREATE INDEX IF NOT EXISTS idx_rate_limit_bucket_expires 
  ON rate_limit_bucket(expires_at);

-- User Achievement
CREATE INDEX IF NOT EXISTS idx_user_achievement_user 
  ON user_achievement(user_id, earned_at DESC);

-- =============================================
-- PART 3: Featured Badges Support (from 040)
-- Add is_featured and display_order columns
-- =============================================

-- Add columns for featured badges (safe - IF NOT EXISTS)
ALTER TABLE user_achievement 
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Index for featured badges queries
CREATE INDEX IF NOT EXISTS idx_user_achievement_featured 
  ON user_achievement(user_id, is_featured) WHERE is_featured = TRUE;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS enforce_featured_badge_limit ON user_achievement;
DROP FUNCTION IF EXISTS check_featured_badge_limit();

-- Function to enforce max 3 featured badges per user
CREATE OR REPLACE FUNCTION check_featured_badge_limit()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_featured = TRUE THEN
    IF (
      SELECT COUNT(*) FROM user_achievement 
      WHERE user_id = NEW.user_id 
        AND is_featured = TRUE 
        AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) >= 3 THEN
      RAISE EXCEPTION 'Maximum 3 featured badges allowed per user';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to enforce the limit
CREATE TRIGGER enforce_featured_badge_limit
  BEFORE INSERT OR UPDATE ON user_achievement
  FOR EACH ROW EXECUTE FUNCTION check_featured_badge_limit();

-- Drop existing function if exists
DROP FUNCTION IF EXISTS set_featured_badges(UUID, TEXT[]);

-- Function to set featured badges (atomic operation)
CREATE OR REPLACE FUNCTION set_featured_badges(
  p_user_id UUID,
  p_badge_keys TEXT[]
)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  achievement_key VARCHAR(100),
  is_featured BOOLEAN,
  display_order INTEGER,
  earned_at TIMESTAMPTZ
) AS $$
BEGIN
  IF array_length(p_badge_keys, 1) > 3 THEN
    RAISE EXCEPTION 'Maximum 3 featured badges allowed';
  END IF;

  -- Unfeature all current featured badges
  UPDATE user_achievement ua
  SET is_featured = FALSE, display_order = 0
  WHERE ua.user_id = p_user_id AND ua.is_featured = TRUE;

  -- Set new featured badges with display order
  IF p_badge_keys IS NOT NULL AND array_length(p_badge_keys, 1) > 0 THEN
    FOR i IN 1..array_length(p_badge_keys, 1) LOOP
      UPDATE user_achievement ua
      SET is_featured = TRUE, display_order = i
      WHERE ua.user_id = p_user_id AND ua.achievement_key = p_badge_keys[i];
    END LOOP;
  END IF;

  RETURN QUERY
  SELECT ua.id, ua.user_id, ua.achievement_key, ua.is_featured, ua.display_order, ua.earned_at
  FROM user_achievement ua
  WHERE ua.user_id = p_user_id AND ua.is_featured = TRUE
  ORDER BY ua.display_order;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION set_featured_badges(UUID, TEXT[]) TO authenticated;

-- =============================================
-- PART 4: Get User Badges V2 Function (from 039)
-- Updated to use is_featured column
-- =============================================

DROP FUNCTION IF EXISTS get_user_badges(UUID);

CREATE OR REPLACE FUNCTION get_user_badges(p_user_id UUID)
RETURNS TABLE (
  id UUID,
  name VARCHAR(100),
  description TEXT,
  icon VARCHAR(50),
  rarity VARCHAR(20),
  category VARCHAR(30),
  requirement_type VARCHAR(50),
  requirement_value INTEGER,
  xp_reward INTEGER,
  coin_reward INTEGER,
  ap_reward INTEGER,
  is_time_limited BOOLEAN,
  is_purchasable BOOLEAN,
  coin_price INTEGER,
  sort_order INTEGER,
  is_earned BOOLEAN,
  is_owned BOOLEAN,
  earned_at TIMESTAMPTZ,
  is_featured BOOLEAN,
  progress INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ad.id,
    ad.name::VARCHAR(100),
    ad.description::TEXT,
    COALESCE(ad.icon, '')::VARCHAR(50),
    COALESCE(ad.rarity, 'common')::VARCHAR(20),
    ad.category::VARCHAR(30),
    COALESCE((ad.criteria->>'type')::VARCHAR(50), ad.category::VARCHAR(50)) as requirement_type,
    COALESCE((ad.criteria->>'value')::INTEGER, 0) as requirement_value,
    COALESCE(ad.xp_reward, 0)::INTEGER,
    COALESCE(ad.coin_reward, 0)::INTEGER,
    0::INTEGER as ap_reward,
    false as is_time_limited,
    COALESCE(ad.is_purchasable, false) as is_purchasable,
    COALESCE(ad.coin_price, 0)::INTEGER as coin_price,
    COALESCE(ad.sort_order, 0)::INTEGER,
    CASE WHEN ua.id IS NOT NULL THEN true ELSE false END as is_earned,
    CASE WHEN ua.id IS NOT NULL THEN true ELSE false END as is_owned,
    ua.earned_at,
    COALESCE(ua.is_featured, false) as is_featured,
    CASE 
      WHEN ua.id IS NOT NULL THEN 100
      WHEN ad.category = 'streak' THEN 
        LEAST(100, COALESCE(
          (SELECT GREATEST(MAX(current_streak), 0) * 100 / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, 1), 0)
           FROM habit_streak WHERE habit_streak.user_id = p_user_id), 0
        ))
      WHEN ad.category = 'level' THEN 
        LEAST(100, COALESCE(
          (SELECT COALESCE(level, 1) * 100 / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, 1), 0)
           FROM reward_balance WHERE reward_balance.user_id = p_user_id), 0
        ))
      WHEN ad.category = 'completion' THEN 
        LEAST(100, COALESCE(
          (SELECT COUNT(*) * 100 / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, 1), 0)
           FROM habit_completion WHERE habit_completion.user_id = p_user_id), 0
        ))
      WHEN ad.category = 'social' THEN 
        LEAST(100, COALESCE(
          (SELECT COUNT(*) * 100 / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, 1), 0)
           FROM friendship WHERE friendship.user_id = p_user_id AND status = 'accepted'), 0
        ))
      WHEN ad.category = 'focus' THEN 
        LEAST(100, COALESCE(
          (SELECT COUNT(*) * 100 / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, 1), 0)
           FROM focus_session WHERE focus_session.user_id = p_user_id AND status = 'completed'), 0
        ))
      ELSE 0
    END::INTEGER as progress
  FROM achievement_definition ad
  LEFT JOIN user_achievement ua ON ad.key = ua.achievement_key AND ua.user_id = p_user_id
  WHERE ad.is_active = true
  ORDER BY 
    CASE ad.rarity 
      WHEN 'legendary' THEN 1 
      WHEN 'epic' THEN 2 
      WHEN 'rare' THEN 3 
      ELSE 4 
    END,
    COALESCE(ad.sort_order, 999),
    ad.name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_user_badges(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_badges(UUID) TO service_role;

-- =============================================
-- PART 5: Security Audit Log Table
-- For tracking security events
-- =============================================

CREATE TABLE IF NOT EXISTS security_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type VARCHAR(50) NOT NULL,
  action VARCHAR(100) NOT NULL,
  user_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  success BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_security_audit_log_user 
  ON security_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_security_audit_log_type 
  ON security_audit_log(event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_audit_log_created 
  ON security_audit_log(created_at DESC);

-- RLS for security audit log (admin only via service role)
ALTER TABLE security_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "security_audit_service_only" ON security_audit_log 
  FOR ALL USING (false);

COMMENT ON TABLE security_audit_log IS 
  'Security event audit log. Access via service role only.';

-- =============================================
-- Done! Run ANALYZE to update statistics
-- =============================================
-- ANALYZE habit_completion;
-- ANALYZE habit_streak;
-- ANALYZE friendship;
-- ANALYZE notification;
-- ANALYZE reward_balance;
-- ANALYZE user_subscription;
-- ANALYZE payment_order;
-- ANALYZE focus_session;
-- ANALYZE journal_entry;
-- ANALYZE api_logs;
-- ANALYZE user_achievement;
