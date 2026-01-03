-- =============================================
-- 018: Plans & Subscription System
-- user_plans, plan_limits, monthly_usage
-- Based on PLANS_COMPARISON.md
-- =============================================

-- User Plans Table (tracks user's current subscription)
CREATE TABLE user_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  -- Plan Info
  plan_type VARCHAR(20) NOT NULL DEFAULT 'free' CHECK (plan_type IN ('free', 'pro', 'premium')),
  billing_cycle VARCHAR(20) DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'yearly')),
  
  -- Pricing (in paisa for INR, cents for USD)
  price_paid INTEGER DEFAULT 0,
  currency VARCHAR(3) DEFAULT 'INR',
  
  -- Status
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired', 'trial')),
  
  -- Dates
  started_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  
  -- Trial
  is_trial BOOLEAN DEFAULT false,
  trial_ends_at TIMESTAMPTZ,
  
  -- Cancellation
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  
  -- Auto-renewal
  auto_renew BOOLEAN DEFAULT true,
  
  -- Payment Provider
  payment_provider VARCHAR(20) CHECK (payment_provider IN ('razorpay', 'stripe', 'manual')),
  subscription_id VARCHAR(100),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id)
);

-- Plan Limits Table (defines limits for each plan)
CREATE TABLE plan_limits (
  plan_type VARCHAR(20) PRIMARY KEY,
  
  -- Habit Limits
  max_habits INTEGER NOT NULL,
  max_categories INTEGER NOT NULL,
  max_tags_per_habit INTEGER NOT NULL,
  
  -- Focus Limits
  max_focus_sessions_daily INTEGER NOT NULL,
  focus_session_max_minutes INTEGER NOT NULL DEFAULT 25,
  
  -- Streak Limits
  max_streak_freezes_monthly INTEGER NOT NULL,
  has_streak_recovery BOOLEAN NOT NULL DEFAULT false,
  
  -- Social Limits
  max_friends INTEGER NOT NULL,
  
  -- Reminder Limits
  max_reminders_per_habit INTEGER NOT NULL,
  
  -- Storage Limits
  history_retention_days INTEGER NOT NULL,
  max_journal_entries_monthly INTEGER NOT NULL,
  
  -- Multipliers
  xp_multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.0,
  coin_multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.0,
  daily_bonus_xp INTEGER NOT NULL DEFAULT 0,
  focus_coins_bonus INTEGER NOT NULL DEFAULT 0,
  
  -- Feature Flags
  has_ads BOOLEAN NOT NULL DEFAULT true,
  has_analytics_weekly BOOLEAN NOT NULL DEFAULT false,
  has_analytics_monthly BOOLEAN NOT NULL DEFAULT false,
  has_analytics_yearly BOOLEAN NOT NULL DEFAULT false,
  has_focus_habits BOOLEAN NOT NULL DEFAULT false,
  has_custom_themes BOOLEAN NOT NULL DEFAULT false,
  has_custom_icons BOOLEAN NOT NULL DEFAULT false,
  has_habit_notes BOOLEAN NOT NULL DEFAULT false,
  has_habit_archive BOOLEAN NOT NULL DEFAULT false,
  has_export_csv BOOLEAN NOT NULL DEFAULT false,
  has_export_json BOOLEAN NOT NULL DEFAULT false,
  has_public_profile BOOLEAN NOT NULL DEFAULT false,
  has_leaderboard_participate BOOLEAN NOT NULL DEFAULT false,
  has_email_support BOOLEAN NOT NULL DEFAULT false,
  has_priority_support BOOLEAN NOT NULL DEFAULT false,
  
  -- Shop
  shop_discount_percent INTEGER NOT NULL DEFAULT 0,
  
  -- Level Cap
  level_cap INTEGER NOT NULL DEFAULT 50,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Monthly Usage Tracking (for enforcing limits)
CREATE TABLE monthly_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  month DATE NOT NULL, -- First day of month (e.g., 2025-12-01)
  
  -- Usage Counters
  focus_sessions_count INTEGER DEFAULT 0,
  streak_freezes_used INTEGER DEFAULT 0,
  journal_entries_created INTEGER DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, month)
);

