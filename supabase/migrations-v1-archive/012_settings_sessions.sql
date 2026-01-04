-- =============================================
-- 012: Settings Sessions & Account Management
-- user_sessions, export_logs, deletion_requests
-- =============================================

-- User sessions table for session management
CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_name VARCHAR(100),
  device_type VARCHAR(30),
  browser VARCHAR(50),
  ip_address VARCHAR(45),
  location VARCHAR(100),
  last_active TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  is_current BOOLEAN DEFAULT false
);

-- Data export logs
CREATE TABLE export_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  export_type VARCHAR(20) NOT NULL,
  format VARCHAR(10) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  file_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Account deletion requests
CREATE TABLE deletion_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason TEXT,
  scheduled_at TIMESTAMPTZ NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Indexes
CREATE INDEX idx_user_sessions_user ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_active ON user_sessions(last_active);
CREATE INDEX idx_export_logs_user ON export_logs(user_id);
CREATE INDEX idx_deletion_requests_user ON deletion_requests(user_id);

-- RLS
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE export_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE deletion_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sessions" ON user_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own sessions" ON user_sessions FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Users can view own exports" ON export_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own exports" ON export_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own deletion requests" ON deletion_requests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own deletion requests" ON deletion_requests FOR ALL USING (auth.uid() = user_id);
