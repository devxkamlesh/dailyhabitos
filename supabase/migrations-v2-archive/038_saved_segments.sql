-- ============================================
-- SAVED SEGMENTS FOR USER HUB
-- Admin-saved filter combinations for quick access
-- ============================================

CREATE TABLE IF NOT EXISTS admin_saved_segment (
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
CREATE INDEX idx_saved_segment_created_by ON admin_saved_segment(created_by);
CREATE INDEX idx_saved_segment_shared ON admin_saved_segment(is_shared) WHERE is_shared = true;

-- RLS
ALTER TABLE admin_saved_segment ENABLE ROW LEVEL SECURITY;

-- Admins can see their own segments and shared segments
CREATE POLICY "Admins can see own and shared segments" ON admin_saved_segment
  FOR SELECT USING (
    created_by = auth.uid() OR is_shared = true
  );

-- Admins can manage their own segments
CREATE POLICY "Admins can manage own segments" ON admin_saved_segment
  FOR ALL USING (
    created_by = auth.uid() AND
    EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
  );

-- Updated at trigger
CREATE TRIGGER update_saved_segment_updated_at
  BEFORE UPDATE ON admin_saved_segment
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default segments
INSERT INTO admin_saved_segment (name, description, filters, icon, color, created_by, is_shared, sort_order)
SELECT 
  'Pro Users Without Tags',
  'Pro subscribers who have no custom tags assigned',
  '{"plans": ["pro"], "hasNoTags": true}'::jsonb,
  'crown',
  '#3B82F6',
  id,
  true,
  1
FROM "user" WHERE email = 'kamleshgchoudhary007@gmail.com'
ON CONFLICT DO NOTHING;

INSERT INTO admin_saved_segment (name, description, filters, icon, color, created_by, is_shared, sort_order)
SELECT 
  'At Risk Users',
  'Users who were active but are now dormant',
  '{"activity": "dormant"}'::jsonb,
  'alert-triangle',
  '#EAB308',
  id,
  true,
  2
FROM "user" WHERE email = 'kamleshgchoudhary007@gmail.com'
ON CONFLICT DO NOTHING;

INSERT INTO admin_saved_segment (name, description, filters, icon, color, created_by, is_shared, sort_order)
SELECT 
  'Power Users',
  'Users with 7+ day streaks',
  '{"streakStatus": "on_fire"}'::jsonb,
  'flame',
  '#F97316',
  id,
  true,
  3
FROM "user" WHERE email = 'kamleshgchoudhary007@gmail.com'
ON CONFLICT DO NOTHING;

INSERT INTO admin_saved_segment (name, description, filters, icon, color, created_by, is_shared, sort_order)
SELECT 
  'New This Week',
  'Users who joined in the last 7 days',
  '{"joinedAfter": "7d"}'::jsonb,
  'user-plus',
  '#22C55E',
  id,
  true,
  4
FROM "user" WHERE email = 'kamleshgchoudhary007@gmail.com'
ON CONFLICT DO NOTHING;
