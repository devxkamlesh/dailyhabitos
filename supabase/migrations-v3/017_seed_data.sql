-- =============================================
-- Daily Habit OS - Database Schema V3
-- Migration: 017_seed_data.sql
-- Domain: Seed Data (plans, achievements, admin roles, feature flags, etc.)
-- Version: 3.0.0
-- Date: January 10, 2026
-- =============================================

-- =============================================
-- SUBSCRIPTION PLANS
-- Free: All core features unlimited, with ads
-- Pro: ₹49/mo (₹399/yr) - No ads + Analytics + Custom Icons + CSV Export
-- Premium: ₹89/mo (₹719/yr) - Everything in Pro + JSON Export + Priority Support
-- =============================================
INSERT INTO subscription_plan (key, name, description, price_monthly, price_yearly, currency, features, limits, is_active, is_featured, sort_order)
VALUES 
  (
    'free',
    'Free',
    'All core features unlimited, with ads',
    0,
    0,
    'INR',
    '{"ads": true, "analytics": false, "custom_icons": false, "export_csv": false, "export_json": false, "email_support": false, "priority_support": false}',
    '{"max_habits": -1, "max_categories": -1, "max_tags_per_habit": -1, "max_focus_sessions_daily": -1, "focus_session_max_minutes": 180, "max_friends": -1, "max_reminders_per_habit": -1, "history_retention_days": -1, "max_journal_entries_monthly": -1, "xp_multiplier": 1.0, "coin_multiplier": 1.0, "daily_bonus_xp": 0, "focus_coins_bonus": 0, "shop_discount_percent": 0, "level_cap": -1}',
    true,
    false,
    0
  ),
  (
    'pro',
    'Pro',
    'No ads + Analytics + Custom Icons + CSV Export',
    49,
    399,
    'INR',
    '{"ads": false, "analytics": true, "custom_icons": true, "export_csv": true, "export_json": false, "email_support": true, "priority_support": false}',
    '{"max_habits": -1, "max_categories": -1, "max_tags_per_habit": -1, "max_focus_sessions_daily": -1, "focus_session_max_minutes": 180, "max_friends": -1, "max_reminders_per_habit": -1, "history_retention_days": -1, "max_journal_entries_monthly": -1, "xp_multiplier": 1.2, "coin_multiplier": 1.2, "daily_bonus_xp": 50, "focus_coins_bonus": 3, "shop_discount_percent": 15, "level_cap": -1}',
    true,
    true,
    1
  ),
  (
    'premium',
    'Premium',
    'Everything in Pro + JSON Export + Priority Support',
    89,
    719,
    'INR',
    '{"ads": false, "analytics": true, "custom_icons": true, "export_csv": true, "export_json": true, "email_support": true, "priority_support": true}',
    '{"max_habits": -1, "max_categories": -1, "max_tags_per_habit": -1, "max_focus_sessions_daily": -1, "focus_session_max_minutes": 180, "max_friends": -1, "max_reminders_per_habit": -1, "history_retention_days": -1, "max_journal_entries_monthly": -1, "xp_multiplier": 1.5, "coin_multiplier": 1.5, "daily_bonus_xp": 100, "focus_coins_bonus": 5, "shop_discount_percent": 25, "level_cap": -1}',
    true,
    false,
    2
  )
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_monthly = EXCLUDED.price_monthly,
  price_yearly = EXCLUDED.price_yearly,
  features = EXCLUDED.features,
  limits = EXCLUDED.limits,
  is_active = EXCLUDED.is_active,
  is_featured = EXCLUDED.is_featured,
  sort_order = EXCLUDED.sort_order;

-- =============================================
-- ACHIEVEMENT DEFINITIONS
-- =============================================
INSERT INTO achievement_definition (key, name, description, icon, category, rarity, requirement_type, requirement_value, criteria, xp_reward, coin_reward, sort_order) VALUES
-- Streak Badges (start from 7)
('streak_7', 'Week Warrior', 'Maintain a 7-day streak', 'flame', 'streak', 'common', 'streak', 7, '{"type": "streak", "value": 7}', 50, 25, 1),
('streak_14', 'Fortnight Fighter', 'Maintain a 14-day streak', 'flame', 'streak', 'common', 'streak', 14, '{"type": "streak", "value": 14}', 100, 50, 2),
('streak_30', 'Monthly Master', 'Maintain a 30-day streak', 'flame', 'streak', 'rare', 'streak', 30, '{"type": "streak", "value": 30}', 200, 100, 3),
('streak_60', 'Discipline Warrior', 'Maintain a 60-day streak', 'flame', 'streak', 'rare', 'streak', 60, '{"type": "streak", "value": 60}', 400, 200, 4),
('streak_100', 'Century Champion', 'Maintain a 100-day streak', 'flame', 'streak', 'epic', 'streak', 100, '{"type": "streak", "value": 100}', 750, 400, 5),
('streak_365', 'Year Legend', 'Maintain a 365-day streak', 'flame', 'streak', 'legendary', 'streak', 365, '{"type": "streak", "value": 365}', 2000, 1000, 6),

