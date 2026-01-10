-- =============================================
-- 030: Push Notification System
-- Tables for web push and email notifications
-- =============================================

-- 1. Push Subscriptions (browser push endpoints)
CREATE TABLE IF NOT EXISTS push_subscription (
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

CREATE INDEX IF NOT EXISTS idx_push_sub_user ON push_subscription(user_id);
CREATE INDEX IF NOT EXISTS idx_push_sub_active ON push_subscription(user_id) WHERE is_active = true;

-- 2. Notification Templates
CREATE TABLE IF NOT EXISTS notification_template (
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

-- 3. Notification Queue
CREATE TABLE IF NOT EXISTS notification_queue (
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

CREATE INDEX IF NOT EXISTS idx_notif_queue_pending ON notification_queue(scheduled_at) 
  WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_notif_queue_user ON notification_queue(user_id);


-- 4. Notification Log (delivery tracking)
CREATE TABLE IF NOT EXISTS notification_log (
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

CREATE INDEX IF NOT EXISTS idx_notif_log_user ON notification_log(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notif_log_status ON notification_log(status, created_at DESC);

-- 5. User Notification Settings
CREATE TABLE IF NOT EXISTS user_notification_setting (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  
  -- Channel toggles
  push_enabled BOOLEAN DEFAULT true,
  email_enabled BOOLEAN DEFAULT true,
  
  -- Quiet hours (no notifications during this time)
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

-- RLS Policies
ALTER TABLE push_subscription ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_notification_setting ENABLE ROW LEVEL SECURITY;

CREATE POLICY "push_sub_own" ON push_subscription FOR ALL USING (user_id = auth.uid());
CREATE POLICY "notif_queue_own" ON notification_queue FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "notif_log_own" ON notification_log FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "notif_setting_own" ON user_notification_setting FOR ALL USING (user_id = auth.uid());

-- Templates are public read
ALTER TABLE notification_template ENABLE ROW LEVEL SECURITY;
CREATE POLICY "template_read" ON notification_template FOR SELECT USING (true);


-- =============================================
-- SEED: Default notification templates
-- =============================================

INSERT INTO notification_template (key, name, title, body, action_url, channel, variables) VALUES
-- Push only (frequent)
('habit_reminder', 'Habit Reminder', 'Time for {{habit_name}}', 'Don''t break your {{streak}}-day streak!', '/habits', 'push', ARRAY['habit_name', 'streak', 'habit_id']),
('streak_at_risk', 'Streak at Risk', '⚠️ Streak at risk!', '{{habit_name}} not done yet. Complete before midnight!', '/habits', 'push', ARRAY['habit_name', 'current_streak']),
('achievement_unlocked', 'Achievement', '🏆 {{achievement_name}}', 'You earned +{{xp}} XP!', '/achievements', 'push', ARRAY['achievement_name', 'xp']),
('level_up', 'Level Up', '⬆️ Level {{level}}!', 'You are now {{title}}. Keep going!', '/profile', 'push', ARRAY['level', 'title']),

-- Push + Email (milestones)
('streak_milestone_7', '7 Day Streak', '🔥 7 Day Streak!', 'One week of consistency! Amazing start.', '/habits', 'both', ARRAY['habit_name']),
('streak_milestone_30', '30 Day Streak', '🔥 30 Day Streak!', 'One month strong! You''re building a real habit.', '/habits', 'both', ARRAY['habit_name']),
('streak_milestone_100', '100 Day Streak', '🔥 100 Day Streak!', 'Triple digits! You''re unstoppable.', '/habits', 'both', ARRAY['habit_name']),
('streak_milestone_365', '365 Day Streak', '🔥 365 Day Streak!', 'ONE YEAR! Legendary achievement unlocked.', '/habits', 'both', ARRAY['habit_name']),

-- Email only (infrequent)
('weekly_summary', 'Weekly Summary', '📊 Your Week in Review', 'You completed {{completions}} habits and earned {{xp}} XP this week.', '/analytics', 'email', ARRAY['completions', 'xp', 'streak', 'perfect_days']),
('inactivity_reminder', 'We Miss You', '👋 Your habits miss you!', 'It''s been {{days}} days. Your streaks are waiting for you.', '/dashboard', 'email', ARRAY['days', 'last_habit'])

ON CONFLICT (key) DO NOTHING;

-- =============================================
-- CRON: Notification jobs (pg_cron)
-- Run after enabling pg_cron extension
-- NOTE: Update URL to https://dailyhabitos.online for production
-- =============================================

-- Enable required extensions
-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- CREATE EXTENSION IF NOT EXISTS pg_net;

-- Uncomment and run these to schedule cron jobs:

-- 1. Habit Reminders (every 5 minutes)
-- SELECT cron.schedule('habit-reminders', '*/5 * * * *', 
--   $$SELECT net.http_post(
--     url := 'https://dailyhabitos.online/api/cron/habit-reminders',
--     headers := '{"Authorization": "Bearer dhOS_cr0n_s3cr3t_X7kM9pL2qR4tV6wY8zA1bC3dE5fG"}'::jsonb
--   )$$
-- );

-- 2. Streak at Risk (daily 10pm IST = 4:30pm UTC)
-- SELECT cron.schedule('streak-alerts', '30 16 * * *', 
--   $$SELECT net.http_post(
--     url := 'https://dailyhabitos.online/api/cron/streak-alerts',
--     headers := '{"Authorization": "Bearer dhOS_cr0n_s3cr3t_X7kM9pL2qR4tV6wY8zA1bC3dE5fG"}'::jsonb
--   )$$
-- );

-- 3. Weekly Summary (Monday 9am IST = 3:30am UTC)
-- SELECT cron.schedule('weekly-summary', '30 3 * * 1', 
--   $$SELECT net.http_post(
--     url := 'https://dailyhabitos.online/api/cron/weekly-summary',
--     headers := '{"Authorization": "Bearer dhOS_cr0n_s3cr3t_X7kM9pL2qR4tV6wY8zA1bC3dE5fG"}'::jsonb
--   )$$
-- );

-- 4. Process Queue (every minute)
-- SELECT cron.schedule('process-notifications', '* * * * *', 
--   $$SELECT net.http_post(
--     url := 'https://dailyhabitos.online/api/cron/process-notifications',
--     headers := '{"Authorization": "Bearer dhOS_cr0n_s3cr3t_X7kM9pL2qR4tV6wY8zA1bC3dE5fG"}'::jsonb
--   )$$
-- );

-- To view scheduled jobs: SELECT * FROM cron.job;
-- To view job history: SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 50;
-- To unschedule: SELECT cron.unschedule('job-name');


-- =============================================
-- 6. Email Templates (for transactional emails)
-- =============================================

CREATE TABLE IF NOT EXISTS email_template (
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

-- RLS for email templates (admin only via service role)
ALTER TABLE email_template ENABLE ROW LEVEL SECURITY;
CREATE POLICY "email_template_read" ON email_template FOR SELECT USING (true);

-- Seed default email templates
INSERT INTO email_template (key, name, subject, body_html, body_text, variables) VALUES
('welcome', 'Welcome Email', 'Welcome to Daily Habit OS!', 
  '<h1>Welcome {{name}}!</h1><p>Start building better habits today.</p>', 
  'Welcome {{name}}! Start building better habits today.', 
  ARRAY['name']),
('password_reset', 'Password Reset', 'Reset your password', 
  '<h1>Reset Password</h1><p>Click <a href="{{reset_link}}">here</a> to reset your password.</p>', 
  'Reset your password: {{reset_link}}', 
  ARRAY['reset_link']),
('weekly_summary', 'Weekly Summary', '📊 Your Week in Review', 
  '<h1>Hey {{name}}!</h1><p>You completed {{completions}} habits and earned {{xp}} XP this week.</p>', 
  'Hey {{name}}! You completed {{completions}} habits and earned {{xp}} XP this week.', 
  ARRAY['name', 'completions', 'xp', 'streak']),
('streak_milestone', 'Streak Milestone', '🔥 {{days}} Day Streak!', 
  '<h1>Amazing!</h1><p>You hit a {{days}}-day streak on {{habit_name}}!</p>', 
  'Amazing! You hit a {{days}}-day streak on {{habit_name}}!', 
  ARRAY['days', 'habit_name']),
('inactivity', 'Inactivity Reminder', '👋 We miss you!', 
  '<h1>Hey {{name}}</h1><p>It''s been {{days}} days since your last habit. Your streaks are waiting!</p>', 
  'Hey {{name}}, it''s been {{days}} days since your last habit. Your streaks are waiting!', 
  ARRAY['name', 'days']),
('subscription_confirmed', 'Subscription Confirmed', '🎉 Welcome to Pro!', 
  '<h1>You''re now Pro!</h1><p>Thanks for upgrading, {{name}}. Enjoy unlimited habits and more!</p>', 
  'You''re now Pro! Thanks for upgrading, {{name}}. Enjoy unlimited habits and more!', 
  ARRAY['name', 'plan']),
('subscription_expiring', 'Subscription Expiring', '⚠️ Your subscription is expiring', 
  '<h1>Heads up!</h1><p>Your {{plan}} subscription expires on {{expiry_date}}.</p>', 
  'Heads up! Your {{plan}} subscription expires on {{expiry_date}}.', 
  ARRAY['plan', 'expiry_date'])
ON CONFLICT (key) DO NOTHING;
