-- =============================================
-- 016: Seed Data
-- Initial data for plans, achievements, shop items, etc.
-- =============================================

-- Subscription Plans (Updated January 2026)
-- Free: All core features unlimited, with ads
-- Pro: ₹49/mo (₹399/yr) - No ads + Analytics + Custom Icons + CSV Export
-- Premium: ₹89/mo (₹719/yr) - Everything in Pro + JSON Export + Priority Support
INSERT INTO subscription_plan (key, name, description, price_monthly, price_yearly, features, limits, is_featured, sort_order) VALUES
('free', 'Free', 'All core features unlimited, with ads', 0, 0, 
  '{"ads": true, "analytics": false, "custom_icons": false, "export_csv": false, "export_json": false, "email_support": false, "priority_support": false}',
  '{"max_habits": -1, "max_categories": -1, "max_tags_per_habit": -1, "max_focus_sessions_daily": -1, "focus_session_max_minutes": 180, "max_friends": -1, "max_reminders_per_habit": -1, "history_retention_days": -1, "max_journal_entries_monthly": -1, "xp_multiplier": 1.0, "coin_multiplier": 1.0, "daily_bonus_xp": 0, "focus_coins_bonus": 0, "shop_discount_percent": 0, "level_cap": -1}',
  false, 1),
('pro', 'Pro', 'No ads + Analytics + Custom Icons + CSV Export', 49, 399,
  '{"ads": false, "analytics": true, "custom_icons": true, "export_csv": true, "export_json": false, "email_support": true, "priority_support": false}',
  '{"max_habits": -1, "max_categories": -1, "max_tags_per_habit": -1, "max_focus_sessions_daily": -1, "focus_session_max_minutes": 180, "max_friends": -1, "max_reminders_per_habit": -1, "history_retention_days": -1, "max_journal_entries_monthly": -1, "xp_multiplier": 1.2, "coin_multiplier": 1.2, "daily_bonus_xp": 50, "focus_coins_bonus": 3, "shop_discount_percent": 15, "level_cap": -1}',
  true, 2),
('premium', 'Premium', 'Everything in Pro + JSON Export + Priority Support', 89, 719,
  '{"ads": false, "analytics": true, "custom_icons": true, "export_csv": true, "export_json": true, "email_support": true, "priority_support": true}',
  '{"max_habits": -1, "max_categories": -1, "max_tags_per_habit": -1, "max_focus_sessions_daily": -1, "focus_session_max_minutes": 180, "max_friends": -1, "max_reminders_per_habit": -1, "history_retention_days": -1, "max_journal_entries_monthly": -1, "xp_multiplier": 1.5, "coin_multiplier": 1.5, "daily_bonus_xp": 100, "focus_coins_bonus": 5, "shop_discount_percent": 25, "level_cap": -1}',
  false, 3);

-- Achievement Definitions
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
('premium_member', 'Premium Member', 'Upgraded to Premium plan', 'crown', 'special', 'legendary', 'plan', 1, '{"type": "plan", "value": "premium"}', 200, 0, 51);

-- Shop Items: Will be added separately with better design
-- See: docs/SHOP_ASSETS_REDESIGN_PLAN.md

-- Feature Flags
INSERT INTO feature_flag (key, name, description, is_enabled, rollout_percentage) VALUES
('challenges', 'Challenges Feature', 'Enable challenges system', true, 100),
('social_leaderboard', 'Social Leaderboard', 'Friends leaderboard feature', true, 100),
('ai_insights', 'AI Insights', 'AI-powered habit insights', false, 0),
('calendar_sync', 'Calendar Sync', 'Sync with external calendars', false, 0);

-- System Config
INSERT INTO system_config (key, value, description) VALUES
('xp_per_level', '{"base": 100, "multiplier": 1.5}', 'XP required per level calculation'),
('streak_bonus', '{"weekly": 5, "monthly": 25}', 'Bonus XP for streak milestones'),
('daily_limits', '{"free_focus_sessions": -1, "free_habits": -1}', 'Daily limits for free users (all unlimited)'),
('maintenance_mode', '{"enabled": false, "message": ""}', 'Maintenance mode settings');
