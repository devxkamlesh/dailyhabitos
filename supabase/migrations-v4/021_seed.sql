-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 021_seed.sql
-- Domain: Seed data (roles, plans, achievements, shop, status, config)
-- =============================================

-- ---------------------------------------------
-- Admin roles
-- ---------------------------------------------
INSERT INTO admin_role (key, name, description, permissions) VALUES
  ('super_admin', 'Super Admin', 'Full access to everything', '["*"]'),
  ('admin', 'Admin', 'Manage users, content, billing', '["users","content","billing","support"]'),
  ('moderator', 'Moderator', 'Moderate content + support', '["content","support"]'),
  ('support', 'Support', 'Handle support tickets', '["support"]')
ON CONFLICT (key) DO NOTHING;

-- ---------------------------------------------
-- Subscription plans
-- ---------------------------------------------
INSERT INTO subscription_plan (key, name, description, price_monthly, price_yearly, features, limits, is_active, is_featured, sort_order) VALUES
  ('free', 'Free', 'Get started with the basics', 0, 0,
    '{"ads": true, "analytics": "basic", "export": "none"}',
    '{"habits": 12, "focus_sessions": 10}', true, false, 0),
  ('pro', 'Pro', 'For serious habit builders', 19900, 199900,
    '{"ads": false, "analytics": "advanced", "export": "csv", "custom_themes": true}',
    '{"habits": -1, "focus_sessions": -1}', true, true, 1),
  ('premium', 'Premium', 'Everything, unlocked', 39900, 399900,
    '{"ads": false, "analytics": "full", "export": "all", "custom_themes": true, "api_access": true}',
    '{"habits": -1, "focus_sessions": -1}', true, false, 2)
ON CONFLICT (key) DO NOTHING;

-- ---------------------------------------------
-- Streak milestone achievements (includes mythic — fixed in V4)
-- ---------------------------------------------
INSERT INTO achievement_definition (key, name, description, category, xp_reward, coin_reward, rarity, icon, requirement_type, requirement_value, criteria) VALUES
  ('streak_7',  'Week Warrior',      'Maintain a 7-day streak',   'streak', 50,  25,  'common',    'flame',  'streak_days', 7,   '{"type":"streak_days","value":7}'),
  ('streak_14', 'Fortnight Fighter', 'Maintain a 14-day streak',  'streak', 100, 50,  'uncommon',  'flame',  'streak_days', 14,  '{"type":"streak_days","value":14}'),
  ('streak_30', 'Monthly Master',    'Maintain a 30-day streak',  'streak', 200, 100, 'rare',      'flame',  'streak_days', 30,  '{"type":"streak_days","value":30}'),
  ('streak_60', 'Discipline Warrior','Maintain a 60-day streak',  'streak', 400, 200, 'epic',      'flame',  'streak_days', 60,  '{"type":"streak_days","value":60}'),
  ('streak_100','Century Champion',  'Maintain a 100-day streak', 'streak', 750, 400, 'legendary', 'crown',  'streak_days', 100, '{"type":"streak_days","value":100}'),
  ('streak_365','Year Legend',       'Maintain a 365-day streak', 'streak', 2000,1000,'mythic',    'trophy', 'streak_days', 365, '{"type":"streak_days","value":365}')
ON CONFLICT (key) DO NOTHING;

-- ---------------------------------------------
-- Shop: icon packs (category 'icon_pack')
-- ---------------------------------------------
INSERT INTO shop_item (key, name, description, category, price, icon, sort_order, is_active) VALUES
  ('nature_pack',       'Nature Icon Pack',       '10 nature-themed icons',        'icon_pack', 400, 'leaf',      1, true),
  ('fitness_pack',      'Fitness Icon Pack',      '10 exercise & health icons',    'icon_pack', 400, 'dumbbell',  2, true),
  ('productivity_pack', 'Productivity Icon Pack', '10 work & focus icons',         'icon_pack', 400, 'briefcase', 3, true),
  ('mindfulness_pack',  'Mindfulness Icon Pack',  '10 meditation icons',           'icon_pack', 400, 'brain',     4, true),
  ('creative_pack',     'Creative Icon Pack',     '10 art & creativity icons',     'icon_pack', 400, 'palette',   5, true)
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description, price = EXCLUDED.price,
  icon = EXCLUDED.icon, sort_order = EXCLUDED.sort_order, is_active = EXCLUDED.is_active;

