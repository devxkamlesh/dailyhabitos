-- =============================================
-- 016: Seed Data - Achievements & Badges
-- =============================================

-- Level Rewards (1-100)
INSERT INTO level_rewards (level, coin_reward, streak_freeze_reward, unlock_type, unlock_value) VALUES
(1, 10, 0, NULL, NULL), (2, 10, 0, NULL, NULL), (3, 10, 0, NULL, NULL), (4, 10, 0, NULL, NULL),
(5, 10, 1, 'feature', 'custom_colors'), (6, 10, 0, NULL, NULL), (7, 10, 0, NULL, NULL),
(8, 10, 0, NULL, NULL), (9, 10, 0, NULL, NULL), (10, 10, 1, 'theme', 'dark_blue'),
(11, 10, 0, NULL, NULL), (12, 10, 0, NULL, NULL), (13, 10, 0, NULL, NULL), (14, 10, 0, NULL, NULL),
(15, 10, 1, 'feature', 'icon_pack_1'), (16, 10, 0, NULL, NULL), (17, 10, 0, NULL, NULL),
(18, 10, 0, NULL, NULL), (19, 10, 0, NULL, NULL), (20, 10, 1, 'feature', 'profile_banner'),
(21, 10, 0, NULL, NULL), (22, 10, 0, NULL, NULL), (23, 10, 0, NULL, NULL), (24, 10, 0, NULL, NULL),
(25, 50, 1, 'badge', 'dedicated'), (26, 10, 0, NULL, NULL), (27, 10, 0, NULL, NULL),
(28, 10, 0, NULL, NULL), (29, 10, 0, NULL, NULL), (30, 10, 1, 'feature', 'icon_pack_2'),
(31, 10, 0, NULL, NULL), (32, 10, 0, NULL, NULL), (33, 10, 0, NULL, NULL), (34, 10, 0, NULL, NULL),
(35, 10, 1, NULL, NULL), (36, 10, 0, NULL, NULL), (37, 10, 0, NULL, NULL), (38, 10, 0, NULL, NULL),
(39, 10, 0, NULL, NULL), (40, 10, 1, 'feature', 'animated_avatar'),
(41, 10, 0, NULL, NULL), (42, 10, 0, NULL, NULL), (43, 10, 0, NULL, NULL), (44, 10, 0, NULL, NULL),
(45, 10, 1, NULL, NULL), (46, 10, 0, NULL, NULL), (47, 10, 0, NULL, NULL), (48, 10, 0, NULL, NULL),
(49, 10, 0, NULL, NULL), (50, 500, 2, 'badge', 'half_century'),
(51, 10, 0, NULL, NULL), (52, 10, 0, NULL, NULL), (53, 10, 0, NULL, NULL), (54, 10, 0, NULL, NULL),
(55, 10, 1, NULL, NULL), (56, 10, 0, NULL, NULL), (57, 10, 0, NULL, NULL), (58, 10, 0, NULL, NULL),
(59, 10, 0, NULL, NULL), (60, 10, 1, NULL, NULL), (61, 10, 0, NULL, NULL), (62, 10, 0, NULL, NULL),
(63, 10, 0, NULL, NULL), (64, 10, 0, NULL, NULL), (65, 10, 1, NULL, NULL), (66, 10, 0, NULL, NULL),
(67, 10, 0, NULL, NULL), (68, 10, 0, NULL, NULL), (69, 10, 0, NULL, NULL), (70, 10, 1, NULL, NULL),
(71, 10, 0, NULL, NULL), (72, 10, 0, NULL, NULL), (73, 10, 0, NULL, NULL), (74, 10, 0, NULL, NULL),
(75, 100, 2, 'theme', 'exclusive_gold'), (76, 10, 0, NULL, NULL), (77, 10, 0, NULL, NULL),
(78, 10, 0, NULL, NULL), (79, 10, 0, NULL, NULL), (80, 10, 1, NULL, NULL), (81, 10, 0, NULL, NULL),
(82, 10, 0, NULL, NULL), (83, 10, 0, NULL, NULL), (84, 10, 0, NULL, NULL), (85, 10, 1, NULL, NULL),
(86, 10, 0, NULL, NULL), (87, 10, 0, NULL, NULL), (88, 10, 0, NULL, NULL), (89, 10, 0, NULL, NULL),
(90, 10, 1, NULL, NULL), (91, 10, 0, NULL, NULL), (92, 10, 0, NULL, NULL), (93, 10, 0, NULL, NULL),
(94, 10, 0, NULL, NULL), (95, 10, 1, NULL, NULL), (96, 10, 0, NULL, NULL), (97, 10, 0, NULL, NULL),
(98, 10, 0, NULL, NULL), (99, 10, 0, NULL, NULL), (100, 1000, 5, 'badge', 'centurion');

