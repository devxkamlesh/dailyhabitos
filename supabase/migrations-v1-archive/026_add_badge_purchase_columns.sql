-- =============================================
-- 026: Add Badge Purchase Columns
-- Add is_purchasable and coin_price columns to badges table
-- =============================================

-- Add is_purchasable column (default true for existing badges)
ALTER TABLE badges 
ADD COLUMN IF NOT EXISTS is_purchasable BOOLEAN DEFAULT true;

-- Add coin_price column (default 0 for existing badges)
ALTER TABLE badges 
ADD COLUMN IF NOT EXISTS coin_price INTEGER DEFAULT 0;

-- Update plan badges to not be purchasable
UPDATE badges 
SET is_purchasable = false, coin_price = 0
WHERE requirement_type = 'plan_upgrade' 
   OR name IN ('Pro Member', 'Premium Member');

-- Add comment
COMMENT ON COLUMN badges.is_purchasable IS 'Whether this badge can be purchased with coins';
COMMENT ON COLUMN badges.coin_price IS 'Price in coins to purchase this badge (0 = free)';