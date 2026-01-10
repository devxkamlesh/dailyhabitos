-- =============================================
-- Daily Habit OS - Database Schema V3
-- Migration: 012_audit.sql
-- Domain: Audit (audit_log, deletion_request, api_logs, security_audit_log, rate_limit_bucket)
-- Version: 3.0.0
-- Date: January 10, 2026
-- =============================================

-- =============================================
-- TABLE: audit_log
-- Immutable audit trail
-- =============================================
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Actor
  actor_id UUID REFERENCES "user"(id),
  actor_type VARCHAR(20) NOT NULL CHECK (actor_type IN ('user', 'admin', 'system', 'cron')),
  
  -- Action
  action VARCHAR(100) NOT NULL,
  
  -- Target
  target_type VARCHAR(50) NOT NULL,
  target_id UUID,
  
  -- Details
  metadata JSONB,
  ip_address INET,
  user_agent TEXT,
  
  -- Timestamp
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- TABLE: deletion_request
-- GDPR compliance deletion requests
-- =============================================
CREATE TABLE deletion_request (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id),
  
  -- Status
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'cancelled', 'failed')),
  
  -- Details
  reason TEXT,
  
  -- Dates
  scheduled_at TIMESTAMPTZ NOT NULL,
  processed_at TIMESTAMPTZ,
  
  -- Error tracking
  error_message TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Only one pending deletion per user
CREATE UNIQUE INDEX idx_deletion_request_pending 
ON deletion_request(user_id) 
WHERE status = 'pending';

-- =============================================
-- TABLE: api_logs
-- API request monitoring
-- =============================================
CREATE TABLE api_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  method VARCHAR(10) NOT NULL,
  path TEXT NOT NULL,
  status_code INTEGER NOT NULL DEFAULT 200,
  response_time INTEGER NOT NULL DEFAULT 0,
  user_id UUID,
  ip_address VARCHAR(45),
  user_agent TEXT,
  error_message TEXT,
  request_body JSONB,
  response_body JSONB,
  headers JSONB,
  query_params JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- TABLE: security_audit_log
-- Security event tracking
-- =============================================
CREATE TABLE security_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type VARCHAR(50) NOT NULL,
  action VARCHAR(100) NOT NULL,
  user_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  success BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: rate_limit_bucket
-- Distributed rate limiting storage
-- =============================================
CREATE TABLE rate_limit_bucket (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  count INTEGER DEFAULT 1,
  window_start BIGINT NOT NULL,
  window_ms BIGINT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

-- =============================================
-- INDEXES
-- =============================================
-- Audit log indexes
CREATE INDEX idx_audit_log_actor ON audit_log(actor_id, created_at DESC);
CREATE INDEX idx_audit_log_target ON audit_log(target_type, target_id);
CREATE INDEX idx_audit_log_action ON audit_log(action, created_at DESC);
CREATE INDEX idx_audit_log_date ON audit_log(created_at DESC);

-- Deletion request indexes
CREATE INDEX idx_deletion_request_user ON deletion_request(user_id);
CREATE INDEX idx_deletion_request_status ON deletion_request(status, scheduled_at);

-- API logs indexes
CREATE INDEX idx_api_logs_created_at ON api_logs(created_at DESC);
CREATE INDEX idx_api_logs_path ON api_logs(path);
CREATE INDEX idx_api_logs_status_code ON api_logs(status_code);
CREATE INDEX idx_api_logs_method ON api_logs(method);
CREATE INDEX idx_api_logs_user_id ON api_logs(user_id);
CREATE INDEX idx_api_logs_response_time ON api_logs(response_time);
CREATE INDEX idx_api_logs_path_status ON api_logs(path, status_code);
CREATE INDEX idx_api_logs_created_status ON api_logs(created_at DESC, status_code);
CREATE INDEX idx_api_logs_user ON api_logs(user_id, created_at DESC) WHERE user_id IS NOT NULL;
CREATE INDEX idx_api_logs_errors ON api_logs(status_code, created_at DESC) WHERE status_code >= 400;

-- Security audit log indexes
CREATE INDEX idx_security_audit_log_user ON security_audit_log(user_id);
CREATE INDEX idx_security_audit_log_type ON security_audit_log(event_type, created_at DESC);
CREATE INDEX idx_security_audit_log_created ON security_audit_log(created_at DESC);

-- Rate limit bucket indexes
CREATE INDEX idx_rate_limit_bucket_key ON rate_limit_bucket(key);
CREATE INDEX idx_rate_limit_bucket_expires ON rate_limit_bucket(expires_at);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE deletion_request ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limit_bucket ENABLE ROW LEVEL SECURITY;

-- Audit log: service role only
CREATE POLICY "audit_log_service" ON audit_log FOR ALL USING (false);

-- Deletion request: users can see their own
CREATE POLICY "deletion_request_own" ON deletion_request FOR SELECT USING (user_id = auth.uid());

-- Security audit log: service role only
CREATE POLICY "security_audit_service_only" ON security_audit_log FOR ALL USING (false);

-- Rate limit bucket: public access for distributed rate limiting
CREATE POLICY "rate_limit_read" ON rate_limit_bucket FOR SELECT USING (true);
CREATE POLICY "rate_limit_insert" ON rate_limit_bucket FOR INSERT WITH CHECK (true);
CREATE POLICY "rate_limit_update" ON rate_limit_bucket FOR UPDATE USING (true);

-- API logs: disable RLS (service role handles all operations)
ALTER TABLE api_logs DISABLE ROW LEVEL SECURITY;

-- =============================================
-- TRIGGERS
-- =============================================
CREATE TRIGGER trigger_deletion_request_updated_at
  BEFORE UPDATE ON deletion_request
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- FUNCTIONS
-- =============================================

-- Function to clean old API logs (keep last 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_api_logs()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM api_logs WHERE created_at < NOW() - INTERVAL '30 days';
END;
$$;

-- =============================================
-- VIEW: api_logs_summary
-- Analytics summary view
-- =============================================
CREATE OR REPLACE VIEW api_logs_summary AS
SELECT 
  date_trunc('hour', created_at) as hour,
  path,
  method,
  COUNT(*) as request_count,
  COUNT(*) FILTER (WHERE status_code >= 400) as error_count,
  AVG(response_time)::INTEGER as avg_response_time,
  PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY response_time)::INTEGER as p95_response_time,
  MIN(response_time) as min_response_time,
  MAX(response_time) as max_response_time
FROM api_logs
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY date_trunc('hour', created_at), path, method
ORDER BY hour DESC;

COMMENT ON TABLE audit_log IS 'Immutable audit trail for all actions';
COMMENT ON TABLE deletion_request IS 'GDPR compliance deletion requests';
COMMENT ON TABLE api_logs IS 'API request logs for monitoring';
COMMENT ON TABLE security_audit_log IS 'Security event audit log';
COMMENT ON TABLE rate_limit_bucket IS 'Distributed rate limiting storage';
