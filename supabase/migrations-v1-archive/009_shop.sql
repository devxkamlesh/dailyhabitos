-- =============================================
-- 009: Shop System
-- shop_items, user_inventory, transactions, boosts
-- =============================================

-- Shop Items Table
CREATE TABLE shop_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(30) NOT NULL CHECK (category IN ('power_ups', 'avatars', 'frames', 'icons', 'sounds', 'seasonal')),
  type VARCHAR(30) NOT NULL,
  price_coins INTEGER NOT NULL CHECK (price_coins >= 0),
  price_gems INTEGER DEFAULT 0,
  original_price INTEGER,
  rarity VARCHAR(20) DEFAULT 'common' CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
  preview_url TEXT,
  asset_url TEXT,
  config JSONB DEFAULT '{}',
  is_limited BOOLEAN DEFAULT false,
  available_from TIMESTAMPTZ,
  available_until TIMESTAMPTZ,
  max_purchases INTEGER,
  total_purchased INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Inventory Table
CREATE TABLE user_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES shop_items(id) ON DELETE CASCADE,
  quantity INTEGER DEFAULT 1 CHECK (quantity > 0),
  is_equipped BOOLEAN DEFAULT false,
  purchased_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  UNIQUE(user_id, item_id)
);

-- Shop Transactions Table
CREATE TABLE shop_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES shop_items(id) ON DELETE CASCADE,
  quantity INTEGER DEFAULT 1 CHECK (quantity > 0),
  coins_spent INTEGER DEFAULT 0 CHECK (coins_spent >= 0),
  gems_spent INTEGER DEFAULT 0 CHECK (gems_spent >= 0),
  transaction_type VARCHAR(20) DEFAULT 'purchase' CHECK (transaction_type IN ('purchase', 'gift_sent', 'gift_received', 'refund')),
  gift_to_user_id UUID REFERENCES profiles(id),
  gift_message TEXT,
  idempotency_key VARCHAR(64),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Active Boosts Table
CREATE TABLE active_boosts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  boost_type VARCHAR(30) NOT NULL CHECK (boost_type IN ('xp_boost', 'coin_boost', 'streak_freeze', 'perfect_day_shield')),
  multiplier DECIMAL(3,1) DEFAULT 2.0,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  source VARCHAR(30) DEFAULT 'shop',
  item_id UUID REFERENCES shop_items(id),
  is_active BOOLEAN DEFAULT true
);

-- Wishlist Table
CREATE TABLE user_wishlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES shop_items(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  notify_on_sale BOOLEAN DEFAULT true,
  UNIQUE(user_id, item_id)
);

-- Daily Deals Table
CREATE TABLE daily_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES shop_items(id) ON DELETE CASCADE,
  discount_percent INTEGER NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 50),
  deal_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active BOOLEAN DEFAULT true,
  UNIQUE(deal_date, item_id)
);