-- Indexes
CREATE INDEX idx_user_plans_user ON user_plans(user_id);
CREATE INDEX idx_user_plans_status ON user_plans(status);
CREATE INDEX idx_user_plans_expires ON user_plans(expires_at) WHERE expires_at IS NOT NULL;
CREATE INDEX idx_monthly_usage_user_month ON monthly_usage(user_id, month);

-- RLS
ALTER TABLE user_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE plan_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own plan" ON user_plans FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Plan limits public read" ON plan_limits FOR SELECT USING (true);
CREATE POLICY "Users can view own usage" ON monthly_usage FOR SELECT USING (auth.uid() = user_id);

-- Insert Plan Limits based on PLANS_COMPARISON.md
INSERT INTO plan_limits (
  plan_type,
  max_habits, max_categories, max_tags_per_habit,
  max_focus_sessions_daily, focus_session_max_minutes,
  max_streak_freezes_monthly, has_streak_recovery,
  max_friends, max_reminders_per_habit,
  history_retention_days, max_journal_entries_monthly,
  xp_multiplier, coin_multiplier, daily_bonus_xp, focus_coins_bonus,
  has_ads, has_analytics_weekly, has_analytics_monthly, has_analytics_yearly,
  has_focus_habits, has_custom_themes, has_custom_icons,
  has_habit_notes, has_habit_archive,
  has_export_csv, has_export_json, has_public_profile, has_leaderboard_participate,
  has_email_support, has_priority_support,
  shop_discount_percent, level_cap
) VALUES
-- FREE PLAN
(
  'free',
  5, 3, 0,           -- habits: 5, categories: 3, tags: 0
  3, 25,             -- focus: 3/day, 25 min max
  0, false,          -- streak freeze: 0, no recovery
  5, 1,              -- friends: 5, reminders: 1/habit
  30, 0,             -- history: 30 days, journal: 0
  1.0, 1.0, 0, 0,    -- multipliers: 1x, no bonus
  true, false, false, false,  -- has ads, no analytics
  true, false, false,         -- focus habits enabled, no themes, icons
  false, false,               -- no notes, archive
  false, false, true, false,  -- no export, public profile enabled, view-only leaderboard
  false, false,               -- no email/priority support
  0, 50                       -- 0% discount, level cap 50
),
-- PRO PLAN (₹99/mo)
(
  'pro',
  30, 5, 5,          -- habits: 30, categories: 5, tags: 5/habit
  -1, 120,           -- focus: unlimited, 120 min max
  7, false,          -- streak freeze: 7/month (7 days), no recovery
  50, 3,             -- friends: 50, reminders: 3/habit
  365, 100,          -- history: 1 year, journal: 100/month
  1.1, 1.1, 50, 3,   -- multipliers: 1.1x XP & coins, +50 XP, +3 coins
  false, true, true, false,   -- no ads, weekly+monthly analytics
  true, true, true,           -- focus habits, themes, icons
  true, true,                 -- notes, archive
  true, false, true, true,    -- CSV export, public profile, leaderboard
  true, false,                -- email support, no priority
  10, 100                     -- 10% discount, level cap 100
),
-- PREMIUM PLAN (₹199/mo)
(
  'premium',
  -1, -1, -1,        -- unlimited habits, categories, tags
  -1, 180,           -- focus: unlimited, 180 min max
  30, true,          -- streak freeze: 30/month (1 month), with recovery
  -1, -1,            -- unlimited friends, reminders
  -1, -1,            -- unlimited history, journal
  1.3, 1.3, 100, 5,  -- multipliers: 1.3x XP & coins, +100 XP, +5 coins
  false, true, true, true,    -- no ads, all analytics
  true, true, true,           -- all features
  true, true,                 -- notes, archive
  true, true, true, true,     -- all export, public profile, leaderboard
  true, true,                 -- email + priority support
  25, -1                      -- 25% discount, unlimited level
);
-- Note: -1 means unlimited

