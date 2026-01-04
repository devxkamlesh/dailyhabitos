-- =============================================
-- Coupons Table for Discount Codes
-- =============================================

CREATE TABLE IF NOT EXISTS coupon (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    
    -- Discount
    discount_type VARCHAR(20) NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value INTEGER NOT NULL,
    
    -- Limits
    max_uses INTEGER,
    uses_count INTEGER DEFAULT 0,
    max_uses_per_user INTEGER DEFAULT 1,
    min_order_amount INTEGER,
    
    -- Validity
    is_active BOOLEAN DEFAULT true,
    starts_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    
    -- Targeting
    applicable_plans TEXT[] DEFAULT '{}',
    applicable_cycles TEXT[] DEFAULT ARRAY['monthly', 'yearly'],
    
    -- Metadata
    created_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Coupon Usage tracking
CREATE TABLE IF NOT EXISTS coupon_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    coupon_id UUID NOT NULL REFERENCES coupon(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    order_id UUID REFERENCES payment_order(id) ON DELETE SET NULL,
    discount_applied INTEGER NOT NULL,
    used_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    UNIQUE(coupon_id, user_id, order_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_coupon_code ON coupon(code);
CREATE INDEX IF NOT EXISTS idx_coupon_active ON coupon(is_active, starts_at, expires_at);
CREATE INDEX IF NOT EXISTS idx_coupon_usage_user ON coupon_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_coupon_usage_coupon ON coupon_usage(coupon_id);

-- Disable RLS for admin operations
ALTER TABLE coupon DISABLE ROW LEVEL SECURITY;
ALTER TABLE coupon_usage DISABLE ROW LEVEL SECURITY;

COMMENT ON TABLE coupon IS 'Discount coupons for subscription plans';
COMMENT ON TABLE coupon_usage IS 'Tracks coupon usage by users';