-- Level Badges (start from 5)
('level_5', 'Rising Star', 'Reach level 5', 'star', 'level', 'common', 'level', 5, '{"type": "level", "value": 5}', 50, 25, 10),
('level_10', 'Dedicated', 'Reach level 10', 'star', 'level', 'common', 'level', 10, '{"type": "level", "value": 10}', 100, 50, 11),
('level_25', 'Committed', 'Reach level 25', 'star', 'level', 'rare', 'level', 25, '{"type": "level", "value": 25}', 250, 125, 12),
('level_50', 'Expert', 'Reach level 50', 'star', 'level', 'epic', 'level', 50, '{"type": "level", "value": 50}', 500, 250, 13),
('level_75', 'Master', 'Reach level 75', 'star', 'level', 'epic', 'level', 75, '{"type": "level", "value": 75}', 750, 400, 14),
('level_100', 'Grandmaster', 'Reach level 100', 'star', 'level', 'legendary', 'level', 100, '{"type": "level", "value": 100}', 1500, 750, 15),

-- Habits Completed Badges
('habits_50', 'Getting Started', 'Complete 50 habits', 'target', 'habits', 'common', 'habits_completed', 50, '{"type": "habits_completed", "value": 50}', 50, 25, 20),
('habits_100', 'Habit Builder', 'Complete 100 habits', 'target', 'habits', 'common', 'habits_completed', 100, '{"type": "habits_completed", "value": 100}', 100, 50, 21),
('habits_500', 'Habit Pro', 'Complete 500 habits', 'target', 'habits', 'rare', 'habits_completed', 500, '{"type": "habits_completed", "value": 500}', 300, 150, 22),
('habits_1000', 'Habit Master', 'Complete 1000 habits', 'target', 'habits', 'epic', 'habits_completed', 1000, '{"type": "habits_completed", "value": 1000}', 600, 300, 23),
('habits_5000', 'Habit Legend', 'Complete 5000 habits', 'target', 'habits', 'legendary', 'habits_completed', 5000, '{"type": "habits_completed", "value": 5000}', 1500, 750, 24),

-- Perfect Days Badges
('perfect_7', 'Perfect Week', 'Achieve 7 perfect days', 'sparkles', 'perfect', 'common', 'perfect_days', 7, '{"type": "perfect_days", "value": 7}', 75, 40, 30),
('perfect_30', 'Perfect Month', 'Achieve 30 perfect days', 'sparkles', 'perfect', 'rare', 'perfect_days', 30, '{"type": "perfect_days", "value": 30}', 300, 150, 31),
('perfect_100', 'Perfectionist', 'Achieve 100 perfect days', 'sparkles', 'perfect', 'epic', 'perfect_days', 100, '{"type": "perfect_days", "value": 100}', 750, 400, 32),
('perfect_365', 'Perfect Year', 'Achieve 365 perfect days', 'sparkles', 'perfect', 'legendary', 'perfect_days', 365, '{"type": "perfect_days", "value": 365}', 2000, 1000, 33),

-- Focus Badges
('focus_60', 'Focus Starter', 'Complete 60 minutes of focus', 'brain', 'focus', 'common', 'focus_minutes', 60, '{"type": "focus_minutes", "value": 60}', 50, 25, 40),
('focus_300', 'Deep Worker', 'Complete 5 hours of focus', 'brain', 'focus', 'common', 'focus_minutes', 300, '{"type": "focus_minutes", "value": 300}', 100, 50, 41),
('focus_1200', 'Focus Pro', 'Complete 20 hours of focus', 'brain', 'focus', 'rare', 'focus_minutes', 1200, '{"type": "focus_minutes", "value": 1200}', 250, 125, 42),
('focus_3000', 'Focus Master', 'Complete 50 hours of focus', 'brain', 'focus', 'epic', 'focus_minutes', 3000, '{"type": "focus_minutes", "value": 3000}', 500, 250, 43),
('focus_6000', 'Focus Legend', 'Complete 100 hours of focus', 'brain', 'focus', 'legendary', 'focus_minutes', 6000, '{"type": "focus_minutes", "value": 6000}', 1000, 500, 44),

