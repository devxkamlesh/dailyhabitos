-- =============================================
-- System Status & Incident Tracking
-- =============================================

-- Service definitions table
CREATE TABLE IF NOT EXISTS status_service (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    icon VARCHAR(50) DEFAULT 'server',
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Service status history (for uptime tracking)
CREATE TABLE IF NOT EXISTS status_check (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID NOT NULL REFERENCES status_service(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL CHECK (status IN ('operational', 'degraded', 'outage', 'maintenance')),
    response_time_ms INTEGER,
    checked_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Incidents table
CREATE TABLE IF NOT EXISTS status_incident (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'investigating' CHECK (status IN ('investigating', 'identified', 'monitoring', 'resolved')),
    severity VARCHAR(20) NOT NULL DEFAULT 'minor' CHECK (severity IN ('minor', 'major', 'critical')),
    created_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Incident updates timeline
CREATE TABLE IF NOT EXISTS status_incident_update (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id UUID NOT NULL REFERENCES status_incident(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('investigating', 'identified', 'monitoring', 'resolved')),
    created_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Affected services for incidents
CREATE TABLE IF NOT EXISTS status_incident_service (
    incident_id UUID NOT NULL REFERENCES status_incident(id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES status_service(id) ON DELETE CASCADE,
    PRIMARY KEY (incident_id, service_id)
);

-- Scheduled maintenance
CREATE TABLE IF NOT EXISTS status_maintenance (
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

-- Maintenance affected services
CREATE TABLE IF NOT EXISTS status_maintenance_service (
    maintenance_id UUID NOT NULL REFERENCES status_maintenance(id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES status_service(id) ON DELETE CASCADE,
    PRIMARY KEY (maintenance_id, service_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_status_check_service ON status_check(service_id, checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_status_check_time ON status_check(checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_status_incident_status ON status_incident(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_status_incident_update_incident ON status_incident_update(incident_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_status_maintenance_schedule ON status_maintenance(scheduled_start, scheduled_end);

-- Disable RLS (public status page)
ALTER TABLE status_service DISABLE ROW LEVEL SECURITY;
ALTER TABLE status_check DISABLE ROW LEVEL SECURITY;
ALTER TABLE status_incident DISABLE ROW LEVEL SECURITY;
ALTER TABLE status_incident_update DISABLE ROW LEVEL SECURITY;
ALTER TABLE status_incident_service DISABLE ROW LEVEL SECURITY;
ALTER TABLE status_maintenance DISABLE ROW LEVEL SECURITY;
ALTER TABLE status_maintenance_service DISABLE ROW LEVEL SECURITY;

-- Seed default services
INSERT INTO status_service (name, description, icon, display_order) VALUES
    ('Web Application', 'Main web app, dashboard, and user interface', 'globe', 1),
    ('API', 'REST API and backend services', 'zap', 2),
    ('Database', 'PostgreSQL database and data storage', 'database', 3),
    ('Authentication', 'User login, signup, and session management', 'shield', 4),
    ('Push Notifications', 'Web push and mobile notifications', 'bell', 5),
    ('Email Service', 'Transactional emails and notifications', 'mail', 6),
    ('Calendar Sync', 'Google Calendar integration', 'calendar', 7),
    ('Real-time Updates', 'WebSocket connections for live data', 'activity', 8)
ON CONFLICT (name) DO NOTHING;

-- Comments
COMMENT ON TABLE status_service IS 'Services monitored on the status page';
COMMENT ON TABLE status_check IS 'Health check results for uptime tracking';
COMMENT ON TABLE status_incident IS 'Incident reports for service disruptions';
COMMENT ON TABLE status_incident_update IS 'Timeline updates for incidents';
COMMENT ON TABLE status_maintenance IS 'Scheduled maintenance windows';
