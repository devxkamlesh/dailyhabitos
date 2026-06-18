-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 018_two_factor.sql
-- Domain: Two-Factor Authentication (TOTP)
-- =============================================

CREATE TABLE user_two_factor (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES "user"(id) ON DELETE CASCADE,
  totp_secret TEXT NOT NULL,             -- encrypted at rest (app-side AES-256-GCM)
  backup_codes TEXT[] DEFAULT '{}',      -- hashed
  is_enabled BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,
  enabled_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE user_two_factor_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL CHECK (event_type IN (
    'enabled','disabled','verified','failed_attempt','backup_code_used','backup_codes_regenerated'
  )),
  ip_address INET,
  user_agent TEXT,
  success BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_user_two_factor_enabled ON user_two_factor(user_id) WHERE is_enabled = true;
CREATE INDEX idx_user_two_factor_log_user ON user_two_factor_log(user_id, created_at DESC);

ALTER TABLE user_two_factor ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_two_factor_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "two_factor_own" ON user_two_factor FOR ALL USING (user_id = auth.uid());
CREATE POLICY "two_factor_log_own" ON user_two_factor_log FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "two_factor_log_admin" ON user_two_factor_log FOR SELECT USING (
  EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid() AND (expires_at IS NULL OR expires_at > NOW()))
);

CREATE TRIGGER trigger_user_two_factor_updated_at BEFORE UPDATE ON user_two_factor
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE user_two_factor IS 'TOTP 2FA secrets + backup codes';
