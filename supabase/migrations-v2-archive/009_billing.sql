-- =============================================
-- 009: Billing Domain
-- subscription_plan, user_subscription, subscription_history, payment_order, payment_transaction
-- =============================================

-- Subscription Plan (admin-controlled)
CREATE TABLE subscription_plan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  
  -- Pricing
  price_monthly INTEGER NOT NULL,
  price_yearly INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'INR',
  
  -- Features (JSON for flexibility)
  features JSONB NOT NULL DEFAULT '{}',
  limits JSONB NOT NULL DEFAULT '{}',
  
  -- Display
  is_active BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- User Subscription
CREATE TABLE user_subscription (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  plan_key VARCHAR(50) NOT NULL REFERENCES subscription_plan(key),
  
  -- Status
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired', 'past_due')),
  
  -- Scheduled plan change (for downgrades at end of billing period)
  scheduled_plan_key VARCHAR(50) REFERENCES subscription_plan(key),
  
  -- Billing
  billing_cycle VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly')),
  price_paid INTEGER NOT NULL,
  
  -- Dates
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  cancelled_at TIMESTAMPTZ,
  
  -- Provider
  payment_provider VARCHAR(50) DEFAULT 'razorpay',
  provider_subscription_id VARCHAR(255),
  
  -- Settings
  auto_renew BOOLEAN DEFAULT true,
  
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Only one active subscription per user
CREATE UNIQUE INDEX idx_user_subscription_active 
ON user_subscription(user_id) 
WHERE status = 'active';

-- Subscription History (audit trail)
CREATE TABLE subscription_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES user_subscription(id),
  action VARCHAR(50) NOT NULL,
  from_plan VARCHAR(50),
  to_plan VARCHAR(50),
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Payment Order
CREATE TABLE payment_order (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  
  -- Order details
  provider_order_id VARCHAR(255) NOT NULL UNIQUE,
  amount INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'INR',
  
  -- Status
  status VARCHAR(20) NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid', 'failed', 'expired', 'refunded')),
  
  -- Plan info
  plan_key VARCHAR(50) NOT NULL,
  billing_cycle VARCHAR(20) NOT NULL,
  
  -- Provider
  payment_provider VARCHAR(50) DEFAULT 'razorpay',
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Payment Transaction (immutable)
CREATE TABLE payment_transaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES payment_order(id),
  
  -- Provider details
  provider_payment_id VARCHAR(255) NOT NULL,
  provider_signature VARCHAR(255),
  
  -- Amount
  amount INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'INR',
  
  -- Status
  status VARCHAR(20) NOT NULL CHECK (status IN ('captured', 'failed', 'refunded')),
  
  -- Metadata
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE INDEX idx_subscription_plan_active ON subscription_plan(is_active, sort_order);
CREATE INDEX idx_user_subscription_user_id ON user_subscription(user_id);
CREATE INDEX idx_user_subscription_expires ON user_subscription(expires_at) WHERE status = 'active';
CREATE INDEX idx_subscription_history_user ON subscription_history(user_id, created_at DESC);
CREATE INDEX idx_payment_order_user ON payment_order(user_id);
CREATE INDEX idx_payment_order_provider ON payment_order(provider_order_id);
CREATE INDEX idx_payment_transaction_order ON payment_transaction(order_id);

-- RLS
ALTER TABLE subscription_plan ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_subscription ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_order ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transaction ENABLE ROW LEVEL SECURITY;

CREATE POLICY "plan_read" ON subscription_plan FOR SELECT USING (is_active = true);
CREATE POLICY "subscription_own" ON user_subscription FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "subscription_history_own" ON subscription_history FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "order_own" ON payment_order FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "transaction_own" ON payment_transaction FOR SELECT USING (user_id = auth.uid());

-- =============================================
-- Seed Default Plans (Updated January 2026)
-- Free: All core features unlimited, with ads
-- Pro: ₹49/mo (₹399/yr) - No ads + Analytics + Custom Icons + CSV Export
-- Premium: ₹89/mo (₹719/yr) - Everything in Pro + JSON Export + Priority Support
-- Removed: Streak Freeze, Streak Recovery, Custom Themes, Ultra plan
-- =============================================
INSERT INTO subscription_plan (key, name, description, price_monthly, price_yearly, currency, features, limits, is_active, is_featured, sort_order)
VALUES 
  (
    'free',
    'Free',
    'All core features unlimited, with ads',
    0,
    0,
    'INR',
    '{"ads": true, "analytics": false, "custom_icons": false, "export_csv": false, "export_json": false, "email_support": false, "priority_support": false}',
    '{"max_habits": -1, "max_categories": -1, "max_tags_per_habit": -1, "max_focus_sessions_daily": -1, "focus_session_max_minutes": 180, "max_friends": -1, "max_reminders_per_habit": -1, "history_retention_days": -1, "max_journal_entries_monthly": -1, "xp_multiplier": 1.0, "coin_multiplier": 1.0, "daily_bonus_xp": 0, "focus_coins_bonus": 0, "shop_discount_percent": 0, "level_cap": -1}',
    true,
    false,
    0
  ),
  (
    'pro',
    'Pro',
    'No ads + Analytics + Custom Icons + CSV Export',
    49,
    399,
    'INR',
    '{"ads": false, "analytics": true, "custom_icons": true, "export_csv": true, "export_json": false, "email_support": true, "priority_support": false}',
    '{"max_habits": -1, "max_categories": -1, "max_tags_per_habit": -1, "max_focus_sessions_daily": -1, "focus_session_max_minutes": 180, "max_friends": -1, "max_reminders_per_habit": -1, "history_retention_days": -1, "max_journal_entries_monthly": -1, "xp_multiplier": 1.2, "coin_multiplier": 1.2, "daily_bonus_xp": 50, "focus_coins_bonus": 3, "shop_discount_percent": 15, "level_cap": -1}',
    true,
    true,
    1
  ),
  (
    'premium',
    'Premium',
    'Everything in Pro + JSON Export + Priority Support',
    89,
    719,
    'INR',
    '{"ads": false, "analytics": true, "custom_icons": true, "export_csv": true, "export_json": true, "email_support": true, "priority_support": true}',
    '{"max_habits": -1, "max_categories": -1, "max_tags_per_habit": -1, "max_focus_sessions_daily": -1, "focus_session_max_minutes": 180, "max_friends": -1, "max_reminders_per_habit": -1, "history_retention_days": -1, "max_journal_entries_monthly": -1, "xp_multiplier": 1.5, "coin_multiplier": 1.5, "daily_bonus_xp": 100, "focus_coins_bonus": 5, "shop_discount_percent": 25, "level_cap": -1}',
    true,
    false,
    2
  )
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_monthly = EXCLUDED.price_monthly,
  price_yearly = EXCLUDED.price_yearly,
  features = EXCLUDED.features,
  limits = EXCLUDED.limits,
  is_active = EXCLUDED.is_active,
  is_featured = EXCLUDED.is_featured,
  sort_order = EXCLUDED.sort_order;

-- Deactivate Ultra plan (no longer offered)
UPDATE subscription_plan SET is_active = false WHERE key = 'ultra';
