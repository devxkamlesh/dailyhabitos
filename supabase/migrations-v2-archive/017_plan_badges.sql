-- =============================================
-- 017: Plan Badges and Schema Updates
-- Add missing columns and ensure plan badges exist
-- =============================================

-- Add missing columns to achievement_definition if they don't exist
ALTER TABLE achievement_definition 
ADD COLUMN IF NOT EXISTS rarity VARCHAR(20) DEFAULT 'common',
ADD COLUMN IF NOT EXISTS requirement_type VARCHAR(50),
ADD COLUMN IF NOT EXISTS requirement_value INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS requirement_category VARCHAR(50);

-- Insert plan badges if they don't exist (using Lucide icon names)
INSERT INTO achievement_definition (key, name, description, icon, category, rarity, criteria, xp_reward, coin_reward, sort_order)
VALUES 
  ('pro_member', 'Pro Member', 'Upgraded to Pro plan', 'briefcase', 'special', 'rare', '{"type": "plan", "value": "pro"}', 50, 25, 51),
  ('premium_member', 'Premium Member', 'Upgraded to Premium plan', 'crown', 'special', 'epic', '{"type": "plan", "value": "premium"}', 100, 50, 52)
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  rarity = EXCLUDED.rarity,
  xp_reward = EXCLUDED.xp_reward,
  coin_reward = EXCLUDED.coin_reward;
