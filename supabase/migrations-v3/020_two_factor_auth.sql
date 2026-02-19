-- =============================================
-- Daily Habit OS - Database Schema V3
-- Migration: 020_two_factor_auth.sql
-- Domain: Two-Factor Authentication (2FA)
-- Version: 3.0.0
-- Date: 2026-01-19
-- Purpose: Add TOTP 2FA support for users and admins
-- =============================================

-- =============================================
-- TABLE: user_two_factor
-- Stores 2FA secrets and backup codes
-- =============================================
CREATE TABLE user_two_factor (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES "user"(id) ON DELETE CASCADE,
  
  -- TOTP Secret (encrypted)
  totp_secret TEXT NOT NULL,
  
  -- Backup codes (hashed)
  backup_codes TEXT[] DEFAULT '{}',
  
  -- Status
  is_enabled BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,
  
  -- Metadata
  enabled_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- TABLE: user_two_factor_log
-- Audit log for 2FA events
-- =============================================
CREATE TABLE user_two_factor_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  
  -- Event details
  event_type VARCHAR(50) NOT NULL CHECK (event_type IN (
    'enabled', 'disabled', 'verified', 'failed_attempt', 
    'backup_code_used', 'backup_codes_regenerated'
  )),
  
  -- Context
  ip_address INET,
  user_agent TEXT,
  success BOOLEAN DEFAULT true,
  
  -- Metadata
  metadata JSONB DEFAULT '{}',
  
  -- Timestamp
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_user_two_factor_user_id ON user_two_factor(user_id);
CREATE INDEX idx_user_two_factor_enabled ON user_two_factor(user_id) WHERE is_enabled = true;
CREATE INDEX idx_user_two_factor_log_user_id ON user_two_factor_log(user_id, created_at DESC);
CREATE INDEX idx_user_two_factor_log_event ON user_two_factor_log(event_type, created_at DESC);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE user_two_factor ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_two_factor_log ENABLE ROW LEVEL SECURITY;

-- Users can only access their own 2FA settings
CREATE POLICY "two_factor_own" ON user_two_factor 
  FOR ALL USING (user_id = auth.uid());

-- Users can only read their own 2FA logs
CREATE POLICY "two_factor_log_own" ON user_two_factor_log 
  FOR SELECT USING (user_id = auth.uid());

-- Admins can read all 2FA logs (for security monitoring)
CREATE POLICY "two_factor_log_admin" ON user_two_factor_log 
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_admin_role 
      WHERE user_id = auth.uid() 
      AND (expires_at IS NULL OR expires_at > NOW())
    )
  );

-- =============================================
-- TRIGGERS
-- =============================================
CREATE TRIGGER trigger_user_two_factor_updated_at
  BEFORE UPDATE ON user_two_factor
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- FUNCTIONS
-- =============================================

/**
 * Check if user has 2FA enabled
 */
CREATE OR REPLACE FUNCTION has_two_factor_enabled(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_two_factor
    WHERE user_id = p_user_id
    AND is_enabled = true
    AND is_verified = true
  );
END;
$$;

/**
 * Log 2FA event
 */
CREATE OR REPLACE FUNCTION log_two_factor_event(
  p_user_id UUID,
  p_event_type VARCHAR(50),
  p_ip_address INET DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_success BOOLEAN DEFAULT true,
  p_metadata JSONB DEFAULT '{}'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_log_id UUID;
BEGIN
  INSERT INTO user_two_factor_log (
    user_id,
    event_type,
    ip_address,
    user_agent,
    success,
    metadata
  ) VALUES (
    p_user_id,
    p_event_type,
    p_ip_address,
    p_user_agent,
    p_success,
    p_metadata
  ) RETURNING id INTO v_log_id;
  
  RETURN v_log_id;
END;
$$;

/**
 * Get 2FA statistics for admin dashboard
 */
CREATE OR REPLACE FUNCTION get_two_factor_stats()
RETURNS TABLE (
  total_users BIGINT,
  users_with_2fa BIGINT,
  users_2fa_enabled BIGINT,
  adoption_rate NUMERIC,
  failed_attempts_24h BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    (SELECT COUNT(*) FROM "user")::BIGINT as total_users,
    (SELECT COUNT(*) FROM user_two_factor)::BIGINT as users_with_2fa,
    (SELECT COUNT(*) FROM user_two_factor WHERE is_enabled = true AND is_verified = true)::BIGINT as users_2fa_enabled,
    ROUND(
      (SELECT COUNT(*)::NUMERIC FROM user_two_factor WHERE is_enabled = true AND is_verified = true) / 
      NULLIF((SELECT COUNT(*)::NUMERIC FROM "user"), 0) * 100,
      2
    ) as adoption_rate,
    (SELECT COUNT(*) FROM user_two_factor_log 
     WHERE event_type = 'failed_attempt' 
     AND created_at > NOW() - INTERVAL '24 hours')::BIGINT as failed_attempts_24h;
END;
$$;

GRANT EXECUTE ON FUNCTION has_two_factor_enabled TO authenticated;
GRANT EXECUTE ON FUNCTION log_two_factor_event TO authenticated;
GRANT EXECUTE ON FUNCTION get_two_factor_stats TO authenticated;

COMMENT ON TABLE user_two_factor IS 'TOTP 2FA secrets and backup codes for users';
COMMENT ON TABLE user_two_factor_log IS 'Audit log for 2FA events';
COMMENT ON FUNCTION has_two_factor_enabled IS 'Check if user has 2FA enabled and verified';
COMMENT ON FUNCTION log_two_factor_event IS 'Log 2FA event for audit trail';
COMMENT ON FUNCTION get_two_factor_stats IS 'Get 2FA adoption statistics for admin dashboard';

