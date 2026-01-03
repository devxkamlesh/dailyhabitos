-- =============================================
-- 025: System Settings Table
-- Key-value store for application configuration
-- =============================================

-- Create update_updated_at_column function if not exists
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS system_setting (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'general',
  is_public BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_system_setting_key ON system_setting(key);
CREATE INDEX IF NOT EXISTS idx_system_setting_category ON system_setting(category);
CREATE INDEX IF NOT EXISTS idx_system_setting_public ON system_setting(is_public) WHERE is_public = true;

-- RLS
ALTER TABLE system_setting ENABLE ROW LEVEL SECURITY;

-- Admins can do everything
DROP POLICY IF EXISTS "system_setting_admin_all" ON system_setting;
CREATE POLICY "system_setting_admin_all" ON system_setting FOR ALL USING (
  EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
);

-- Public settings can be read by anyone
DROP POLICY IF EXISTS "system_setting_public_read" ON system_setting;
CREATE POLICY "system_setting_public_read" ON system_setting FOR SELECT USING (is_public = true);

-- Trigger for updated_at
DROP TRIGGER IF EXISTS trigger_system_setting_updated_at ON system_setting;
CREATE TRIGGER trigger_system_setting_updated_at
  BEFORE UPDATE ON system_setting
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default settings
INSERT INTO system_setting (key, value, description, category, is_public) VALUES
  ('MAINTENANCE_MODE', 'false', 'Enable maintenance mode', 'general', true),
  ('REGISTRATION_ENABLED', 'true', 'Allow new user registrations', 'features', true),
  ('MAX_HABITS_PER_USER', '50', 'Maximum habits a user can create', 'limits', false),
  ('DAILY_COIN_LIMIT', '500', 'Maximum coins earnable per day', 'limits', false),
  ('DAILY_XP_LIMIT', '1000', 'Maximum XP earnable per day', 'limits', false),
  ('SHOP_ENABLED', 'true', 'Enable the shop feature', 'features', true),
  ('LEADERBOARD_ENABLED', 'true', 'Enable leaderboards', 'features', true),
  ('REFERRAL_BONUS_COINS', '100', 'Coins awarded for referrals', 'rewards', false),
  ('STREAK_BONUS_MULTIPLIER', '1.5', 'XP multiplier for streaks', 'rewards', false)
ON CONFLICT (key) DO NOTHING;
