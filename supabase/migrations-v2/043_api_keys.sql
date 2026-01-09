-- ============================================
-- API Keys Table for External Integrations
-- Migration: 043_api_keys.sql
-- Date: January 10, 2026
-- ============================================

-- API Keys table for external integrations
CREATE TABLE IF NOT EXISTS api_key (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    key_hash VARCHAR(64) NOT NULL, -- SHA-256 hash of the API key
    key_prefix VARCHAR(8) NOT NULL, -- First 8 chars for identification (e.g., "dhOS_abc")
    scopes TEXT[] DEFAULT ARRAY['read']::TEXT[], -- Permissions: read, write, admin
    rate_limit_per_minute INTEGER DEFAULT 60,
    last_used_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT unique_key_hash UNIQUE (key_hash),
    CONSTRAINT unique_key_prefix_per_user UNIQUE (user_id, key_prefix)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_api_key_user_id ON api_key(user_id);
CREATE INDEX IF NOT EXISTS idx_api_key_key_hash ON api_key(key_hash);
CREATE INDEX IF NOT EXISTS idx_api_key_active ON api_key(is_active) WHERE is_active = true;

-- API Key usage log for auditing
CREATE TABLE IF NOT EXISTS api_key_usage_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    api_key_id UUID NOT NULL REFERENCES api_key(id) ON DELETE CASCADE,
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    status_code INTEGER,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for usage log queries
CREATE INDEX IF NOT EXISTS idx_api_key_usage_log_key_id ON api_key_usage_log(api_key_id);
CREATE INDEX IF NOT EXISTS idx_api_key_usage_log_created_at ON api_key_usage_log(created_at);

-- RLS Policies
ALTER TABLE api_key ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_key_usage_log ENABLE ROW LEVEL SECURITY;

-- Users can only see their own API keys
CREATE POLICY "Users can view own API keys" ON api_key
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own API keys" ON api_key
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own API keys" ON api_key
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own API keys" ON api_key
    FOR DELETE USING (auth.uid() = user_id);

-- Users can view their own usage logs
CREATE POLICY "Users can view own API key usage" ON api_key_usage_log
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM api_key 
            WHERE api_key.id = api_key_usage_log.api_key_id 
            AND api_key.user_id = auth.uid()
        )
    );

-- Service role can do everything (for API validation)
CREATE POLICY "Service role full access to api_key" ON api_key
    FOR ALL USING (auth.jwt()->>'role' = 'service_role');

CREATE POLICY "Service role full access to api_key_usage_log" ON api_key_usage_log
    FOR ALL USING (auth.jwt()->>'role' = 'service_role');

-- Function to update last_used_at
CREATE OR REPLACE FUNCTION update_api_key_last_used()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE api_key SET last_used_at = NOW() WHERE id = NEW.api_key_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update last_used_at on usage
CREATE TRIGGER trigger_update_api_key_last_used
    AFTER INSERT ON api_key_usage_log
    FOR EACH ROW
    EXECUTE FUNCTION update_api_key_last_used();

-- Updated_at trigger
CREATE TRIGGER trigger_api_key_updated_at
    BEFORE UPDATE ON api_key
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