INSERT INTO icon_pack_content (pack_key, icon_name, icon_order) VALUES
  ('nature_pack','leaf',1),('nature_pack','tree',2),('nature_pack','flower',3),('nature_pack','sun',4),('nature_pack','moon',5),
  ('nature_pack','cloud',6),('nature_pack','droplet',7),('nature_pack','mountain',8),('nature_pack','sprout',9),('nature_pack','waves',10),
  ('fitness_pack','dumbbell',1),('fitness_pack','bike',2),('fitness_pack','heart-pulse',3),('fitness_pack','footprints',4),('fitness_pack','apple',5),
  ('fitness_pack','salad',6),('fitness_pack','medal',7),('fitness_pack','activity',8),('fitness_pack','timer',9),('fitness_pack','weight',10),
  ('productivity_pack','briefcase',1),('productivity_pack','calendar-check',2),('productivity_pack','clipboard-check',3),('productivity_pack','lightbulb',4),('productivity_pack','rocket',5),
  ('productivity_pack','trending-up',6),('productivity_pack','coffee',7),('productivity_pack','pen-tool',8),('productivity_pack','folder',9),('productivity_pack','file-text',10),
  ('mindfulness_pack','brain',1),('mindfulness_pack','smile',2),('mindfulness_pack','sparkles',3),('mindfulness_pack','wind',4),('mindfulness_pack','eye',5),
  ('mindfulness_pack','feather',6),('mindfulness_pack','infinity',7),('mindfulness_pack','sunrise',8),('mindfulness_pack','moon-star',9),('mindfulness_pack','circle-dot',10),
  ('creative_pack','palette',1),('creative_pack','music',2),('creative_pack','camera',3),('creative_pack','film',4),('creative_pack','mic',5),
  ('creative_pack','headphones',6),('creative_pack','paintbrush',7),('creative_pack','scissors',8),('creative_pack','image',9),('creative_pack','wand',10)
ON CONFLICT (pack_key, icon_name) DO NOTHING;

-- ---------------------------------------------
-- Status page services
-- ---------------------------------------------
INSERT INTO status_service (name, description, icon, display_order) VALUES
  ('API', 'Core REST API', 'server', 1),
  ('Web App', 'Dashboard & web client', 'globe', 2),
  ('Database', 'Supabase Postgres', 'database', 3),
  ('Notifications', 'Push & email delivery', 'bell', 4),
  ('Payments', 'Razorpay billing', 'credit-card', 5)
ON CONFLICT (name) DO NOTHING;

-- ---------------------------------------------
-- App config (public + private examples)
-- ---------------------------------------------
INSERT INTO app_config (key, value, description, category, is_public) VALUES
  ('app', '{"name":"Daily Habit OS","version":"4.0.0"}', 'App metadata', 'general', true),
  ('features', '{"shop":true,"blog":true,"tasks":true,"focus":true}', 'Global feature toggles', 'features', true),
  ('maintenance', '{"enabled":false,"message":""}', 'Maintenance mode', 'system', true)
ON CONFLICT (key) DO NOTHING;

-- ---------------------------------------------
-- Blog categories
-- ---------------------------------------------
INSERT INTO blog_category (slug, name, description, icon, color, sort_order) VALUES
  ('habit-building', 'Habit Building', 'Build lasting habits', 'target', 'primary', 1),
  ('productivity', 'Productivity', 'Get more done', 'zap', 'amber', 2),
  ('mindfulness', 'Mindfulness', 'Mental wellness', 'brain', 'cyan', 3),
  ('news', 'News & Updates', 'Product updates', 'megaphone', 'blue', 4)
ON CONFLICT (slug) DO NOTHING;

-- Initial leaderboard build
SELECT refresh_leaderboard();
