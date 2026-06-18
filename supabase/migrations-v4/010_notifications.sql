-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 010_notifications.sql
-- Domain: Notifications
-- V4 CHANGES: NO user_notification_setting table — prefs live in
--             user_setting.notifications (JSONB). See 002_identity.sql.
-- =============================================

CREATE TABLE notification (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  icon VARCHAR(50),
  action_url VARCHAR(500),
  action_data JSONB,
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  scheduled_for TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT valid_notification_type CHECK (type IN (
    'habit_reminder','streak_warning','streak_broken','friend_request','friend_accepted',
    'achievement_earned','level_up','plan_expiry_7d','plan_expiry_3d','plan_expiry_1d',
    'plan_expired','payment_success','payment_failed','system','promo'
  ))
);

CREATE TABLE push_subscription (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  browser TEXT,
  os TEXT,
  is_active BOOLEAN DEFAULT true,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, endpoint)
);

CREATE TABLE notification_template (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  icon TEXT DEFAULT '/icon-192.png',
  action_url TEXT,
  channel TEXT DEFAULT 'push' CHECK (channel IN ('push', 'email', 'both')),
  variables TEXT[],
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE notification_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  template_key TEXT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  icon TEXT DEFAULT '/icon-192.png',
  action_url TEXT DEFAULT '/dashboard',
  data JSONB DEFAULT '{}',
  channel TEXT DEFAULT 'push' CHECK (channel IN ('push', 'email')),
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'sent', 'failed')),
  scheduled_at TIMESTAMPTZ DEFAULT NOW(),
  sent_at TIMESTAMPTZ,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE notification_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_id UUID REFERENCES notification_queue(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('push', 'email')),
  title TEXT NOT NULL,
  body TEXT,
  status TEXT NOT NULL CHECK (status IN ('delivered', 'clicked', 'failed')),
  error_message TEXT,
  clicked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE email_template (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_html TEXT NOT NULL,
  body_text TEXT DEFAULT '',
  variables TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_notification_user ON notification(user_id, created_at DESC);
CREATE INDEX idx_notification_unread ON notification(user_id) WHERE is_read = false;
CREATE INDEX idx_notification_scheduled ON notification(scheduled_for) WHERE sent_at IS NULL;
CREATE INDEX idx_push_sub_active ON push_subscription(user_id) WHERE is_active = true;
CREATE INDEX idx_notif_queue_pending ON notification_queue(scheduled_at) WHERE status = 'pending';
CREATE INDEX idx_notif_log_user ON notification_log(user_id, created_at DESC);

-- RLS
ALTER TABLE notification ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscription ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_template ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_template ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notification_own" ON notification FOR ALL USING (user_id = auth.uid());
CREATE POLICY "push_sub_own" ON push_subscription FOR ALL USING (user_id = auth.uid());
CREATE POLICY "template_read" ON notification_template FOR SELECT USING (true);
CREATE POLICY "notif_queue_own" ON notification_queue FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "notif_log_own" ON notification_log FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "email_template_read" ON email_template FOR SELECT USING (true);

CREATE TRIGGER trigger_email_template_updated_at BEFORE UPDATE ON email_template
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE notification IS 'In-app notifications (prefs now in user_setting.notifications)';
