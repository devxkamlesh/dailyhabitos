-- =====================================================
-- SHOP SYSTEM - ICON PACK IMPLEMENTATION
-- Creates tables, functions, and seed data for icon packs
-- =====================================================

-- =====================================================
-- PART 1: TABLES
-- =====================================================

-- Create icon_pack_content table to store which icons belong to which pack
CREATE TABLE IF NOT EXISTS icon_pack_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pack_key VARCHAR(100) NOT NULL, -- References shop_item.key
  icon_name VARCHAR(100) NOT NULL,
  icon_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(pack_key, icon_name)
);

-- Create user_purchase table to track purchases
CREATE TABLE IF NOT EXISTS user_purchase (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shop_item_id UUID NOT NULL REFERENCES shop_item(id) ON DELETE CASCADE,
  purchase_date TIMESTAMPTZ DEFAULT NOW(),
  coins_spent INTEGER NOT NULL DEFAULT 0,
  gems_spent INTEGER DEFAULT 0,
  UNIQUE(user_id, shop_item_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_icon_pack_content_pack ON icon_pack_content(pack_key);
CREATE INDEX IF NOT EXISTS idx_user_purchase_user ON user_purchase(user_id);
CREATE INDEX IF NOT EXISTS idx_user_purchase_item ON user_purchase(shop_item_id);

-- =====================================================
-- PART 2: ROW LEVEL SECURITY
-- =====================================================

-- Enable RLS
ALTER TABLE icon_pack_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_purchase ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Icon pack content visible to all" ON icon_pack_content;
DROP POLICY IF EXISTS "Users can view own purchases" ON user_purchase;
DROP POLICY IF EXISTS "Users can create own purchases" ON user_purchase;

-- Create RLS policies
CREATE POLICY "Icon pack content visible to all"
  ON icon_pack_content FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can view own purchases"
  ON user_purchase FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own purchases"
  ON user_purchase FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- PART 3: SEED DATA - ICON PACKS
-- =====================================================

-- Insert icon packs into shop_item table
INSERT INTO shop_item (key, name, description, category, price, icon, sort_order, is_active)
VALUES 
  ('nature_pack', 'Nature Icon Pack', '10 beautiful nature-themed icons for your habits', 'feature', 400, 'leaf', 1, true),
  ('fitness_pack', 'Fitness Icon Pack', '10 exercise and health-focused icons', 'feature', 400, 'dumbbell', 2, true),
  ('productivity_pack', 'Productivity Icon Pack', '10 work and focus-oriented icons', 'feature', 400, 'briefcase', 3, true),
  ('mindfulness_pack', 'Mindfulness Icon Pack', '10 meditation and mental health icons', 'feature', 400, 'brain', 4, true),
  ('creative_pack', 'Creative Icon Pack', '10 art and creativity-themed icons', 'feature', 400, 'palette', 5, true)
ON CONFLICT (key) 
DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price = EXCLUDED.price,
  icon = EXCLUDED.icon,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active;

-- =====================================================
-- PART 4: SEED DATA - ICON PACK CONTENTS
-- =====================================================

-- Nature Pack Icons
INSERT INTO icon_pack_content (pack_key, icon_name, icon_order) VALUES
  ('nature_pack', 'leaf', 1),
  ('nature_pack', 'tree', 2),
  ('nature_pack', 'flower', 3),
  ('nature_pack', 'sun', 4),
  ('nature_pack', 'moon', 5),
  ('nature_pack', 'cloud', 6),
  ('nature_pack', 'droplet', 7),
  ('nature_pack', 'mountain', 8),
  ('nature_pack', 'sprout', 9),
  ('nature_pack', 'waves', 10)
ON CONFLICT (pack_key, icon_name) DO NOTHING;

-- Fitness Pack Icons
INSERT INTO icon_pack_content (pack_key, icon_name, icon_order) VALUES
  ('fitness_pack', 'dumbbell', 1),
  ('fitness_pack', 'bike', 2),
  ('fitness_pack', 'heart-pulse', 3),
  ('fitness_pack', 'footprints', 4),
  ('fitness_pack', 'apple', 5),
  ('fitness_pack', 'salad', 6),
  ('fitness_pack', 'medal', 7),
  ('fitness_pack', 'activity', 8),
  ('fitness_pack', 'timer', 9),
  ('fitness_pack', 'weight', 10)
ON CONFLICT (pack_key, icon_name) DO NOTHING;

-- Productivity Pack Icons
INSERT INTO icon_pack_content (pack_key, icon_name, icon_order) VALUES
  ('productivity_pack', 'briefcase', 1),
  ('productivity_pack', 'calendar-check', 2),
  ('productivity_pack', 'clipboard-check', 3),
  ('productivity_pack', 'lightbulb', 4),
  ('productivity_pack', 'rocket', 5),
  ('productivity_pack', 'trending-up', 6),
  ('productivity_pack', 'coffee', 7),
  ('productivity_pack', 'pen-tool', 8),
  ('productivity_pack', 'folder', 9),
  ('productivity_pack', 'file-text', 10)
ON CONFLICT (pack_key, icon_name) DO NOTHING;

-- Mindfulness Pack Icons
INSERT INTO icon_pack_content (pack_key, icon_name, icon_order) VALUES
  ('mindfulness_pack', 'brain', 1),
  ('mindfulness_pack', 'smile', 2),
  ('mindfulness_pack', 'sparkles', 3),
  ('mindfulness_pack', 'wind', 4),
  ('mindfulness_pack', 'eye', 5),
  ('mindfulness_pack', 'feather', 6),
  ('mindfulness_pack', 'infinity', 7),
  ('mindfulness_pack', 'sunrise', 8),
  ('mindfulness_pack', 'moon-star', 9),
  ('mindfulness_pack', 'circle-dot', 10)
ON CONFLICT (pack_key, icon_name) DO NOTHING;

-- Creative Pack Icons
INSERT INTO icon_pack_content (pack_key, icon_name, icon_order) VALUES
  ('creative_pack', 'palette', 1),
  ('creative_pack', 'music', 2),
  ('creative_pack', 'camera', 3),
  ('creative_pack', 'film', 4),
  ('creative_pack', 'mic', 5),
  ('creative_pack', 'headphones', 6),
  ('creative_pack', 'paintbrush', 7),
  ('creative_pack', 'scissors', 8),
  ('creative_pack', 'image', 9),
  ('creative_pack', 'wand', 10)
ON CONFLICT (pack_key, icon_name) DO NOTHING;

-- =====================================================
-- PART 5: DATABASE FUNCTIONS
-- =====================================================

-- Function to purchase shop item
CREATE OR REPLACE FUNCTION purchase_shop_item(
  p_user_id UUID,
  p_item_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_item shop_item;
  v_user_balance reward_balance;
  v_purchase_id UUID;
  v_result JSONB;
BEGIN
  -- Check if user is authenticated
  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Get shop item
  SELECT * INTO v_item FROM shop_item WHERE id = p_item_id AND is_active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item not found or unavailable';
  END IF;

  -- Check if already purchased
  IF EXISTS (SELECT 1 FROM user_purchase WHERE user_id = p_user_id AND shop_item_id = p_item_id) THEN
    RAISE EXCEPTION 'You already own this item';
  END IF;

  -- Get user balance
  SELECT * INTO v_user_balance FROM reward_balance WHERE user_id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User balance not found';
  END IF;

  -- Check if user has enough coins
  IF v_user_balance.coins < v_item.price THEN
    RAISE EXCEPTION 'Insufficient coins. Need %, have %', v_item.price, v_user_balance.coins;
  END IF;

  -- Start transaction
  -- Deduct coins
  UPDATE reward_balance
  SET coins = coins - v_item.price,
      updated_at = NOW()
  WHERE user_id = p_user_id;

  -- Create purchase record
  INSERT INTO user_purchase (user_id, shop_item_id, coins_spent, gems_spent)
  VALUES (p_user_id, p_item_id, v_item.price, 0)
  RETURNING id INTO v_purchase_id;

  -- Build result
  v_result := jsonb_build_object(
    'purchase_id', v_purchase_id,
    'item', jsonb_build_object(
      'id', v_item.id,
      'name', v_item.name,
      'type', v_item.category
    ),
    'coins_spent', v_item.price,
    'gems_spent', 0,
    'new_balance', jsonb_build_object(
      'coins', v_user_balance.coins - v_item.price,
      'gems', v_user_balance.gems
    ),
    'unlocked_count', 10
  );

  RETURN v_result;
END;
$$;

-- Function to get shop items with purchase status
CREATE OR REPLACE FUNCTION get_shop_items(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_items JSONB;
  v_balance JSONB;
BEGIN
  -- Check if user is authenticated
  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Get all active shop items with purchase status (icon packs only)
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', si.id,
      'type', si.category,
      'key', si.key,
      'name', si.name,
      'description', si.description,
      'price', jsonb_build_object(
        'coins', si.price,
        'gems', 0
      ),
      'preview', jsonb_build_object(
        'icon', si.icon,
        'icons', COALESCE(
          (SELECT jsonb_agg(ipc.icon_name ORDER BY ipc.icon_order)
           FROM icon_pack_content ipc
           WHERE ipc.pack_key = si.key),
          '[]'::jsonb
        ),
        'icon_count', COALESCE(
          (SELECT COUNT(*)::INTEGER
           FROM icon_pack_content ipc
           WHERE ipc.pack_key = si.key),
          0
        )
      ),
      'is_owned', CASE WHEN up.id IS NOT NULL THEN true ELSE false END,
      'purchased_at', up.purchase_date,
      'sort_order', si.sort_order
    )
    ORDER BY si.sort_order
  ) INTO v_items
  FROM shop_item si
  LEFT JOIN user_purchase up ON up.shop_item_id = si.id AND up.user_id = p_user_id
  WHERE si.is_active = true
    AND si.key LIKE '%_pack';

  -- Get user balance
  SELECT jsonb_build_object(
    'coins', COALESCE(coins, 0),
    'gems', COALESCE(gems, 0)
  ) INTO v_balance
  FROM reward_balance
  WHERE user_id = p_user_id;

  -- Return combined result
  RETURN jsonb_build_object(
    'items', COALESCE(v_items, '[]'::jsonb),
    'user_balance', COALESCE(v_balance, '{"coins": 0, "gems": 0}'::jsonb)
  );
END;
$$;

-- Function to get user's icon inventory with locked icons
CREATE OR REPLACE FUNCTION get_user_icon_inventory(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_default_icons JSONB;
  v_unlocked_icons JSONB;
  v_locked_icons JSONB;
  v_default_icon_list TEXT[] := ARRAY['check', 'target', 'star', 'heart', 'zap', 'flame', 'trophy', 'book', 'calendar', 'clock'];
BEGIN
  -- Check if user is authenticated
  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Get default icons (hardcoded list)
  SELECT jsonb_agg(
    jsonb_build_object(
      'name', icon_name,
      'icon', icon_name,
      'source', 'default'
    )
  ) INTO v_default_icons
  FROM unnest(v_default_icon_list) AS icon_name;

  -- Get unlocked icons from purchased packs
  SELECT jsonb_agg(
    jsonb_build_object(
      'name', ipc.icon_name,
      'icon', ipc.icon_name,
      'source', 'shop_purchase',
      'source_name', si.name,
      'unlocked_at', up.purchase_date
    )
  ) INTO v_unlocked_icons
  FROM user_purchase up
  JOIN shop_item si ON si.id = up.shop_item_id
  JOIN icon_pack_content ipc ON ipc.pack_key = si.key
  WHERE up.user_id = p_user_id 
    AND si.key LIKE '%_pack';

  -- Get locked icons (from packs not yet purchased)
  SELECT jsonb_agg(
    jsonb_build_object(
      'name', ipc.icon_name,
      'icon', ipc.icon_name,
      'pack_name', si.name,
      'pack_id', si.id,
      'price', si.price
    )
  ) INTO v_locked_icons
  FROM shop_item si
  JOIN icon_pack_content ipc ON ipc.pack_key = si.key
  WHERE si.key LIKE '%_pack'
    AND si.is_active = true
    AND NOT EXISTS (
      SELECT 1 FROM user_purchase up 
      WHERE up.user_id = p_user_id AND up.shop_item_id = si.id
    );

  -- Return combined result
  RETURN jsonb_build_object(
    'default', COALESCE(v_default_icons, '[]'::jsonb),
    'unlocked', COALESCE(v_unlocked_icons, '[]'::jsonb),
    'locked', COALESCE(v_locked_icons, '[]'::jsonb)
  );
END;
$$;

-- =====================================================
-- PART 6: GRANT PERMISSIONS
-- =====================================================

GRANT EXECUTE ON FUNCTION purchase_shop_item TO authenticated;
GRANT EXECUTE ON FUNCTION get_shop_items TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_icon_inventory TO authenticated;

-- =====================================================
-- PART 7: VERIFICATION
-- =====================================================

-- Verify icon packs were created
DO $$
DECLARE
  v_pack_count INTEGER;
  v_icon_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_pack_count FROM shop_item WHERE key LIKE '%_pack';
  SELECT COUNT(*) INTO v_icon_count FROM icon_pack_content;
  
  RAISE NOTICE 'Migration completed successfully!';
  RAISE NOTICE 'Icon packs created: %', v_pack_count;
  RAISE NOTICE 'Total icons in packs: %', v_icon_count;
  
  IF v_pack_count < 5 THEN
    RAISE WARNING 'Expected 5 icon packs, found %', v_pack_count;
  END IF;
  
  IF v_icon_count < 50 THEN
    RAISE WARNING 'Expected 50 icons, found %', v_icon_count;
  END IF;
END $$;
