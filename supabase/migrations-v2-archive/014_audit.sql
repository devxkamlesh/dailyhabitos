-- =============================================
-- 014: Audit Domain
-- audit_log, deletion_request
-- =============================================

-- Audit Log (immutable)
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

-- Deletion Request (GDPR compliance)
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

-- Indexes
CREATE INDEX idx_audit_log_actor ON audit_log(actor_id, created_at DESC);
CREATE INDEX idx_audit_log_target ON audit_log(target_type, target_id);
CREATE INDEX idx_audit_log_action ON audit_log(action, created_at DESC);
CREATE INDEX idx_audit_log_date ON audit_log(created_at DESC);

CREATE INDEX idx_deletion_request_user ON deletion_request(user_id);
CREATE INDEX idx_deletion_request_status ON deletion_request(status, scheduled_at);

-- RLS
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE deletion_request ENABLE ROW LEVEL SECURITY;

-- Audit log: read-only for admins via service role
CREATE POLICY "audit_log_service" ON audit_log FOR ALL USING (false);

-- Deletion request: users can see their own
CREATE POLICY "deletion_request_own" ON deletion_request FOR SELECT USING (user_id = auth.uid());
