-- =============================================
-- Daily Habit OS - Database Schema V3
-- Migration: 010_notifications.sql
-- Domain: Notifications (notification, push_subscription, notification_queue, notification_log, user_notification_setting, notification_template, email_template)
-- Version: 3.0.0
-- Date: January 10, 2026
-- =============================================

-- =============================================
-- TABLE: notification
-- In-app notifications
-- =============================================
CREATE TABLE notification (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  
  -- Content
  type VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  icon VARCHAR(50),
  
  -- Action
  action_url VARCHAR(500),
  action_data JSONB,
  
  -- Status
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  
  -- Scheduling
  scheduled_for TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Type constraint
  CONSTRAINT valid_notification_type CHECK (type IN (
    'habit_reminder',
    'streak_warning',
    'streak_broken',
    'friend_request',
    'friend_accepted',
    'achievement_earned',
    'level_up',
    'plan_expiry_7d',
    'plan_expiry_3d',
    'plan_expiry_1d',
    'plan_expired',
    'payment_success',
    'payment_failed',
    'system',
    'promo'
  ))
);

-- =============================================
-- TABLE: push_subscription
-- Browser push notification endpoints
-- =============================================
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

-- =============================================
-- TABLE: notification_template
-- Reusable notification templates
-- =============================================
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

-- =============================================
-- TABLE: notification_queue
-- Pending notifications to be sent
-- =============================================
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

-- =============================================
-- TABLE: notification_log
-- Delivery tracking
-- =============================================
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

-- =============================================
-- TABLE: user_notification_setting
-- User notification preferences
-- =============================================
CREATE TABLE user_notification_setting (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  
  -- Channel toggles
  push_enabled BOOLEAN DEFAULT true,
  email_enabled BOOLEAN DEFAULT true,
  
  -- Quiet hours
  quiet_hours_enabled BOOLEAN DEFAULT false,
  quiet_hours_start TIME DEFAULT '22:00',
  quiet_hours_end TIME DEFAULT '08:00',
  timezone TEXT DEFAULT 'Asia/Kolkata',
  
  -- Category toggles
  habit_reminders BOOLEAN DEFAULT true,
  streak_alerts BOOLEAN DEFAULT true,
  achievements BOOLEAN DEFAULT true,
  weekly_summary BOOLEAN DEFAULT true,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: email_template
-- Transactional email templates
-- =============================================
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

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_notification_user ON notification(user_id, created_at DESC);
CREATE INDEX idx_notification_unread ON notification(user_id) WHERE is_read = false;
CREATE INDEX idx_notification_scheduled ON notification(scheduled_for) WHERE sent_at IS NULL;
CREATE INDEX idx_notification_user_read ON notification(user_id, is_read, created_at DESC);

CREATE INDEX idx_push_sub_user ON push_subscription(user_id);
CREATE INDEX idx_push_sub_active ON push_subscription(user_id) WHERE is_active = true;

CREATE INDEX idx_notif_queue_pending ON notification_queue(scheduled_at) WHERE status = 'pending';
CREATE INDEX idx_notif_queue_user ON notification_queue(user_id);
CREATE INDEX idx_notif_queue_status ON notification_queue(status, scheduled_at);

CREATE INDEX idx_notif_log_user ON notification_log(user_id, created_at DESC);
CREATE INDEX idx_notif_log_status ON notification_log(status, created_at DESC);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE notification ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscription ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_template ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_notification_setting ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_template ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notification_own" ON notification FOR ALL USING (user_id = auth.uid());
CREATE POLICY "push_sub_own" ON push_subscription FOR ALL USING (user_id = auth.uid());
CREATE POLICY "template_read" ON notification_template FOR SELECT USING (true);
CREATE POLICY "notif_queue_own" ON notification_queue FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "notif_log_own" ON notification_log FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "notif_setting_own" ON user_notification_setting FOR ALL USING (user_id = auth.uid());
CREATE POLICY "email_template_read" ON email_template FOR SELECT USING (true);

-- =============================================
-- TRIGGERS
-- =============================================
CREATE TRIGGER trigger_user_notification_setting_updated_at
  BEFORE UPDATE ON user_notification_setting
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_email_template_updated_at
  BEFORE UPDATE ON email_template
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE notification IS 'In-app notifications';
COMMENT ON TABLE push_subscription IS 'Browser push notification subscriptions';
COMMENT ON TABLE notification_template IS 'Reusable notification templates';
COMMENT ON TABLE notification_queue IS 'Pending notifications queue';
COMMENT ON TABLE notification_log IS 'Notification delivery tracking';
COMMENT ON TABLE user_notification_setting IS 'User notification preferences';
COMMENT ON TABLE email_template IS 'Transactional email templates';