-- Plan Badges (Special)
('pro_member', 'Pro Member', 'Upgraded to Pro plan', 'briefcase', 'special', 'epic', 'plan', 1, '{"type": "plan", "value": "pro"}', 100, 0, 50),
('premium_member', 'Premium Member', 'Upgraded to Premium plan', 'crown', 'special', 'legendary', 'plan', 1, '{"type": "plan", "value": "premium"}', 200, 0, 51)
ON CONFLICT (key) DO NOTHING;

-- =============================================
-- ADMIN ROLES
-- =============================================
INSERT INTO admin_role (key, name, description, permissions) VALUES
('super_admin', 'Super Admin', 'Full system access', '["*"]'),
('admin', 'Admin', 'Standard admin access', '["users.read", "users.ban", "content.manage", "analytics.read"]'),
('moderator', 'Moderator', 'Content moderation', '["users.read", "content.moderate"]'),
('support', 'Support', 'Customer support', '["users.read", "orders.read", "subscriptions.read"]')
ON CONFLICT (key) DO NOTHING;

-- =============================================
-- FEATURE FLAGS
-- =============================================
INSERT INTO feature_flag (key, name, description, is_enabled, rollout_percentage) VALUES
('challenges', 'Challenges Feature', 'Enable challenges system', true, 100),
('social_leaderboard', 'Social Leaderboard', 'Friends leaderboard feature', true, 100),
('ai_insights', 'AI Insights', 'AI-powered habit insights', false, 0),
('calendar_sync', 'Calendar Sync', 'Sync with external calendars', false, 0)
ON CONFLICT (key) DO NOTHING;

-- =============================================
-- SYSTEM CONFIG
-- =============================================
INSERT INTO system_config (key, value, description) VALUES
('xp_per_level', '{"base": 100, "multiplier": 1.5}', 'XP required per level calculation'),
('streak_bonus', '{"weekly": 5, "monthly": 25}', 'Bonus XP for streak milestones'),
('daily_limits', '{"free_focus_sessions": -1, "free_habits": -1}', 'Daily limits for free users (all unlimited)'),
('maintenance_mode', '{"enabled": false, "message": ""}', 'Maintenance mode settings')
ON CONFLICT (key) DO NOTHING;

-- =============================================
-- SYSTEM SETTINGS
-- =============================================
INSERT INTO system_setting (key, value, description, category, is_public) VALUES
('MAINTENANCE_MODE', 'false', 'Enable maintenance mode', 'general', true),
('REGISTRATION_ENABLED', 'true', 'Allow new user registrations', 'features', true),
('MAX_HABITS_PER_USER', '50', 'Maximum habits a user can create', 'limits', false),
('DAILY_COIN_LIMIT', '500', 'Maximum coins earnable per day', 'limits', false),
('DAILY_XP_LIMIT', '1000', 'Maximum XP earnable per day', 'limits', false),
('SHOP_ENABLED', 'true', 'Enable the shop feature', 'features', true),
('LEADERBOARD_ENABLED', 'true', 'Enable leaderboards', 'features', true),
('REFERRAL_BONUS_COINS', '100', 'Coins awarded for referrals', 'rewards', false),
('STREAK_BONUS_MULTIPLIER', '1.5', 'XP multiplier for streaks', 'rewards', false)
ON CONFLICT (key) DO NOTHING;

-- =============================================
-- CUSTOM TAGS
-- =============================================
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

-- =============================================
-- NOTIFICATION TEMPLATES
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
-- EMAIL TEMPLATES
-- =============================================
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

-- =============================================
-- STATUS SERVICES
-- =============================================
INSERT INTO status_service (name, description, icon, display_order) VALUES
('Web Application', 'Main web app, dashboard, and user interface', 'globe', 1),
('API', 'REST API and backend services', 'zap', 2),
('Database', 'PostgreSQL database and data storage', 'database', 3),
('Authentication', 'User login, signup, and session management', 'shield', 4),
('Push Notifications', 'Web push and mobile notifications', 'bell', 5),
('Email Service', 'Transactional emails and notifications', 'mail', 6),
('Calendar Sync', 'Google Calendar integration', 'calendar', 7),
('Real-time Updates', 'WebSocket connections for live data', 'activity', 8)
ON CONFLICT (name) DO NOTHING;

