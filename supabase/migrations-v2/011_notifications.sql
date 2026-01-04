-- =============================================
-- 011: Notifications Domain
-- notification
-- =============================================

-- Notification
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

-- Indexes
CREATE INDEX idx_notification_user ON notification(user_id, created_at DESC);
CREATE INDEX idx_notification_unread ON notification(user_id) WHERE is_read = false;
CREATE INDEX idx_notification_scheduled ON notification(scheduled_for) WHERE sent_at IS NULL;

-- RLS
ALTER TABLE notification ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notification_own" ON notification FOR ALL USING (user_id = auth.uid());
