-- =============================================
-- 032: Newsletter System
-- Tables for newsletter subscriptions and campaigns
-- =============================================

-- 1. Newsletter Subscribers
CREATE TABLE IF NOT EXISTS newsletter_subscriber (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(100),
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed', 'bounced', 'complained')),
  source VARCHAR(50) DEFAULT 'website' CHECK (source IN ('website', 'signup', 'import', 'api')),
  user_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  
  -- Preferences
  preferences JSONB DEFAULT '{"product_updates": true, "tips": true, "promotions": true}',
  
  -- Tracking
  subscribed_at TIMESTAMPTZ DEFAULT NOW(),
  unsubscribed_at TIMESTAMPTZ,
  last_email_sent_at TIMESTAMPTZ,
  emails_received INTEGER DEFAULT 0,
  emails_opened INTEGER DEFAULT 0,
  emails_clicked INTEGER DEFAULT 0,
  
  -- Verification
  is_verified BOOLEAN DEFAULT false,
  verification_token VARCHAR(100),
  verified_at TIMESTAMPTZ,
  
  -- Metadata
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Newsletter Campaigns
CREATE TABLE IF NOT EXISTS newsletter_campaign (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  preview_text VARCHAR(200),
  content_html TEXT NOT NULL,
  content_text TEXT,
  
  -- Targeting
  target_audience VARCHAR(50) DEFAULT 'all' CHECK (target_audience IN ('all', 'active', 'new', 'custom')),
  target_filter JSONB DEFAULT '{}',
  
  -- Status
  status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'sent', 'cancelled')),
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  
  -- Stats
  total_recipients INTEGER DEFAULT 0,
  emails_sent INTEGER DEFAULT 0,
  emails_delivered INTEGER DEFAULT 0,
  emails_opened INTEGER DEFAULT 0,
  emails_clicked INTEGER DEFAULT 0,
  emails_bounced INTEGER DEFAULT 0,
  emails_unsubscribed INTEGER DEFAULT 0,
  
  -- Metadata
  created_by UUID REFERENCES "user"(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Campaign Send Log
CREATE TABLE IF NOT EXISTS newsletter_send_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES newsletter_campaign(id) ON DELETE CASCADE,
  subscriber_id UUID NOT NULL REFERENCES newsletter_subscriber(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  
  -- Status
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'opened', 'clicked', 'bounced', 'failed')),
  
  -- Tracking
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  clicked_at TIMESTAMPTZ,
  
  -- Error handling
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(campaign_id, subscriber_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_newsletter_subscriber_email ON newsletter_subscriber(email);
CREATE INDEX IF NOT EXISTS idx_newsletter_subscriber_status ON newsletter_subscriber(status);
CREATE INDEX IF NOT EXISTS idx_newsletter_subscriber_user ON newsletter_subscriber(user_id);
CREATE INDEX IF NOT EXISTS idx_newsletter_campaign_status ON newsletter_campaign(status);
CREATE INDEX IF NOT EXISTS idx_newsletter_send_log_campaign ON newsletter_send_log(campaign_id);
CREATE INDEX IF NOT EXISTS idx_newsletter_send_log_subscriber ON newsletter_send_log(subscriber_id);

-- RLS Policies
ALTER TABLE newsletter_subscriber ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_campaign ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_send_log ENABLE ROW LEVEL SECURITY;

-- Admin only access (via service role)
CREATE POLICY "newsletter_subscriber_admin" ON newsletter_subscriber FOR ALL USING (false);
CREATE POLICY "newsletter_campaign_admin" ON newsletter_campaign FOR ALL USING (false);
CREATE POLICY "newsletter_send_log_admin" ON newsletter_send_log FOR ALL USING (false);

-- Function to generate unsubscribe token
CREATE OR REPLACE FUNCTION generate_unsubscribe_token(subscriber_email VARCHAR)
RETURNS VARCHAR
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN encode(sha256((subscriber_email || NOW()::TEXT || random()::TEXT)::bytea), 'hex');
END;
$$;
