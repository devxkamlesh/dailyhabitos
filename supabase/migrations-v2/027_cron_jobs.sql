-- Cron Jobs table for scheduled tasks management
CREATE TABLE IF NOT EXISTS cron_job (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  schedule TEXT NOT NULL, -- Cron expression (e.g., "0 0 * * *")
  endpoint TEXT, -- API endpoint to call
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'error')),
  last_run TIMESTAMPTZ,
  next_run TIMESTAMPTZ,
  last_status TEXT CHECK (last_status IN ('success', 'failed', 'running')),
  last_duration INTEGER, -- Duration in milliseconds
  last_error TEXT,
  error_count INTEGER DEFAULT 0,
  retry_count INTEGER DEFAULT 3,
  timeout_seconds INTEGER DEFAULT 300,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cron Job Logs for execution history
CREATE TABLE IF NOT EXISTS cron_job_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES cron_job(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'running', 'timeout')),
  duration INTEGER, -- Duration in milliseconds
  error_message TEXT,
  output TEXT, -- Optional output/result
  triggered_by UUID REFERENCES auth.users(id), -- NULL if triggered by scheduler
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_cron_job_status ON cron_job(status);
CREATE INDEX IF NOT EXISTS idx_cron_job_next_run ON cron_job(next_run);
CREATE INDEX IF NOT EXISTS idx_cron_job_log_job_id ON cron_job_log(job_id);
CREATE INDEX IF NOT EXISTS idx_cron_job_log_created_at ON cron_job_log(created_at DESC);

-- Enable RLS
ALTER TABLE cron_job ENABLE ROW LEVEL SECURITY;
ALTER TABLE cron_job_log ENABLE ROW LEVEL SECURITY;

-- Admin-only access policies
CREATE POLICY "Admin access to cron_job" ON cron_job
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_admin_role
      WHERE user_id = auth.uid()
      AND role_key IN ('super_admin', 'admin')
    )
  );

CREATE POLICY "Admin access to cron_job_log" ON cron_job_log
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_admin_role
      WHERE user_id = auth.uid()
      AND role_key IN ('super_admin', 'admin')
    )
  );

-- Seed default cron jobs
INSERT INTO cron_job (name, description, schedule, endpoint, status) VALUES
  ('Reset Daily Streaks', 'Check and reset streaks for users who missed their habits yesterday', '0 0 * * *', '/api/cron/reset-streaks', 'active'),
  ('Send Reminder Notifications', 'Send push notifications to remind users about their habits', '0 8,12,18 * * *', '/api/cron/send-reminders', 'active'),
  ('Process Subscription Renewals', 'Check and process subscription renewals and expirations', '0 1 * * *', '/api/cron/process-subscriptions', 'active'),
  ('Clean Old API Logs', 'Delete API logs older than 30 days to save storage', '0 3 * * 0', '/api/cron/clean-logs', 'active'),
  ('Calculate Weekly Stats', 'Generate weekly statistics and leaderboards', '0 0 * * 1', '/api/cron/weekly-stats', 'active'),
  ('Send Weekly Digest', 'Send weekly progress digest emails to users', '0 9 * * 1', '/api/cron/weekly-digest', 'active'),
  ('Expire Inactive Sessions', 'Clean up sessions that have been inactive for more than 24 hours', '0 */6 * * *', '/api/cron/expire-sessions', 'active'),
  ('Award Daily Login Bonus', 'Award coins to users who logged in today', '59 23 * * *', '/api/cron/daily-bonus', 'active')
ON CONFLICT DO NOTHING;

-- Comments
COMMENT ON TABLE cron_job IS 'Scheduled tasks/cron jobs configuration';
COMMENT ON TABLE cron_job_log IS 'Execution history for cron jobs';