-- =============================================
-- CRON JOBS
-- =============================================
INSERT INTO cron_job (name, description, schedule, endpoint, status) VALUES
('Reset Daily Streaks', 'Check and reset streaks for users who missed their habits yesterday', '0 0 * * *', '/api/cron/reset-streaks', 'active'),
('Send Reminder Notifications', 'Send push notifications to remind users about their habits', '0 8,12,18 * * *', '/api/cron/send-reminders', 'active'),
('Process Subscription Renewals', 'Check and process subscription renewals and expirations', '0 1 * * *', '/api/cron/process-subscriptions', 'active'),
('Clean Old API Logs', 'Delete API logs older than 30 days to save storage', '0 3 * * 0', '/api/cron/clean-logs', 'active'),
('Calculate Weekly Stats', 'Generate weekly statistics and leaderboards', '0 0 * * 1', '/api/cron/weekly-stats', 'active'),
('Send Weekly Digest', 'Send weekly progress digest emails to users', '0 9 * * 1', '/api/cron/weekly-digest', 'active'),
('Expire Inactive Sessions', 'Clean up sessions that have been inactive for more than 24 hours', '0 */6 * * *', '/api/cron/expire-sessions', 'active'),
('Award Daily Login Bonus', 'Award coins to users who logged in today', '59 23 * * *', '/api/cron/daily-bonus', 'active')
ON CONFLICT DO NOTHING;

-- =============================================
-- FEATURE REQUESTS (Roadmap)
-- =============================================
INSERT INTO feature_request (title, description, category, status, votes, quarter, is_public) VALUES
-- Considering features
('Apple Calendar Sync', 'Sync with Apple Calendar', 'calendar', 'considering', 12, NULL, true),
('AI Journal Insights', 'AI-powered reflection prompts', 'journal', 'considering', 24, NULL, true),
('Activity Feed', 'See friends'' achievements and milestones', 'social', 'considering', 8, NULL, true),
('Export Data', 'Download your data as CSV/JSON', 'analytics', 'considering', 5, NULL, true),
('Apple Watch App', 'Quick habit logging from watch', 'platform', 'considering', 18, NULL, true),
-- Planned features
('Ambient Sounds', 'Background sounds for focus sessions', 'productivity', 'planned', 32, 'Q2 2026', true),
('Year Heatmap', 'GitHub-style yearly activity view', 'calendar', 'planned', 28, 'Q2 2026', true),
('Mood Analytics', 'Visualize mood trends over time', 'journal', 'planned', 19, 'Q2 2026', true),
('Daily Deals', 'Rotating shop discounts', 'gamification', 'planned', 15, 'Q2 2026', true),
('Seasonal Events', 'Limited-time items and challenges', 'gamification', 'planned', 22, 'Q3 2026', true),
('Habit Challenges', 'Create group challenges with friends', 'social', 'planned', 35, 'Q3 2026', true),
('AI Insights', 'Personalized habit recommendations', 'analytics', 'planned', 41, 'Q3 2026', true),
('iOS App', 'Native iPhone and iPad app', 'platform', 'planned', 67, 'Q4 2026', true),
('Android App', 'Native Android app', 'platform', 'planned', 54, 'Q4 2026', true),
-- In Progress
('Habit Correlations', 'Discover which habits pair well', 'analytics', 'in-progress', 38, 'Q2 2026', true)
ON CONFLICT DO NOTHING;

-- =============================================
-- TRACKING CODES
-- =============================================
INSERT INTO tracking_code (name, code_type, tracking_id, placement, is_active) VALUES
('Google AdSense', 'google_ads', 'ca-pub-9040114877467261', 'head', true)
ON CONFLICT DO NOTHING;

-- =============================================
-- Recalculate all existing user levels
-- =============================================
UPDATE reward_balance SET level = calculate_level(total_xp);

COMMENT ON TABLE subscription_plan IS 'Seeded with Free, Pro, Premium plans';
COMMENT ON TABLE achievement_definition IS 'Seeded with streak, level, habits, perfect, focus badges';
COMMENT ON TABLE admin_role IS 'Seeded with super_admin, admin, moderator, support roles';
