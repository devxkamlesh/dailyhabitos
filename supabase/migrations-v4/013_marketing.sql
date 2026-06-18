-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 013_marketing.sql
-- Domain: Marketing
-- V4 CHANGES: campaign.created_by -> "user" (consistency, was auth.users)
-- =============================================

CREATE TABLE announcement (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  type VARCHAR(20) NOT NULL DEFAULT 'info' CHECK (type IN ('info','warning','success','promo')),
  target_audience VARCHAR(20) NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all','free','pro','premium')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  priority INTEGER NOT NULL DEFAULT 0,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE announcement_dismissal (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  announcement_id UUID NOT NULL REFERENCES announcement(id) ON DELETE CASCADE,
  dismissed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, announcement_id)
);

CREATE TABLE coupon (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  discount_type VARCHAR(20) NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value INTEGER NOT NULL,
  max_uses INTEGER,
  uses_count INTEGER DEFAULT 0,
  max_uses_per_user INTEGER DEFAULT 1,
  min_order_amount INTEGER,
  is_active BOOLEAN DEFAULT true,
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  applicable_plans TEXT[] DEFAULT '{}',
  applicable_cycles TEXT[] DEFAULT ARRAY['monthly', 'yearly'],
  created_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE coupon_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID NOT NULL REFERENCES coupon(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  order_id UUID REFERENCES payment_order(id) ON DELETE SET NULL,
  discount_applied INTEGER NOT NULL,
  used_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(coupon_id, user_id, order_id)
);

CREATE TABLE campaign (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL DEFAULT 'email' CHECK (type IN ('email', 'push', 'in_app')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','active','paused','completed')),
  target_audience TEXT NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all','free','pro','premium','inactive','new')),
  target_count INTEGER DEFAULT 0,
  sent_count INTEGER DEFAULT 0,
  open_rate DECIMAL(5,2) DEFAULT 0,
  click_rate DECIMAL(5,2) DEFAULT 0,
  scheduled_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_by UUID REFERENCES "user"(id) ON DELETE SET NULL,   -- V4: was auth.users
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE newsletter_subscriber (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(100),
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active','unsubscribed','bounced','complained')),
  source VARCHAR(50) DEFAULT 'website' CHECK (source IN ('website','signup','import','api')),
  user_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  preferences JSONB DEFAULT '{"product_updates": true, "tips": true, "promotions": true}',
  subscribed_at TIMESTAMPTZ DEFAULT NOW(),
  unsubscribed_at TIMESTAMPTZ,
  last_email_sent_at TIMESTAMPTZ,
  emails_received INTEGER DEFAULT 0,
  emails_opened INTEGER DEFAULT 0,
  emails_clicked INTEGER DEFAULT 0,
  is_verified BOOLEAN DEFAULT false,
  verification_token VARCHAR(100),
  verified_at TIMESTAMPTZ,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE newsletter_campaign (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  preview_text VARCHAR(200),
  content_html TEXT NOT NULL,
  content_text TEXT,
  target_audience VARCHAR(50) DEFAULT 'all' CHECK (target_audience IN ('all','active','new','custom')),
  target_filter JSONB DEFAULT '{}',
  status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft','scheduled','sending','sent','cancelled')),
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  total_recipients INTEGER DEFAULT 0,
  emails_sent INTEGER DEFAULT 0,
  emails_delivered INTEGER DEFAULT 0,
  emails_opened INTEGER DEFAULT 0,
  emails_clicked INTEGER DEFAULT 0,
  emails_bounced INTEGER DEFAULT 0,
  emails_unsubscribed INTEGER DEFAULT 0,
  created_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE newsletter_send_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES newsletter_campaign(id) ON DELETE CASCADE,
  subscriber_id UUID NOT NULL REFERENCES newsletter_subscriber(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','sent','delivered','opened','clicked','bounced','failed')),
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  clicked_at TIMESTAMPTZ,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(campaign_id, subscriber_id)
);

CREATE TABLE tracking_code (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code_type TEXT NOT NULL CHECK (code_type IN ('google_analytics','google_tag_manager','google_ads','google_search_console','facebook_pixel','custom')),
  tracking_id TEXT,
  script_code TEXT,
  placement TEXT NOT NULL DEFAULT 'head' CHECK (placement IN ('head','body_start','body_end')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES "user"(id) ON DELETE SET NULL
);

-- Indexes
CREATE INDEX idx_announcement_active ON announcement(is_active, starts_at, ends_at);
CREATE INDEX idx_announcement_dismissal_user ON announcement_dismissal(user_id);
CREATE INDEX idx_coupon_code ON coupon(code);
CREATE INDEX idx_coupon_active ON coupon(is_active, starts_at, expires_at);
CREATE INDEX idx_coupon_usage_user ON coupon_usage(user_id);
CREATE INDEX idx_campaign_status ON campaign(status);
CREATE INDEX idx_newsletter_subscriber_email ON newsletter_subscriber(email);
CREATE INDEX idx_newsletter_subscriber_status ON newsletter_subscriber(status);
CREATE INDEX idx_newsletter_send_log_campaign ON newsletter_send_log(campaign_id);
CREATE INDEX idx_tracking_code_active ON tracking_code(is_active) WHERE is_active = true;

-- RLS
ALTER TABLE announcement DISABLE ROW LEVEL SECURITY;
ALTER TABLE announcement_dismissal DISABLE ROW LEVEL SECURITY;
ALTER TABLE coupon DISABLE ROW LEVEL SECURITY;
ALTER TABLE coupon_usage DISABLE ROW LEVEL SECURITY;
ALTER TABLE campaign ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_subscriber ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_campaign ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_send_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracking_code ENABLE ROW LEVEL SECURITY;

CREATE POLICY "campaign_admin" ON campaign FOR ALL USING (
  EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid() AND role_key IN ('super_admin','admin'))
);
CREATE POLICY "newsletter_subscriber_admin" ON newsletter_subscriber FOR ALL USING (false);
CREATE POLICY "newsletter_campaign_admin" ON newsletter_campaign FOR ALL USING (false);
CREATE POLICY "newsletter_send_log_admin" ON newsletter_send_log FOR ALL USING (false);
CREATE POLICY "tracking_code_admin_manage" ON tracking_code FOR ALL USING (
  EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())
);
CREATE POLICY "tracking_code_public_read" ON tracking_code FOR SELECT USING (is_active = true);

-- Triggers
CREATE TRIGGER trigger_announcement_updated_at BEFORE UPDATE ON announcement
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_coupon_updated_at BEFORE UPDATE ON coupon
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_campaign_updated_at BEFORE UPDATE ON campaign
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_newsletter_subscriber_updated_at BEFORE UPDATE ON newsletter_subscriber
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_newsletter_campaign_updated_at BEFORE UPDATE ON newsletter_campaign
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_tracking_code_updated_at BEFORE UPDATE ON tracking_code
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE campaign IS 'Marketing campaigns (V4: created_by -> user)';
