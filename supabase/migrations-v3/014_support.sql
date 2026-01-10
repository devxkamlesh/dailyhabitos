-- =============================================
-- Daily Habit OS - Database Schema V3
-- Migration: 014_support.sql
-- Domain: Support (feature_request, feature_vote, contact_submission, cron_job, cron_job_log, status_*)
-- Version: 3.0.0
-- Date: January 10, 2026
-- =============================================

-- =============================================
-- TABLE: feature_request
-- User feature requests
-- =============================================
CREATE TABLE feature_request (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'considering', 'planned', 'in-progress', 'completed', 'rejected')),
  votes INTEGER NOT NULL DEFAULT 0,
  quarter VARCHAR(10),
  submitted_by UUID REFERENCES user_profile(id) ON DELETE SET NULL,
  submitted_email VARCHAR(255),
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- TABLE: feature_vote
-- Feature request votes
-- =============================================
CREATE TABLE feature_vote (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_id UUID NOT NULL REFERENCES feature_request(id) ON DELETE CASCADE,
  user_id UUID REFERENCES user_profile(id) ON DELETE CASCADE,
  voter_ip VARCHAR(45),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(feature_id, user_id),
  UNIQUE(feature_id, voter_ip)
);

-- =============================================
-- TABLE: contact_submission
-- Contact form submissions
-- =============================================
CREATE TABLE contact_submission (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  reason VARCHAR(50) NOT NULL DEFAULT 'general',
  message TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in-progress', 'resolved', 'spam')),
  admin_notes TEXT,
  resolved_by UUID REFERENCES user_profile(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- TABLE: cron_job
-- Scheduled tasks configuration
-- =============================================
CREATE TABLE cron_job (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  schedule TEXT NOT NULL,
  endpoint TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'error')),
  last_run TIMESTAMPTZ,
  next_run TIMESTAMPTZ,
  last_status TEXT CHECK (last_status IN ('success', 'failed', 'running')),
  last_duration INTEGER,
  last_error TEXT,
  error_count INTEGER DEFAULT 0,
  retry_count INTEGER DEFAULT 3,
  timeout_seconds INTEGER DEFAULT 300,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: cron_job_log
-- Cron job execution history
-- =============================================
CREATE TABLE cron_job_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES cron_job(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'running', 'timeout')),
  duration INTEGER,
  error_message TEXT,
  output TEXT,
  triggered_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: status_service
