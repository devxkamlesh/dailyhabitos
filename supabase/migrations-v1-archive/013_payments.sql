-- =============================================
-- 013: Payments & Monetization
-- packages, orders, ad_impressions
-- =============================================

-- Packages (purchasable items)
CREATE TABLE packages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL,
  coins INTEGER DEFAULT 0,
  plan TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Orders (for packages and plan subscriptions)
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  package_id UUID REFERENCES packages(id),  -- nullable for plan orders
  order_id VARCHAR(100),                    -- Razorpay order ID
  amount INTEGER NOT NULL CHECK (amount > 0),
  currency VARCHAR(3) DEFAULT 'INR',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'created', 'paid', 'completed', 'failed', 'refunded')),
  plan VARCHAR(20),                         -- 'pro' or 'premium' for plan orders
  duration_months INTEGER DEFAULT 1,
  payment_provider VARCHAR(20) DEFAULT 'razorpay',
  payment_id TEXT UNIQUE,                   -- Unique to prevent duplicate payments
  signature TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ad impressions (for free tier monetization)
CREATE TABLE ad_impressions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  ad_type TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_order_id ON orders(order_id);
CREATE INDEX idx_orders_user_status ON orders(user_id, status);
CREATE INDEX idx_ad_impressions_user_id ON ad_impressions(user_id);
CREATE INDEX idx_ad_impressions_created_at ON ad_impressions(created_at);

-- RLS
ALTER TABLE packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_impressions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "packages_public_read" ON packages FOR SELECT USING (true);
CREATE POLICY "Users can view own orders" ON orders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own orders" ON orders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Service can manage orders" ON orders FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Users can view own ad impressions" ON ad_impressions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own ad impressions" ON ad_impressions FOR INSERT WITH CHECK (auth.uid() = user_id);
