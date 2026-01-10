-- =============================================
-- 013: Admin Domain
-- admin_role, user_admin_role, feature_flag, system_config
-- =============================================

-- Admin Role
CREATE TABLE admin_role (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  permissions JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- User Admin Role
CREATE TABLE user_admin_role (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  role_key VARCHAR(50) NOT NULL REFERENCES admin_role(key),
  granted_by UUID REFERENCES "user"(id),
  granted_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  expires_at TIMESTAMPTZ,
  CONSTRAINT unique_user_role UNIQUE (user_id, role_key)
);

-- Feature Flag
CREATE TABLE feature_flag (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  
  -- Status
  is_enabled BOOLEAN DEFAULT false,
  
  -- Rollout
  rollout_percentage INTEGER DEFAULT 0 CHECK (rollout_percentage >= 0 AND rollout_percentage <= 100),
  
  -- Targeting
  target_plans TEXT[],
  target_users UUID[],
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- System Config
CREATE TABLE system_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) NOT NULL UNIQUE,
  value JSONB NOT NULL,
  description TEXT,
  
  -- Versioning
  version INTEGER DEFAULT 1,
  
  -- Audit
  updated_by UUID REFERENCES "user"(id),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE INDEX idx_user_admin_role_user ON user_admin_role(user_id);
CREATE INDEX idx_feature_flag_enabled ON feature_flag(is_enabled);

-- RLS (admin tables have restricted access)
ALTER TABLE admin_role ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_admin_role ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_flag ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_config ENABLE ROW LEVEL SECURITY;

-- Only service role can access admin tables
CREATE POLICY "admin_role_service" ON admin_role FOR ALL USING (false);
CREATE POLICY "user_admin_role_service" ON user_admin_role FOR ALL USING (false);
CREATE POLICY "feature_flag_service" ON feature_flag FOR ALL USING (false);
CREATE POLICY "system_config_service" ON system_config FOR ALL USING (false);

-- Seed default roles
INSERT INTO admin_role (key, name, description, permissions) VALUES
('super_admin', 'Super Admin', 'Full system access', '["*"]'),
('admin', 'Admin', 'Standard admin access', '["users.read", "users.ban", "content.manage", "analytics.read"]'),
('moderator', 'Moderator', 'Content moderation', '["users.read", "content.moderate"]'),
('support', 'Support', 'Customer support', '["users.read", "orders.read", "subscriptions.read"]');