-- Services monitored on status page
-- =============================================
CREATE TABLE status_service (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  icon VARCHAR(50) DEFAULT 'server',
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- TABLE: status_check
-- Service health check results
-- =============================================
CREATE TABLE status_check (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID NOT NULL REFERENCES status_service(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL CHECK (status IN ('operational', 'degraded', 'outage', 'maintenance')),
  response_time_ms INTEGER,
  checked_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- TABLE: status_incident
-- Incident reports
-- =============================================
CREATE TABLE status_incident (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'investigating' CHECK (status IN ('investigating', 'identified', 'monitoring', 'resolved')),
  severity VARCHAR(20) NOT NULL DEFAULT 'minor' CHECK (severity IN ('minor', 'major', 'critical')),
  created_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- TABLE: status_incident_update
-- Incident timeline updates
-- =============================================
CREATE TABLE status_incident_update (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES status_incident(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('investigating', 'identified', 'monitoring', 'resolved')),
  created_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- TABLE: status_incident_service
-- Affected services for incidents
-- =============================================
CREATE TABLE status_incident_service (
  incident_id UUID NOT NULL REFERENCES status_incident(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES status_service(id) ON DELETE CASCADE,
  PRIMARY KEY (incident_id, service_id)
);

-- =============================================
-- TABLE: status_maintenance
-- Scheduled maintenance windows
-- =============================================
CREATE TABLE status_maintenance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  scheduled_start TIMESTAMPTZ NOT NULL,
  scheduled_end TIMESTAMPTZ NOT NULL,
  actual_start TIMESTAMPTZ,
  actual_end TIMESTAMPTZ,
  status VARCHAR(20) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled')),
  created_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_feature_request_status ON feature_request(status);
CREATE INDEX idx_feature_request_category ON feature_request(category);
CREATE INDEX idx_feature_request_votes ON feature_request(votes DESC);
CREATE INDEX idx_feature_vote_feature ON feature_vote(feature_id);

CREATE INDEX idx_contact_submission_status ON contact_submission(status);
CREATE INDEX idx_contact_submission_reason ON contact_submission(reason);
CREATE INDEX idx_contact_submission_created ON contact_submission(created_at DESC);
CREATE INDEX idx_contact_submission_email ON contact_submission(email);

CREATE INDEX idx_cron_job_status ON cron_job(status);
CREATE INDEX idx_cron_job_next_run ON cron_job(next_run);
CREATE INDEX idx_cron_job_log_job_id ON cron_job_log(job_id);
CREATE INDEX idx_cron_job_log_created_at ON cron_job_log(created_at DESC);

CREATE INDEX idx_status_check_service ON status_check(service_id, checked_at DESC);
CREATE INDEX idx_status_check_time ON status_check(checked_at DESC);
CREATE INDEX idx_status_incident_status ON status_incident(status, created_at DESC);
CREATE INDEX idx_status_incident_update_incident ON status_incident_update(incident_id, created_at DESC);
CREATE INDEX idx_status_maintenance_schedule ON status_maintenance(scheduled_start, scheduled_end);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE feature_request ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_vote ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_submission ENABLE ROW LEVEL SECURITY;
ALTER TABLE cron_job ENABLE ROW LEVEL SECURITY;
ALTER TABLE cron_job_log ENABLE ROW LEVEL SECURITY;

-- Disable RLS for public status page
ALTER TABLE status_service DISABLE ROW LEVEL SECURITY;
ALTER TABLE status_check DISABLE ROW LEVEL SECURITY;
ALTER TABLE status_incident DISABLE ROW LEVEL SECURITY;
ALTER TABLE status_incident_update DISABLE ROW LEVEL SECURITY;
ALTER TABLE status_incident_service DISABLE ROW LEVEL SECURITY;
ALTER TABLE status_maintenance DISABLE ROW LEVEL SECURITY;

-- Feature requests: public read, anyone can submit
CREATE POLICY "Anyone can view public features" ON feature_request FOR SELECT USING (is_public = true);
CREATE POLICY "Anyone can submit features" ON feature_request FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can manage features" ON feature_request FOR ALL USING (
  EXISTS (
    SELECT 1 FROM user_admin_role 
    WHERE user_id = auth.uid() 
    AND role_key IN ('super_admin', 'admin')
  )
);

-- Feature votes: public read, anyone can vote
CREATE POLICY "Users can view votes" ON feature_vote FOR SELECT USING (true);
CREATE POLICY "Users can vote" ON feature_vote FOR INSERT WITH CHECK (true);

-- Contact submissions: anyone can submit, admins can manage
CREATE POLICY "Anyone can submit contact" ON contact_submission FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can manage contacts" ON contact_submission FOR ALL USING (
  EXISTS (
    SELECT 1 FROM user_admin_role 
    WHERE user_id = auth.uid() 
    AND role_key IN ('super_admin', 'admin')
  )
);

-- Cron jobs: admin only
CREATE POLICY "Admin access to cron_job" ON cron_job FOR ALL USING (
  EXISTS (
    SELECT 1 FROM user_admin_role
    WHERE user_id = auth.uid()
    AND role_key IN ('super_admin', 'admin')
  )
);
CREATE POLICY "Admin access to cron_job_log" ON cron_job_log FOR ALL USING (
  EXISTS (
    SELECT 1 FROM user_admin_role
    WHERE user_id = auth.uid()
    AND role_key IN ('super_admin', 'admin')
  )
);

-- =============================================
-- TRIGGERS
-- =============================================
CREATE TRIGGER trigger_feature_request_updated_at
  BEFORE UPDATE ON feature_request
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_contact_submission_updated_at
  BEFORE UPDATE ON contact_submission
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_cron_job_updated_at
  BEFORE UPDATE ON cron_job
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_status_incident_updated_at
  BEFORE UPDATE ON status_incident
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- FUNCTION: Increment feature votes
-- =============================================
CREATE OR REPLACE FUNCTION increment_feature_votes()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE feature_request SET votes = votes + 1, updated_at = NOW() WHERE id = NEW.feature_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_increment_feature_votes
  AFTER INSERT ON feature_vote
  FOR EACH ROW EXECUTE FUNCTION increment_feature_votes();

COMMENT ON TABLE feature_request IS 'User feature requests and roadmap items';
COMMENT ON TABLE feature_vote IS 'Feature request votes';
COMMENT ON TABLE contact_submission IS 'Contact form submissions';
COMMENT ON TABLE cron_job IS 'Scheduled tasks configuration';
COMMENT ON TABLE cron_job_log IS 'Cron job execution history';
COMMENT ON TABLE status_service IS 'Services monitored on status page';
COMMENT ON TABLE status_check IS 'Service health check results';
COMMENT ON TABLE status_incident IS 'Incident reports';
COMMENT ON TABLE status_incident_update IS 'Incident timeline updates';
COMMENT ON TABLE status_maintenance IS 'Scheduled maintenance windows';