-- Auto-create user_plan on profile creation
CREATE OR REPLACE FUNCTION create_user_plan()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_plans (user_id, plan_type, status, started_at)
  VALUES (NEW.id, 'free', 'active', NOW())
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_created_plan
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION create_user_plan();

-- Function to get user's plan with limits
CREATE OR REPLACE FUNCTION get_user_plan_with_limits(p_user_id UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'plan', up.plan_type,
    'status', up.status,
    'expires_at', up.expires_at,
    'is_trial', up.is_trial,
    'limits', row_to_json(pl.*)
  ) INTO result
  FROM user_plans up
  JOIN plan_limits pl ON pl.plan_type = up.plan_type
  WHERE up.user_id = p_user_id;
  
  -- If no plan exists, return free plan
  IF result IS NULL THEN
    SELECT json_build_object(
      'plan', 'free',
      'status', 'active',
      'expires_at', NULL,
      'is_trial', false,
      'limits', row_to_json(pl.*)
    ) INTO result
    FROM plan_limits pl
    WHERE pl.plan_type = 'free';
  END IF;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user can perform action based on plan limits
CREATE OR REPLACE FUNCTION check_plan_limit(
  p_user_id UUID,
  p_limit_type VARCHAR(50),
  p_current_count INTEGER DEFAULT 0
)
RETURNS JSON AS $$
DECLARE
  v_plan_type VARCHAR(20);
  v_limit INTEGER;
  v_allowed BOOLEAN;
BEGIN
  -- Get user's plan
  SELECT COALESCE(up.plan_type, 'free') INTO v_plan_type
  FROM user_plans up WHERE up.user_id = p_user_id;
  
  IF v_plan_type IS NULL THEN v_plan_type := 'free'; END IF;
  
  -- Get the specific limit
  EXECUTE format('SELECT %I FROM plan_limits WHERE plan_type = $1', p_limit_type)
  INTO v_limit USING v_plan_type;
  
  -- -1 means unlimited
  IF v_limit = -1 THEN
    RETURN json_build_object('allowed', true, 'limit', -1, 'current', p_current_count, 'plan', v_plan_type);
  END IF;
  
  v_allowed := p_current_count < v_limit;
  
  RETURN json_build_object(
    'allowed', v_allowed,
    'limit', v_limit,
    'current', p_current_count,
    'plan', v_plan_type,
    'upgrade_required', NOT v_allowed
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get/create monthly usage
CREATE OR REPLACE FUNCTION get_monthly_usage(p_user_id UUID)
RETURNS monthly_usage AS $$
DECLARE
  v_month DATE := DATE_TRUNC('month', CURRENT_DATE)::DATE;
  v_usage monthly_usage;
BEGIN
  SELECT * INTO v_usage FROM monthly_usage WHERE user_id = p_user_id AND month = v_month;
  
  IF NOT FOUND THEN
    INSERT INTO monthly_usage (user_id, month)
    VALUES (p_user_id, v_month)
    RETURNING * INTO v_usage;
  END IF;
  
  RETURN v_usage;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment monthly usage
CREATE OR REPLACE FUNCTION increment_monthly_usage(
  p_user_id UUID,
  p_field VARCHAR(50),
  p_amount INTEGER DEFAULT 1
)
RETURNS INTEGER AS $$
DECLARE
  v_month DATE := DATE_TRUNC('month', CURRENT_DATE)::DATE;
  v_new_value INTEGER;
BEGIN
  -- Ensure record exists
  PERFORM get_monthly_usage(p_user_id);
  
  -- Increment the field
  EXECUTE format(
    'UPDATE monthly_usage SET %I = %I + $1, updated_at = NOW() WHERE user_id = $2 AND month = $3 RETURNING %I',
    p_field, p_field, p_field
  ) INTO v_new_value USING p_amount, p_user_id, v_month;
  
  RETURN v_new_value;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
