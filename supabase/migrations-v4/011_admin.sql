-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 011_admin.sql
-- Domain: Admin
-- V4 CHANGES: single `app_config` table (merges v3 system_config + system_setting)
-- =============================================

CREATE TABLE admin_role (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  permissions JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE user_admin_role (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  role_key VARCHAR(50) NOT NULL REFERENCES admin_role(key),
  granted_by UUID REFERENCES "user"(id),
  granted_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  expires_at TIMESTAMPTZ,
  CONSTRAINT unique_user_role UNIQUE (user_id, role_key)
);

CREATE TABLE feature_flag (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  is_enabled BOOLEAN DEFAULT false,
  rollout_percentage INTEGER DEFAULT 0 CHECK (rollout_percentage >= 0 AND rollout_percentage <= 100),
  target_plans TEXT[],
  target_users UUID[],
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- V4: single config store (replaces system_config + system_setting)
CREATE TABLE app_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) NOT NULL UNIQUE,
  value JSONB NOT NULL DEFAULT '{}',
  description TEXT,
  category TEXT NOT NULL DEFAULT 'general',
  is_public BOOLEAN NOT NULL DEFAULT false,   -- public configs readable by anyone
  version INTEGER DEFAULT 1,
  updated_by UUID REFERENCES "user"(id),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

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

-- Indexes
CREATE INDEX idx_user_admin_role_user ON user_admin_role(user_id);
CREATE INDEX idx_feature_flag_enabled ON feature_flag(is_enabled);
CREATE INDEX idx_app_config_category ON app_config(category);
CREATE INDEX idx_app_config_public ON app_config(is_public) WHERE is_public = true;
CREATE INDEX idx_custom_tag_active ON custom_tag(is_active) WHERE is_active = true;
CREATE INDEX idx_user_custom_tag_user ON user_custom_tag(user_id);
CREATE INDEX idx_user_custom_tag_tag ON user_custom_tag(tag_id);
CREATE INDEX idx_saved_segment_created_by ON admin_saved_segment(created_by);

-- RLS
ALTER TABLE admin_role ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_admin_role ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_flag ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_tag ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_custom_tag ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_saved_segment ENABLE ROW LEVEL SECURITY;

-- service-role-only tables
CREATE POLICY "admin_role_service" ON admin_role FOR ALL USING (false);
CREATE POLICY "user_admin_role_service" ON user_admin_role FOR ALL USING (false);
CREATE POLICY "feature_flag_service" ON feature_flag FOR ALL USING (false);

-- app_config: public read for public keys, admin manage
CREATE POLICY "app_config_public_read" ON app_config FOR SELECT USING (is_public = true);
CREATE POLICY "app_config_admin_all" ON app_config FOR ALL USING (
  EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
);

CREATE POLICY "custom_tag_read_active" ON custom_tag FOR SELECT USING (is_active = true);
CREATE POLICY "custom_tag_admin_manage" ON custom_tag FOR ALL USING (
  EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
);
CREATE POLICY "user_custom_tag_read" ON user_custom_tag FOR SELECT USING (true);
CREATE POLICY "user_custom_tag_admin_manage" ON user_custom_tag FOR ALL USING (
  EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
);
CREATE POLICY "saved_segment_read" ON admin_saved_segment FOR SELECT USING (
  created_by = auth.uid() OR is_shared = true
);
CREATE POLICY "saved_segment_manage" ON admin_saved_segment FOR ALL USING (
  created_by = auth.uid() AND EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
);

-- Triggers
CREATE TRIGGER trigger_feature_flag_updated_at BEFORE UPDATE ON feature_flag
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_app_config_updated_at BEFORE UPDATE ON app_config
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_custom_tag_updated_at BEFORE UPDATE ON custom_tag
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_saved_segment_updated_at BEFORE UPDATE ON admin_saved_segment
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE app_config IS 'V4 unified config store (merges system_config + system_setting)';
