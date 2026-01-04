-- =============================================
-- 023b: Feature Flags Update
-- Run this if feature_flags table already exists
-- =============================================

-- Delete existing page data and re-insert with correct PRO tags
DELETE FROM feature_flags WHERE feature_type = 'page';

-- Insert default page flags with correct PRO tags
INSERT INTO feature_flags (feature_key, feature_name, feature_type, description, icon, route, category, sort_order, required_plan, show_in_sidebar) VALUES
  -- Core Pages (Free)
  ('page_dashboard', 'Dashboard', 'page', 'Main user dashboard with stats and overview', 'LayoutDashboard', '/dashboard', 'core', 1, NULL, true),
  ('page_habits', 'Habits', 'page', 'Create and track daily habits', 'CheckSquare', '/habits', 'core', 2, NULL, true),
  ('page_focus', 'Focus Timer', 'page', 'Pomodoro-style focus sessions', 'Timer', '/focus', 'core', 3, NULL, true),
  ('page_streak', 'Streak', 'page', 'Advanced streak tracking and milestones', 'Flame', '/streak', 'premium', 4, 'pro', true),
  ('page_notifications', 'Notifications', 'page', 'View all notifications', 'Bell', '/notifications', 'core', 5, NULL, true),
  ('page_profile', 'Profile', 'page', 'User profile and public page', 'User', '/profile', 'core', 6, NULL, true),
  ('page_settings', 'Settings', 'page', 'Account and app settings', 'Settings', '/settings', 'core', 7, NULL, true),
  
  -- Analytics (Free)
  ('page_analytics', 'Analytics', 'page', 'Habit analytics and insights', 'BarChart3', '/analytics', 'analytics', 10, NULL, true),
  ('page_progress', 'Progress', 'page', 'Detailed progress tracking', 'TrendingUp', '/progress', 'analytics', 11, NULL, true),
  ('page_history', 'History', 'page', 'Historical habit data', 'History', '/history', 'analytics', 12, NULL, true),
  ('page_calendar', 'Calendar', 'page', 'Calendar view of habits', 'Calendar', '/calendar', 'analytics', 13, NULL, true),
  
  -- Social Features
  ('page_leaderboard', 'Leaderboard', 'page', 'Global rankings and competition', 'Trophy', '/leaderboard', 'social', 20, NULL, true),
  ('page_friends', 'Friends', 'page', 'Social connections and challenges', 'Users', '/friends', 'social', 21, NULL, true),
  ('page_social_leaderboard', 'Friends Leaderboard', 'page', 'Compare progress with friends', 'Medal', '/social-leaderboard', 'social', 22, 'pro', true),
  ('page_achievements', 'Achievements', 'page', 'Badges and achievements', 'Award', '/achievements', 'social', 23, NULL, true),
  
  -- Premium Features
  ('page_journal', 'Journal', 'page', 'Daily journaling and reflections', 'BookOpen', '/journal', 'premium', 30, 'pro', true),
  ('page_shop', 'Shop', 'page', 'Buy themes, avatars, and power-ups', 'ShoppingBag', '/shop', 'premium', 31, NULL, true),
  ('page_projects', 'Projects', 'page', 'Long-term project tracking', 'FolderKanban', '/projects', 'premium', 32, 'pro', true);

-- Update get_sidebar_features to return a table
DROP FUNCTION IF EXISTS get_sidebar_features(UUID);
CREATE OR REPLACE FUNCTION get_sidebar_features(p_user_id UUID DEFAULT NULL)
RETURNS TABLE (
  feature_key VARCHAR(100),
  feature_name VARCHAR(100),
  icon VARCHAR(50),
  route VARCHAR(100),
  category VARCHAR(50),
  enabled BOOLEAN,
  status VARCHAR(20),
  required_plan VARCHAR(20),
  show_in_sidebar BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    f.feature_key,
    f.feature_name,
    f.icon,
    f.route,
    f.category,
    f.enabled,
    f.status,
    f.required_plan,
    f.show_in_sidebar
  FROM feature_flags f
  WHERE f.feature_type = 'page' 
    AND f.show_in_sidebar = true
  ORDER BY f.sort_order;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
