-- Campaigns table for marketing and engagement campaigns
CREATE TABLE IF NOT EXISTS campaign (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL DEFAULT 'email' CHECK (type IN ('email', 'push', 'in_app')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'active', 'paused', 'completed')),
  target_audience TEXT NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'free', 'pro', 'premium', 'inactive', 'new')),
  target_count INTEGER DEFAULT 0,
  sent_count INTEGER DEFAULT 0,
  open_rate DECIMAL(5,2) DEFAULT 0,
  click_rate DECIMAL(5,2) DEFAULT 0,
  scheduled_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_campaign_status ON campaign(status);
CREATE INDEX IF NOT EXISTS idx_campaign_type ON campaign(type);
CREATE INDEX IF NOT EXISTS idx_campaign_created_at ON campaign(created_at DESC);

-- Enable RLS
ALTER TABLE campaign ENABLE ROW LEVEL SECURITY;

-- Admin-only access policy
CREATE POLICY "Admin access to campaigns" ON campaign
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_admin_role
      WHERE user_id = auth.uid()
      AND role_key IN ('super_admin', 'admin')
    )
  );

-- Comment
COMMENT ON TABLE campaign IS 'Marketing and engagement campaigns for email, push, and in-app messages';
