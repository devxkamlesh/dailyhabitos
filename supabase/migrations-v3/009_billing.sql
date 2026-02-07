  -- =============================================
  -- Daily Habit OS - Database Schema V3
  -- Migration: 009_billing.sql
  -- Domain: Billing (subscription_plan, user_subscription, subscription_history, payment_order, payment_transaction)
  -- Version: 3.0.0
  -- Date: January 10, 2026
  -- =============================================

  -- =============================================
  -- TABLE: subscription_plan
  -- Admin-controlled subscription plans
  -- =============================================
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

  -- =============================================
  -- TABLE: user_subscription
  -- User active subscriptions
  -- =============================================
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

  -- =============================================
  -- TABLE: subscription_history
  -- Subscription change audit trail
  -- =============================================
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

  -- =============================================
  -- TABLE: payment_order
  -- Payment orders for subscriptions
  -- =============================================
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

  -- =============================================
  -- TABLE: payment_transaction
  -- Immutable payment records
  -- =============================================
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

  -- =============================================
  -- INDEXES
  -- =============================================
  CREATE INDEX idx_subscription_plan_active ON subscription_plan(is_active, sort_order);
  CREATE INDEX idx_user_subscription_user_id ON user_subscription(user_id);
  CREATE INDEX idx_user_subscription_expires ON user_subscription(expires_at) WHERE status = 'active';
  CREATE INDEX idx_user_subscription_status ON user_subscription(user_id, status);
  CREATE INDEX idx_subscription_history_user ON subscription_history(user_id, created_at DESC);
  CREATE INDEX idx_payment_order_user ON payment_order(user_id);
  CREATE INDEX idx_payment_order_provider ON payment_order(provider_order_id);
  CREATE INDEX idx_payment_transaction_order ON payment_transaction(order_id);

  -- =============================================
  -- ROW LEVEL SECURITY
  -- =============================================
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
  -- TRIGGERS
  -- =============================================
  CREATE TRIGGER trigger_user_subscription_updated_at
    BEFORE UPDATE ON user_subscription
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

  CREATE TRIGGER trigger_payment_order_updated_at
    BEFORE UPDATE ON payment_order
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

  COMMENT ON TABLE subscription_plan IS 'Available subscription plans (Free, Pro, Premium)';
  COMMENT ON TABLE user_subscription IS 'User active subscriptions';
  COMMENT ON TABLE subscription_history IS 'Subscription change audit trail';
  COMMENT ON TABLE payment_order IS 'Payment orders for Razorpay';
  COMMENT ON TABLE payment_transaction IS 'Immutable payment transaction records';
