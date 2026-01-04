-- =============================================
-- 023: Feature Flags System
-- Toggle pages/features on/off from admin panel
-- Plan-based page access control
-- =============================================

-- Feature Flags Table
CREATE TABLE feature_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Feature identification
  feature_key VARCHAR(100) UNIQUE NOT NULL,
  feature_name VARCHAR(100) NOT NULL,
  feature_type VARCHAR(20) NOT NULL DEFAULT 'page',
  description TEXT,
  icon VARCHAR(50),
  route VARCHAR(100),
  
  -- Status
  enabled BOOLEAN NOT NULL DEFAULT true,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  
  -- Display settings (when disabled)
  disabled_title VARCHAR(200) DEFAULT 'Coming Soon!',
  disabled_message TEXT DEFAULT 'This feature is currently under development.',
  disabled_icon VARCHAR(50) DEFAULT 'construction',
  show_eta BOOLEAN DEFAULT false,
  eta_date DATE,
  
  -- Plan-based access (NULL = all plans can access)
  required_plan VARCHAR(20) DEFAULT NULL,
  allowed_plans TEXT[] DEFAULT NULL,
  
  -- Gradual rollout
  rollout_percentage INTEGER DEFAULT 100 CHECK (rollout_percentage >= 0 AND rollout_percentage <= 100),
  
  -- Beta testers (specific user IDs)
  beta_user_ids UUID[] DEFAULT NULL,
  
  -- Categorization
  category VARCHAR(50) DEFAULT 'core',
  sort_order INTEGER DEFAULT 0,
  show_in_sidebar BOOLEAN DEFAULT true,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES profiles(id)
);

-- Feature Flag Change Log (Audit)
CREATE TABLE feature_flag_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_id UUID NOT NULL REFERENCES feature_flags(id) ON DELETE CASCADE,
  
  -- Change details
  action VARCHAR(20) NOT NULL,
  field_changed VARCHAR(50),
  old_value TEXT,
  new_value TEXT,
  
  -- Who made the change
  changed_by UUID NOT NULL REFERENCES profiles(id),
  changed_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Context
  reason TEXT,
  ip_address VARCHAR(45)
);

-- Indexes
CREATE INDEX idx_feature_flags_key ON feature_flags(feature_key);
CREATE INDEX idx_feature_flags_type ON feature_flags(feature_type);
CREATE INDEX idx_feature_flags_enabled ON feature_flags(enabled);
CREATE INDEX idx_feature_flags_category ON feature_flags(category);
CREATE INDEX idx_feature_flag_logs_feature ON feature_flag_logs(feature_id);
CREATE INDEX idx_feature_flag_logs_changed_at ON feature_flag_logs(changed_at DESC);

-- RLS
ALTER TABLE feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_flag_logs ENABLE ROW LEVEL SECURITY;

-- Everyone can read flags (needed for middleware/sidebar)
CREATE POLICY "Feature flags public read" ON feature_flags FOR SELECT USING (true);

-- Only admins can modify flags
CREATE POLICY "Admins can insert flags" ON feature_flags 
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "Admins can update flags" ON feature_flags 
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "Admins can delete flags" ON feature_flags 
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- Only admins can view logs
CREATE POLICY "Admins can view logs" ON feature_flag_logs 
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "System can insert logs" ON feature_flag_logs 
  FOR INSERT WITH CHECK (true);

-- Insert default page flags
INSERT INTO feature_flags (feature_key, feature_name, feature_type, description, icon, route, category, sort_order, required_plan, show_in_sidebar) VALUES
  -- Core Pages (Free)
  ('page_dashboard', 'Dashboard', 'page', 'Main user dashboard with stats and overview', 'LayoutDashboard', '/dashboard', 'core', 1, NULL, true),
  ('page_habits', 'Habits', 'page', 'Create and track daily habits', 'CheckSquare', '/habits', 'core', 2, NULL, true),
  ('page_focus', 'Focus Timer', 'page', 'Pomodoro-style focus sessions', 'Timer', '/focus', 'core', 3, NULL, true),
  ('page_streak', 'Streak', 'page', 'Advanced streak tracking and milestones', 'Flame', '/streak', 'premium', 4, 'pro', true),
  ('page_notifications', 'Notifications', 'page', 'View all notifications', 'Bell', '/notifications', 'core', 5, NULL, true),
  ('page_profile', 'Profile', 'page', 'User profile and public page', 'User', '/profile', 'core', 6, NULL, true),
  ('page_settings', 'Settings', 'page', 'Account and app settings', 'Settings', '/settings', 'core', 7, NULL, true),
  
  -- Analytics (Free: basic, Pro: advanced)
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
  ('page_projects', 'Projects', 'page', 'Long-term project tracking', 'FolderKanban', '/projects', 'premium', 32, 'pro', true),
  
  -- Feature Flags (not pages)
  ('feature_focus_sounds', 'Focus Sounds', 'feature', 'Ambient sounds during focus sessions', 'Volume2', NULL, 'feature', 100, 'pro', false),
  ('feature_custom_themes', 'Custom Themes', 'feature', 'Custom color themes', 'Palette', NULL, 'feature', 101, 'pro', false),
  ('feature_data_export', 'Data Export', 'feature', 'Export habit data to CSV/JSON', 'Download', NULL, 'feature', 102, 'pro', false),
  ('feature_api_access', 'API Access', 'feature', 'Access to developer API', 'Code', NULL, 'feature', 103, 'premium', false);

