-- =============================================
-- 014: Audit Domain
-- audit_log, deletion_request, analytics_event, rate_limit_bucket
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

-- Analytics Event (behavioral tracking)
CREATE TABLE analytics_event (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  
  -- Event
  event_name VARCHAR(100) NOT NULL,
  event_category VARCHAR(50),
  
  -- Properties
  properties JSONB,
  
  -- Context
  page VARCHAR(200),
  referrer VARCHAR(500),
  device_type VARCHAR(20),
  browser VARCHAR(50),
  os VARCHAR(50),
  
  -- Session
  session_id VARCHAR(100),
  
  -- Timestamp
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Rate Limit Bucket (persistent rate limiting)
CREATE TABLE rate_limit_bucket (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Identifier
  key VARCHAR(255) NOT NULL,
  
  -- Bucket
  tokens INTEGER NOT NULL DEFAULT 0,
  last_refill TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Config
  max_tokens INTEGER NOT NULL,
  refill_rate INTEGER NOT NULL,
  refill_interval_seconds INTEGER NOT NULL,
  
  -- Expiry
  expires_at TIMESTAMPTZ NOT NULL,
  
  CONSTRAINT unique_rate_limit_key UNIQUE (key)
);

-- Indexes
CREATE INDEX idx_audit_log_actor ON audit_log(actor_id, created_at DESC);
CREATE INDEX idx_audit_log_target ON audit_log(target_type, target_id);
CREATE INDEX idx_audit_log_action ON audit_log(action, created_at DESC);
CREATE INDEX idx_audit_log_date ON audit_log(created_at DESC);

CREATE INDEX idx_deletion_request_user ON deletion_request(user_id);
CREATE INDEX idx_deletion_request_status ON deletion_request(status, scheduled_at);

CREATE INDEX idx_analytics_event_user ON analytics_event(user_id, created_at DESC);
CREATE INDEX idx_analytics_event_name ON analytics_event(event_name, created_at DESC);
CREATE INDEX idx_analytics_event_date ON analytics_event(created_at DESC);

CREATE INDEX idx_rate_limit_key ON rate_limit_bucket(key);
CREATE INDEX idx_rate_limit_expires ON rate_limit_bucket(expires_at);

-- RLS
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE deletion_request ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limit_bucket ENABLE ROW LEVEL SECURITY;

-- Audit log: read-only for admins via service role
CREATE POLICY "audit_log_service" ON audit_log FOR ALL USING (false);

-- Deletion request: users can see their own
CREATE POLICY "deletion_request_own" ON deletion_request FOR SELECT USING (user_id = auth.uid());

-- Analytics: service role only
CREATE POLICY "analytics_event_service" ON analytics_event FOR ALL USING (false);

-- Rate limit: service role only
CREATE POLICY "rate_limit_service" ON rate_limit_bucket FOR ALL USING (false);