-- Badges - Streak Category
INSERT INTO badges (name, description, icon, rarity, category, requirement_type, requirement_value, xp_reward, coin_reward, ap_reward, sort_order) VALUES
('Week Warrior', 'Maintain a 7-day streak', 'flame', 'common', 'streak', 'global_streak', 7, 50, 10, 10, 1),
('Fortnight Fighter', 'Maintain a 14-day streak', 'flame', 'common', 'streak', 'global_streak', 14, 100, 25, 15, 2),
('Monthly Master', 'Maintain a 30-day streak', 'flame', 'rare', 'streak', 'global_streak', 30, 200, 50, 25, 3),
('Two-Month Titan', 'Maintain a 60-day streak', 'flame', 'rare', 'streak', 'global_streak', 60, 400, 100, 40, 4),
('Quarter Champion', 'Maintain a 90-day streak', 'flame', 'epic', 'streak', 'global_streak', 90, 600, 150, 50, 5),
('Half-Year Hero', 'Maintain a 180-day streak', 'flame', 'epic', 'streak', 'global_streak', 180, 1000, 300, 75, 6),
('Year Legend', 'Maintain a 365-day streak', 'crown', 'legendary', 'streak', 'global_streak', 365, 2500, 1000, 100, 7);

-- Badges - Level Category
INSERT INTO badges (name, description, icon, rarity, category, requirement_type, requirement_value, xp_reward, coin_reward, ap_reward, sort_order) VALUES
('Dedicated', 'Reach level 25', 'award', 'rare', 'level', 'level_reached', 25, 100, 50, 25, 10),
('Half Century', 'Reach level 50', 'trophy', 'epic', 'level', 'level_reached', 50, 250, 100, 50, 11),
('Centurion', 'Reach level 100', 'crown', 'legendary', 'level', 'level_reached', 100, 500, 250, 100, 12);

-- Badges - Category Mastery
INSERT INTO badges (name, description, icon, rarity, category, requirement_type, requirement_value, requirement_category, xp_reward, coin_reward, ap_reward, sort_order) VALUES
('Morning Master', 'Complete 100 morning habits', 'sunrise', 'rare', 'category_mastery', 'category_completions', 100, 'morning', 150, 50, 30, 20),
('Work Warrior', 'Complete 100 work habits', 'briefcase', 'rare', 'category_mastery', 'category_completions', 100, 'work', 150, 50, 30, 21),
('Night Ninja', 'Complete 100 night habits', 'moon', 'rare', 'category_mastery', 'category_completions', 100, 'night', 150, 50, 30, 22),
('Health Hero', 'Complete 100 health habits', 'heart', 'rare', 'category_mastery', 'category_completions', 100, 'health', 150, 50, 30, 23),
('Focus Champion', 'Complete 50 focus sessions', 'target', 'rare', 'category_mastery', 'focus_sessions', 50, 'focus', 200, 75, 40, 24);

-- Badges - Special
INSERT INTO badges (name, description, icon, rarity, category, requirement_type, requirement_value, xp_reward, coin_reward, ap_reward, sort_order) VALUES
('Early Bird', 'Complete a habit before 5 AM', 'sun', 'rare', 'special', 'early_completion', 1, 50, 20, 15, 30),
('Night Owl', 'Complete a habit after midnight', 'moon-star', 'rare', 'special', 'late_completion', 1, 50, 20, 15, 31),
('Perfectionist', '100% completion for 30 days', 'check-circle', 'epic', 'special', 'perfect_days', 30, 200, 100, 50, 32),
('Comeback Kid', 'Recover from 0 to 7-day streak', 'refresh-cw', 'rare', 'special', 'streak_recovery', 7, 75, 30, 20, 33),
('Speed Demon', 'Complete all habits within 1 hour', 'zap', 'epic', 'special', 'speed_completion', 1, 100, 50, 35, 34);