-- Function to check if feature is enabled for user
CREATE OR REPLACE FUNCTION check_feature_access(
  p_feature_key VARCHAR(100),
  p_user_id UUID DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  v_flag feature_flags%ROWTYPE;
  v_user_plan VARCHAR(20);
  v_result JSON;
BEGIN
  -- Get the flag
  SELECT * INTO v_flag FROM feature_flags WHERE feature_key = p_feature_key;
  
  -- If flag doesn't exist, allow access
  IF NOT FOUND THEN
    RETURN json_build_object(
      'allowed', true,
      'reason', 'no_flag'
    );
  END IF;
  
  -- If globally disabled
  IF NOT v_flag.enabled THEN
    RETURN json_build_object(
      'allowed', false,
      'reason', 'disabled',
      'status', v_flag.status,
      'title', v_flag.disabled_title,
      'message', v_flag.disabled_message,
      'icon', v_flag.disabled_icon,
      'show_eta', v_flag.show_eta,
      'eta_date', v_flag.eta_date
    );
  END IF;
  
  -- Check if user is beta tester
  IF v_flag.beta_user_ids IS NOT NULL AND p_user_id = ANY(v_flag.beta_user_ids) THEN
    RETURN json_build_object('allowed', true, 'reason', 'beta_user');
  END IF;
  
  -- Check rollout percentage
  IF v_flag.rollout_percentage < 100 THEN
    -- Use user_id hash for consistent rollout
    IF p_user_id IS NOT NULL THEN
      IF (abs(hashtext(p_user_id::text)) % 100) >= v_flag.rollout_percentage THEN
        RETURN json_build_object(
          'allowed', false,
          'reason', 'rollout',
          'status', 'coming_soon',
          'title', 'Coming Soon!',
          'message', 'This feature is being rolled out gradually. You''ll get access soon!'
        );
      END IF;
    END IF;
  END IF;
  
  -- Check plan requirements
  IF v_flag.required_plan IS NOT NULL OR v_flag.allowed_plans IS NOT NULL THEN
    -- Get user's plan
    SELECT COALESCE(up.plan_type, 'free') INTO v_user_plan
    FROM user_plans up WHERE up.user_id = p_user_id;
    
    IF v_user_plan IS NULL THEN v_user_plan := 'free'; END IF;
    
    -- Check required_plan (minimum plan)
    IF v_flag.required_plan IS NOT NULL THEN
      IF v_flag.required_plan = 'premium' AND v_user_plan NOT IN ('premium') THEN
        RETURN json_build_object(
          'allowed', false,
          'reason', 'plan_required',
          'required_plan', v_flag.required_plan,
          'user_plan', v_user_plan,
          'title', 'Premium Feature',
          'message', 'Upgrade to ' || initcap(v_flag.required_plan) || ' to access this feature.'
        );
      ELSIF v_flag.required_plan = 'pro' AND v_user_plan NOT IN ('pro', 'premium') THEN
        RETURN json_build_object(
          'allowed', false,
          'reason', 'plan_required',
          'required_plan', v_flag.required_plan,
          'user_plan', v_user_plan,
          'title', 'Pro Feature',
          'message', 'Upgrade to ' || initcap(v_flag.required_plan) || ' or higher to access this feature.'
        );
      END IF;
    END IF;
    
    -- Check allowed_plans (specific plans)
    IF v_flag.allowed_plans IS NOT NULL AND array_length(v_flag.allowed_plans, 1) > 0 THEN
      IF NOT (v_user_plan = ANY(v_flag.allowed_plans)) THEN
        RETURN json_build_object(
          'allowed', false,
          'reason', 'plan_not_allowed',
          'allowed_plans', v_flag.allowed_plans,
          'user_plan', v_user_plan,
          'title', 'Upgrade Required',
          'message', 'This feature requires a ' || array_to_string(v_flag.allowed_plans, ' or ') || ' plan.'
        );
      END IF;
    END IF;
  END IF;
  
  -- All checks passed
  RETURN json_build_object('allowed', true, 'reason', 'ok');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get all features for sidebar (with user's access status)
CREATE OR REPLACE FUNCTION get_sidebar_features(p_user_id UUID DEFAULT NULL)
RETURNS JSON AS $$
DECLARE
  v_result JSON;
BEGIN
  SELECT json_agg(
    json_build_object(
      'feature_key', f.feature_key,
      'feature_name', f.feature_name,
      'icon', f.icon,
      'route', f.route,
      'category', f.category,
      'enabled', f.enabled,
      'status', f.status,
      'required_plan', f.required_plan,
      'access', check_feature_access(f.feature_key, p_user_id)
    ) ORDER BY f.sort_order
  ) INTO v_result
  FROM feature_flags f
  WHERE f.feature_type = 'page' 
    AND f.show_in_sidebar = true;
  
  RETURN COALESCE(v_result, '[]'::json);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_feature_flag_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER feature_flags_updated_at
  BEFORE UPDATE ON feature_flags
  FOR EACH ROW
  EXECUTE FUNCTION update_feature_flag_timestamp();


-- Function to check feature access by route (for middleware)
-- This is a separate function that takes route and user_plan directly
CREATE OR REPLACE FUNCTION check_feature_access(
  p_route VARCHAR(100),
  p_user_id UUID,
  p_user_plan VARCHAR(20)
)
RETURNS JSON AS $$
DECLARE
  v_flag feature_flags%ROWTYPE;
BEGIN
  -- Get the flag by route
  SELECT * INTO v_flag FROM feature_flags WHERE route = p_route;
  
  -- If flag doesn't exist, allow access
  IF NOT FOUND THEN
    RETURN json_build_object(
      'has_access', true,
      'reason', 'no_flag'
    );
  END IF;
  
  -- If globally disabled
  IF NOT v_flag.enabled THEN
    RETURN json_build_object(
      'has_access', false,
      'reason', 'disabled',
      'feature_name', v_flag.feature_name,
      'status', v_flag.status,
      'disabled_title', v_flag.disabled_title,
      'disabled_message', v_flag.disabled_message,
      'disabled_icon', v_flag.disabled_icon,
      'show_eta', v_flag.show_eta,
      'eta_date', v_flag.eta_date
    );
  END IF;
  
  -- Check if user is beta tester
  IF v_flag.beta_user_ids IS NOT NULL AND p_user_id = ANY(v_flag.beta_user_ids) THEN
    RETURN json_build_object('has_access', true, 'reason', 'beta_user');
  END IF;
  
  -- Check rollout percentage
  IF v_flag.rollout_percentage < 100 THEN
    IF p_user_id IS NOT NULL THEN
      IF (abs(hashtext(p_user_id::text)) % 100) >= v_flag.rollout_percentage THEN
        RETURN json_build_object(
          'has_access', false,
          'reason', 'rollout',
          'feature_name', v_flag.feature_name,
          'status', 'coming_soon',
          'disabled_title', 'Coming Soon!',
          'disabled_message', 'This feature is being rolled out gradually. You will get access soon!'
        );
      END IF;
    END IF;
  END IF;
  
  -- Check plan requirements
  IF v_flag.required_plan IS NOT NULL OR v_flag.allowed_plans IS NOT NULL THEN
    -- Check required_plan (minimum plan)
    IF v_flag.required_plan IS NOT NULL THEN
      IF v_flag.required_plan = 'premium' AND p_user_plan NOT IN ('premium') THEN
        RETURN json_build_object(
          'has_access', false,
          'reason', 'plan_required',
          'feature_name', v_flag.feature_name,
          'required_plan', v_flag.required_plan,
          'user_plan', p_user_plan,
          'disabled_title', 'Premium Feature',
          'disabled_message', 'Upgrade to Premium to access this feature.'
        );
      ELSIF v_flag.required_plan = 'pro' AND p_user_plan NOT IN ('pro', 'premium') THEN
        RETURN json_build_object(
          'has_access', false,
          'reason', 'plan_required',
          'feature_name', v_flag.feature_name,
          'required_plan', v_flag.required_plan,
          'user_plan', p_user_plan,
          'disabled_title', 'Pro Feature',
          'disabled_message', 'Upgrade to Pro or higher to access this feature.'
        );
      END IF;
    END IF;
    
    -- Check allowed_plans (specific plans)
    IF v_flag.allowed_plans IS NOT NULL AND array_length(v_flag.allowed_plans, 1) > 0 THEN
      IF NOT (p_user_plan = ANY(v_flag.allowed_plans)) THEN
        RETURN json_build_object(
          'has_access', false,
          'reason', 'plan_not_allowed',
          'feature_name', v_flag.feature_name,
          'allowed_plans', v_flag.allowed_plans,
          'user_plan', p_user_plan,
          'disabled_title', 'Upgrade Required',
          'disabled_message', 'This feature requires a different plan.'
        );
      END IF;
    END IF;
  END IF;
  
  -- All checks passed
  RETURN json_build_object('has_access', true, 'reason', 'ok');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update get_sidebar_features to return a table instead of JSON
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
