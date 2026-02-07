-- =============================================
-- Daily Habit OS - Database Schema V3
-- Migration: 011_admin.sql
-- Domain: Admin (admin_role, user_admin_role, feature_flag, system_config, system_setting, custom_tag, user_custom_tag, admin_saved_segment)
-- Version: 3.0.0
-- Date: January 10, 2026
-- =============================================

-- =============================================
-- TABLE: admin_role
-- Admin role definitions
-- =============================================
CREATE TABLE admin_role (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  permissions JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- TABLE: user_admin_role
-- User admin role assignments
-- =============================================
CREATE TABLE user_admin_role (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  role_key VARCHAR(50) NOT NULL REFERENCES admin_role(key),
  granted_by UUID REFERENCES "user"(id),
  granted_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  expires_at TIMESTAMPTZ,
  CONSTRAINT unique_user_role UNIQUE (user_id, role_key)
);

-- =============================================
-- TABLE: feature_flag
-- Feature toggles for gradual rollout
-- =============================================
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

-- =============================================
-- TABLE: system_config
-- System configuration (JSON values)
-- =============================================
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

-- =============================================
-- TABLE: system_setting
-- Key-value store for app configuration
-- =============================================
CREATE TABLE system_setting (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'general',
  is_public BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: custom_tag
-- Admin-assignable user tags (Creator, VIP, Beta Tester, etc.)
-- =============================================
CREATE TABLE custom_tag (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  icon VARCHAR(50) NOT NULL DEFAULT 'star',
  color VARCHAR(20) NOT NULL DEFAULT '#6366f1',
  bg_color VARCHAR(20) NOT NULL DEFAULT '#6366f1',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================
-- TABLE: user_custom_tag
-- User tag assignments
-- =============================================
CREATE TABLE user_custom_tag (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES custom_tag(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  note TEXT,
  UNIQUE(user_id, tag_id)
);

-- =============================================
-- TABLE: admin_saved_segment
-- Saved user filter combinations for admin
-- =============================================
CREATE TABLE admin_saved_segment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  filters JSONB NOT NULL DEFAULT '{}',
  icon VARCHAR(50) DEFAULT 'users',
  color VARCHAR(20) DEFAULT '#6366f1',
  created_by UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  is_shared BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_user_admin_role_user ON user_admin_role(user_id);
CREATE INDEX idx_feature_flag_enabled ON feature_flag(is_enabled);
CREATE INDEX idx_system_setting_key ON system_setting(key);
CREATE INDEX idx_system_setting_category ON system_setting(category);
CREATE INDEX idx_system_setting_public ON system_setting(is_public) WHERE is_public = true;
CREATE INDEX idx_custom_tag_active ON custom_tag(is_active) WHERE is_active = true;
CREATE INDEX idx_custom_tag_sort ON custom_tag(sort_order);
CREATE INDEX idx_user_custom_tag_user ON user_custom_tag(user_id);
CREATE INDEX idx_user_custom_tag_tag ON user_custom_tag(tag_id);
CREATE INDEX idx_saved_segment_created_by ON admin_saved_segment(created_by);
CREATE INDEX idx_saved_segment_shared ON admin_saved_segment(is_shared) WHERE is_shared = true;

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE admin_role ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_admin_role ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_flag ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_setting ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_tag ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_custom_tag ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_saved_segment ENABLE ROW LEVEL SECURITY;

-- Admin tables: service role only
CREATE POLICY "admin_role_service" ON admin_role FOR ALL USING (false);
CREATE POLICY "user_admin_role_service" ON user_admin_role FOR ALL USING (false);
CREATE POLICY "feature_flag_service" ON feature_flag FOR ALL USING (false);
CREATE POLICY "system_config_service" ON system_config FOR ALL USING (false);

-- System settings: admin all, public read
CREATE POLICY "system_setting_admin_all" ON system_setting FOR ALL USING (
  EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
);
CREATE POLICY "system_setting_public_read" ON system_setting FOR SELECT USING (is_public = true);

-- Custom tags: anyone can read active, admins can manage
CREATE POLICY "Anyone can read active tags" ON custom_tag FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage tags" ON custom_tag FOR ALL USING (
  EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
);

-- User custom tags: anyone can see, admins can manage
CREATE POLICY "Users can see own tags" ON user_custom_tag FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Anyone can see user tags" ON user_custom_tag FOR SELECT USING (true);
CREATE POLICY "Admins can manage user tags" ON user_custom_tag FOR ALL USING (
  EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
);

-- Saved segments: admins can see own and shared
CREATE POLICY "Admins can see own and shared segments" ON admin_saved_segment FOR SELECT USING (
  created_by = auth.uid() OR is_shared = true
);
CREATE POLICY "Admins can manage own segments" ON admin_saved_segment FOR ALL USING (
  created_by = auth.uid() AND
  EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
);

-- =============================================
-- TRIGGERS
-- =============================================
CREATE TRIGGER trigger_feature_flag_updated_at
  BEFORE UPDATE ON feature_flag
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_system_config_updated_at
  BEFORE UPDATE ON system_config
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_system_setting_updated_at
  BEFORE UPDATE ON system_setting
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_custom_tag_updated_at
  BEFORE UPDATE ON custom_tag
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_saved_segment_updated_at
  BEFORE UPDATE ON admin_saved_segment
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE admin_role IS 'Admin role definitions';
COMMENT ON TABLE user_admin_role IS 'User admin role assignments';
COMMENT ON TABLE feature_flag IS 'Feature toggles for gradual rollout';
COMMENT ON TABLE system_config IS 'System configuration (JSON values)';
COMMENT ON TABLE system_setting IS 'Key-value store for app configuration';
COMMENT ON TABLE custom_tag IS 'Admin-assignable user tags';
COMMENT ON TABLE user_custom_tag IS 'User tag assignments';
COMMENT ON TABLE admin_saved_segment IS 'Saved user filter combinations for admin';
