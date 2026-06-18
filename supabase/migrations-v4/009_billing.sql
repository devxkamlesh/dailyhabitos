-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 009_billing.sql
-- Domain: Billing (plan, subscription, history, order, transaction)
-- V4 CHANGES: payment_order.coupon_code folded in (was a later patch in v3)
-- =============================================

CREATE TABLE subscription_plan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  price_monthly INTEGER NOT NULL,
  price_yearly INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'INR',
  features JSONB NOT NULL DEFAULT '{}',
  limits JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE user_subscription (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  plan_key VARCHAR(50) NOT NULL REFERENCES subscription_plan(key),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','cancelled','expired','past_due')),
  scheduled_plan_key VARCHAR(50) REFERENCES subscription_plan(key),
  billing_cycle VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly')),
  price_paid INTEGER NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  cancelled_at TIMESTAMPTZ,
  payment_provider VARCHAR(50) DEFAULT 'razorpay',
  provider_subscription_id VARCHAR(255),
  auto_renew BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE UNIQUE INDEX idx_user_subscription_active ON user_subscription(user_id) WHERE status = 'active';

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

CREATE TABLE payment_order (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  provider_order_id VARCHAR(255) NOT NULL UNIQUE,
  amount INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'INR',
  status VARCHAR(20) NOT NULL DEFAULT 'created' CHECK (status IN ('created','paid','failed','expired','refunded')),
  plan_key VARCHAR(50) NOT NULL,
  billing_cycle VARCHAR(20) NOT NULL,
  coupon_code VARCHAR(50),                 -- V4: folded in from v3 patch 026
  payment_provider VARCHAR(50) DEFAULT 'razorpay',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE payment_transaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES payment_order(id),
  provider_payment_id VARCHAR(255) NOT NULL,
  provider_signature VARCHAR(255),
  amount INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'INR',
  status VARCHAR(20) NOT NULL CHECK (status IN ('captured', 'failed', 'refunded')),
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

-- Triggers
CREATE TRIGGER trigger_user_subscription_updated_at BEFORE UPDATE ON user_subscription
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_payment_order_updated_at BEFORE UPDATE ON payment_order
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE subscription_plan IS 'Available subscription plans';
COMMENT ON TABLE user_subscription IS 'User active subscriptions';
COMMENT ON TABLE payment_order IS 'Razorpay orders (V4 includes coupon_code)';
COMMENT ON TABLE payment_transaction IS 'Immutable payment records';