-- Indexes
CREATE INDEX idx_shop_items_category ON shop_items(category);
CREATE INDEX idx_shop_items_active ON shop_items(is_active) WHERE is_active = true;
CREATE INDEX idx_shop_items_featured ON shop_items(is_featured) WHERE is_featured = true;
CREATE INDEX idx_shop_items_limited ON shop_items(is_limited, available_until);
CREATE INDEX idx_user_inventory_user ON user_inventory(user_id);
CREATE INDEX idx_user_inventory_equipped ON user_inventory(user_id, is_equipped) WHERE is_equipped = true;
CREATE INDEX idx_shop_transactions_user ON shop_transactions(user_id);
CREATE INDEX idx_shop_transactions_date ON shop_transactions(created_at DESC);
CREATE INDEX idx_shop_transactions_idempotency ON shop_transactions(user_id, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX idx_active_boosts_user ON active_boosts(user_id);
CREATE INDEX idx_active_boosts_active ON active_boosts(user_id, is_active, expires_at) WHERE is_active = true;
CREATE INDEX idx_wishlist_user ON user_wishlist(user_id);
CREATE INDEX idx_daily_deals_date ON daily_deals(deal_date);

-- RLS
ALTER TABLE shop_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE active_boosts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_wishlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_deals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "shop_items_public_read" ON shop_items FOR SELECT USING (true);
CREATE POLICY "user_inventory_own" ON user_inventory FOR ALL USING (user_id = auth.uid());
CREATE POLICY "shop_transactions_own" ON shop_transactions FOR ALL USING (user_id = auth.uid());
CREATE POLICY "active_boosts_own" ON active_boosts FOR ALL USING (user_id = auth.uid());
CREATE POLICY "wishlist_own" ON user_wishlist FOR ALL USING (user_id = auth.uid());
CREATE POLICY "daily_deals_public_read" ON daily_deals FOR SELECT USING (true);

-- Purchase item function
CREATE OR REPLACE FUNCTION purchase_shop_item(p_user_id UUID, p_item_id UUID, p_quantity INTEGER DEFAULT 1)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_item RECORD; v_user_coins INTEGER; v_total_cost INTEGER; v_inventory_id UUID;
BEGIN
  SELECT * INTO v_item FROM shop_items WHERE id = p_item_id AND is_active = true;
  IF NOT FOUND THEN RETURN json_build_object('success', false, 'error', 'Item not found'); END IF;
  
  IF v_item.is_limited THEN
    IF v_item.available_from IS NOT NULL AND NOW() < v_item.available_from THEN RETURN json_build_object('success', false, 'error', 'Item not yet available'); END IF;
    IF v_item.available_until IS NOT NULL AND NOW() > v_item.available_until THEN RETURN json_build_object('success', false, 'error', 'Item no longer available'); END IF;
    IF v_item.max_purchases IS NOT NULL AND v_item.total_purchased >= v_item.max_purchases THEN RETURN json_build_object('success', false, 'error', 'Item sold out'); END IF;
  END IF;
  
  v_total_cost := v_item.price_coins * p_quantity;
  SELECT coins INTO v_user_coins FROM user_rewards WHERE user_id = p_user_id;
  IF v_user_coins IS NULL OR v_user_coins < v_total_cost THEN RETURN json_build_object('success', false, 'error', 'Insufficient coins'); END IF;
  
  UPDATE user_rewards SET coins = coins - v_total_cost, updated_at = NOW() WHERE user_id = p_user_id;
  INSERT INTO user_inventory (user_id, item_id, quantity) VALUES (p_user_id, p_item_id, p_quantity)
  ON CONFLICT (user_id, item_id) DO UPDATE SET quantity = user_inventory.quantity + p_quantity RETURNING id INTO v_inventory_id;
  INSERT INTO shop_transactions (user_id, item_id, quantity, coins_spent, transaction_type) VALUES (p_user_id, p_item_id, p_quantity, v_total_cost, 'purchase');
  UPDATE shop_items SET total_purchased = total_purchased + p_quantity WHERE id = p_item_id;
  
  RETURN json_build_object('success', true, 'inventory_id', v_inventory_id, 'coins_spent', v_total_cost, 'new_balance', v_user_coins - v_total_cost);
END;
$$;

-- Get active boosts function
CREATE OR REPLACE FUNCTION get_active_boosts(p_user_id UUID)
RETURNS TABLE (boost_type VARCHAR(30), multiplier DECIMAL(3,1), expires_at TIMESTAMPTZ, time_remaining INTERVAL)
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE active_boosts SET is_active = false WHERE user_id = p_user_id AND expires_at < NOW() AND is_active = true;
  RETURN QUERY SELECT ab.boost_type, ab.multiplier, ab.expires_at, ab.expires_at - NOW() FROM active_boosts ab WHERE ab.user_id = p_user_id AND ab.is_active = true AND ab.expires_at > NOW();
END;
$$;