-- Achievements - Consistency
INSERT INTO achievements (name, description, icon, category, tier, requirement_type, requirement_value, xp_reward, coin_reward, ap_reward, sort_order) VALUES
('Streak Starter', 'Maintain a 3-day streak', 'flame', 'consistency', 'bronze', 'global_streak', 3, 25, 5, 10, 1),
('Streak Builder', 'Maintain a 7-day streak', 'flame', 'consistency', 'silver', 'global_streak', 7, 50, 10, 15, 2),
('Streak Master', 'Maintain a 30-day streak', 'flame', 'consistency', 'gold', 'global_streak', 30, 150, 50, 30, 3),
('Streak Legend', 'Maintain a 100-day streak', 'flame', 'consistency', 'platinum', 'global_streak', 100, 500, 200, 75, 4),
('Perfect Start', 'Complete 1 perfect day', 'star', 'consistency', 'bronze', 'perfect_days', 1, 25, 5, 10, 5),
('Perfect Week', 'Complete 7 perfect days', 'star', 'consistency', 'silver', 'perfect_days', 7, 100, 20, 25, 6),
('Perfect Month', 'Complete 30 perfect days', 'star', 'consistency', 'gold', 'perfect_days', 30, 300, 100, 50, 7),
('Perfect Quarter', 'Complete 90 perfect days', 'star', 'consistency', 'platinum', 'perfect_days', 90, 750, 300, 100, 8);

-- Achievements - Milestones
INSERT INTO achievements (name, description, icon, category, tier, requirement_type, requirement_value, xp_reward, coin_reward, ap_reward, sort_order) VALUES
('First Steps', 'Complete 10 habits', 'footprints', 'milestones', 'bronze', 'total_completions', 10, 25, 5, 10, 10),
('Getting Started', 'Complete 50 habits', 'footprints', 'milestones', 'silver', 'total_completions', 50, 50, 15, 20, 11),
('Habit Builder', 'Complete 200 habits', 'footprints', 'milestones', 'gold', 'total_completions', 200, 150, 50, 40, 12),
('Habit Master', 'Complete 500 habits', 'footprints', 'milestones', 'gold', 'total_completions', 500, 300, 100, 60, 13),
('Habit Legend', 'Complete 1000 habits', 'crown', 'milestones', 'platinum', 'total_completions', 1000, 500, 250, 100, 14);

-- Achievements - Focus
INSERT INTO achievements (name, description, icon, category, tier, requirement_type, requirement_value, xp_reward, coin_reward, ap_reward, sort_order) VALUES
('Focus Beginner', 'Complete 5 focus sessions', 'target', 'focus', 'bronze', 'focus_sessions', 5, 25, 10, 10, 20),
('Focus Apprentice', 'Complete 25 focus sessions', 'target', 'focus', 'silver', 'focus_sessions', 25, 75, 30, 25, 21),
('Focus Expert', 'Complete 100 focus sessions', 'target', 'focus', 'gold', 'focus_sessions', 100, 200, 75, 50, 22),
('Focus Master', 'Complete 500 focus sessions', 'target', 'focus', 'platinum', 'focus_sessions', 500, 500, 200, 100, 23),
('Hour of Focus', 'Accumulate 1 hour of focus time', 'clock', 'focus', 'bronze', 'focus_hours', 1, 25, 5, 10, 24),
('Day of Focus', 'Accumulate 10 hours of focus time', 'clock', 'focus', 'silver', 'focus_hours', 10, 100, 30, 30, 25),
('Week of Focus', 'Accumulate 50 hours of focus time', 'clock', 'focus', 'gold', 'focus_hours', 50, 300, 100, 60, 26),
('Month of Focus', 'Accumulate 200 hours of focus time', 'clock', 'focus', 'platinum', 'focus_hours', 200, 750, 300, 100, 27);

-- Achievements - Explorer
INSERT INTO achievements (name, description, icon, category, tier, requirement_type, requirement_value, xp_reward, coin_reward, ap_reward, sort_order) VALUES
('Category Explorer', 'Create habits in all 5 categories', 'compass', 'explorer', 'silver', 'categories_used', 5, 50, 20, 20, 30),
('Journal Keeper', 'Write 10 journal entries', 'book-open', 'explorer', 'bronze', 'journal_entries', 10, 50, 15, 15, 31),
('Reflective Mind', 'Write 50 journal entries', 'book-open', 'explorer', 'silver', 'journal_entries', 50, 150, 50, 35, 32),
('Deep Thinker', 'Write 200 journal entries', 'book-open', 'explorer', 'gold', 'journal_entries', 200, 400, 150, 75, 33);
