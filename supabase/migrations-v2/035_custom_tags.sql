-- ============================================
-- CUSTOM TAGS SYSTEM
-- Admin-assignable tags for users (Creator, VIP, Beta Tester, etc.)
-- These are NOT purchasable - only assigned by admins
-- ============================================

-- Custom Tag Definitions
CREATE TABLE IF NOT EXISTS custom_tag (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  icon VARCHAR(50) NOT NULL DEFAULT 'star', -- Lucide icon name
  color VARCHAR(20) NOT NULL DEFAULT '#6366f1', -- Hex color
  bg_color VARCHAR(20) NOT NULL DEFAULT '#6366f1', -- Background color
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- User Tag Assignments
CREATE TABLE IF NOT EXISTS user_custom_tag (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES custom_tag(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ, -- NULL = permanent
  note TEXT, -- Admin note for why assigned
  UNIQUE(user_id, tag_id)
);

-- Indexes
CREATE INDEX idx_custom_tag_active ON custom_tag(is_active) WHERE is_active = true;
CREATE INDEX idx_custom_tag_sort ON custom_tag(sort_order);
CREATE INDEX idx_user_custom_tag_user ON user_custom_tag(user_id);
CREATE INDEX idx_user_custom_tag_tag ON user_custom_tag(tag_id);

-- RLS
ALTER TABLE custom_tag ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_custom_tag ENABLE ROW LEVEL SECURITY;

-- Anyone can read active tags
CREATE POLICY "Anyone can read active tags" ON custom_tag
  FOR SELECT USING (is_active = true);

-- Only admins can manage tags
CREATE POLICY "Admins can manage tags" ON custom_tag
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
  );

-- Users can see their own tags
CREATE POLICY "Users can see own tags" ON user_custom_tag
  FOR SELECT USING (user_id = auth.uid());

-- Anyone can see user tags (for profile display)
CREATE POLICY "Anyone can see user tags" ON user_custom_tag
  FOR SELECT USING (true);

-- Only admins can assign/remove tags
CREATE POLICY "Admins can manage user tags" ON user_custom_tag
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
  );

-- Updated at trigger
CREATE TRIGGER update_custom_tag_updated_at
  BEFORE UPDATE ON custom_tag
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default tags
INSERT INTO custom_tag (name, description, icon, color, bg_color, sort_order) VALUES
  ('Creator', 'Content creator or influencer', 'sparkles', '#F59E0B', '#F59E0B', 1),
  ('Beta Tester', 'Early beta tester', 'flask-conical', '#8B5CF6', '#8B5CF6', 2),
  ('VIP', 'Very Important Person', 'crown', '#EAB308', '#EAB308', 3),
  ('Contributor', 'Open source contributor', 'git-branch', '#10B981', '#10B981', 4),
  ('Moderator', 'Community moderator', 'shield', '#3B82F6', '#3B82F6', 5),
  ('Verified', 'Verified account', 'badge-check', '#06B6D4', '#06B6D4', 6),
  ('OG', 'Original member', 'flame', '#EF4444', '#EF4444', 7),
  ('Supporter', 'Early supporter', 'heart', '#EC4899', '#EC4899', 8)
ON CONFLICT (name) DO NOTHING;
