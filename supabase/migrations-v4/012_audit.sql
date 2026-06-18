-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 012_audit.sql
-- Domain: Audit
-- V4 CHANGES: NO rate_limit_bucket — rate limiting moved to edge/Upstash
--             (removes a per-request write lock on Postgres).
-- =============================================

CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES "user"(id),
  actor_type VARCHAR(20) NOT NULL CHECK (actor_type IN ('user','admin','system','cron')),
  action VARCHAR(100) NOT NULL,
  target_type VARCHAR(50) NOT NULL,
  target_id UUID,
  metadata JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE deletion_request (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','cancelled','failed')),
  reason TEXT,
  scheduled_at TIMESTAMPTZ NOT NULL,
  processed_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE UNIQUE INDEX idx_deletion_request_pending ON deletion_request(user_id) WHERE status = 'pending';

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

-- Indexes
CREATE INDEX idx_audit_log_actor ON audit_log(actor_id, created_at DESC);
CREATE INDEX idx_audit_log_target ON audit_log(target_type, target_id);
CREATE INDEX idx_audit_log_action ON audit_log(action, created_at DESC);
CREATE INDEX idx_deletion_request_status ON deletion_request(status, scheduled_at);
CREATE INDEX idx_api_logs_created_at ON api_logs(created_at DESC);
CREATE INDEX idx_api_logs_path_status ON api_logs(path, status_code);
CREATE INDEX idx_api_logs_errors ON api_logs(status_code, created_at DESC) WHERE status_code >= 400;
CREATE INDEX idx_security_audit_log_type ON security_audit_log(event_type, created_at DESC);

-- RLS
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE deletion_request ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_logs DISABLE ROW LEVEL SECURITY;  -- service-role only writes

CREATE POLICY "audit_log_service" ON audit_log FOR ALL USING (false);
CREATE POLICY "deletion_request_own" ON deletion_request FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "security_audit_service_only" ON security_audit_log FOR ALL USING (false);

CREATE TRIGGER trigger_deletion_request_updated_at BEFORE UPDATE ON deletion_request
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Maintenance: trim old API logs (call from cron)
CREATE OR REPLACE FUNCTION cleanup_old_api_logs()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  DELETE FROM api_logs WHERE created_at < NOW() - INTERVAL '30 days';
END;
$$;

COMMENT ON TABLE audit_log IS 'Immutable audit trail';
COMMENT ON TABLE api_logs IS 'API request logs (trim via cleanup_old_api_logs)';
COMMENT ON SCHEMA public IS 'V4: rate limiting handled at edge, not in DB';
