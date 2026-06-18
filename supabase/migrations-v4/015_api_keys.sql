-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 015_api_keys.sql
-- Domain: API Keys (external integrations + browser extension)
-- =============================================

CREATE TABLE api_key (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  key_hash VARCHAR(64) NOT NULL,
  key_prefix VARCHAR(8) NOT NULL,
  scopes TEXT[] DEFAULT ARRAY['read']::TEXT[],
  rate_limit_per_minute INTEGER DEFAULT 60,
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_key_hash UNIQUE (key_hash),
  CONSTRAINT unique_key_prefix_per_user UNIQUE (user_id, key_prefix)
);

CREATE TABLE api_key_usage_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key_id UUID NOT NULL REFERENCES api_key(id) ON DELETE CASCADE,
  endpoint VARCHAR(255) NOT NULL,
  method VARCHAR(10) NOT NULL,
  status_code INTEGER,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_api_key_user_id ON api_key(user_id);
CREATE INDEX idx_api_key_key_hash ON api_key(key_hash);
CREATE INDEX idx_api_key_active ON api_key(is_active) WHERE is_active = true;
CREATE INDEX idx_api_key_usage_log_key_id ON api_key_usage_log(api_key_id);

ALTER TABLE api_key ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_key_usage_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "api_key_own" ON api_key FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "api_key_usage_own" ON api_key_usage_log FOR SELECT USING (
  EXISTS (SELECT 1 FROM api_key WHERE api_key.id = api_key_usage_log.api_key_id AND api_key.user_id = auth.uid())
);

CREATE OR REPLACE FUNCTION update_api_key_last_used()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE api_key SET last_used_at = NOW() WHERE id = NEW.api_key_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_api_key_last_used
  AFTER INSERT ON api_key_usage_log
  FOR EACH ROW EXECUTE FUNCTION update_api_key_last_used();

CREATE TRIGGER trigger_api_key_updated_at BEFORE UPDATE ON api_key
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE api_key IS 'External API keys for integrations / browser extension';
