-- =============================================
-- 007: Shop Domain
-- shop_item, user_inventory, shop_transaction
-- =============================================

-- Shop Item (admin-controlled)
CREATE TABLE shop_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL CHECK (category IN ('theme', 'badge', 'avatar', 'feature', 'consumable')),
  
  -- Pricing
  price INTEGER NOT NULL CHECK (price >= 0),
  currency VARCHAR(20) NOT NULL DEFAULT 'coins' CHECK (currency IN ('coins', 'gems')),
  
  -- Display
  icon VARCHAR(50),
  image_url TEXT,
  rarity VARCHAR(20) DEFAULT 'common' CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
  
  -- Availability
  is_active BOOLEAN DEFAULT true,
  is_limited BOOLEAN DEFAULT false,
  stock_limit INTEGER,
  available_from TIMESTAMPTZ,
  available_until TIMESTAMPTZ,
  
  -- Requirements
  required_level INTEGER DEFAULT 1,
  required_plan VARCHAR(20),
  
  -- Metadata
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- User Inventory
CREATE TABLE user_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  item_key VARCHAR(100) NOT NULL REFERENCES shop_item(key),
  quantity INTEGER DEFAULT 1 CHECK (quantity >= 0),
  is_equipped BOOLEAN DEFAULT false,
  purchased_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT unique_inventory_item UNIQUE (user_id, item_key)
);

-- Shop Transaction (immutable)
CREATE TABLE shop_transaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  item_key VARCHAR(100) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  price_paid INTEGER NOT NULL,
  currency VARCHAR(20) NOT NULL,
  reward_transaction_id UUID REFERENCES reward_transaction(id),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE INDEX idx_shop_item_category ON shop_item(category) WHERE is_active = true;
CREATE INDEX idx_shop_item_active ON shop_item(is_active, sort_order);
CREATE INDEX idx_user_inventory_user_id ON user_inventory(user_id);
CREATE INDEX idx_user_inventory_equipped ON user_inventory(user_id) WHERE is_equipped = true;
CREATE INDEX idx_shop_transaction_user_id ON shop_transaction(user_id);

-- RLS
ALTER TABLE shop_item ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_transaction ENABLE ROW LEVEL SECURITY;

CREATE POLICY "shop_item_read" ON shop_item FOR SELECT USING (is_active = true);
CREATE POLICY "inventory_own" ON user_inventory FOR ALL USING (user_id = auth.uid());
CREATE POLICY "shop_transaction_read_own" ON shop_transaction FOR SELECT USING (user_id = auth.uid());
