-- =============================================
-- 002: User Profiles & Settings
-- Core user tables: profiles, admins, user_settings
-- =============================================

-- Profiles table (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT,
  username VARCHAR(50) UNIQUE,
  display_name VARCHAR(50),
  bio TEXT,
  avatar_url TEXT,
  avatar_config JSONB DEFAULT '{"style": "adventurer", "seed": "user"}',
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'premium')),
  timezone TEXT DEFAULT 'UTC',
  is_admin BOOLEAN DEFAULT FALSE,
  
  -- Ban Status
  is_banned BOOLEAN DEFAULT FALSE,
  ban_reason TEXT,
  banned_at TIMESTAMPTZ,
  
  -- Social & Privacy
  social_links JSONB DEFAULT '{}',
  privacy_level VARCHAR(20) DEFAULT 'public' CHECK (privacy_level IN ('public', 'friends', 'private')),
  show_on_leaderboard BOOLEAN DEFAULT true,
  profile_theme VARCHAR(30) DEFAULT 'default',
  pinned_habits UUID[] DEFAULT '{}',
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Admins table
CREATE TABLE admins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- User settings
CREATE TABLE user_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  -- General
  theme TEXT DEFAULT 'system',
  notifications_enabled BOOLEAN DEFAULT true,
  timezone TEXT DEFAULT 'UTC',
  sound_effects BOOLEAN DEFAULT true,
  language VARCHAR(10) DEFAULT 'en',
  date_format VARCHAR(20) DEFAULT 'MM/DD/YYYY',
  week_start VARCHAR(10) DEFAULT 'sunday',
  
  -- Focus Settings
  focus_settings JSONB DEFAULT '{
    "focus_duration": 25,
    "short_break_duration": 5,
    "long_break_duration": 15,
    "sessions_until_long_break": 4,
    "auto_start_breaks": false,
    "auto_start_focus": false,
    "notification_sound": true
  }'::jsonb,
  
  -- Focus Goals
  focus_goals JSONB DEFAULT '{
    "daily_minutes_goal": 120,
    "daily_sessions_goal": 4,
    "weekly_minutes_goal": 600,
    "weekly_sessions_goal": 20
  }'::jsonb,
  
  -- Notification Settings
  notification_settings JSONB DEFAULT '{
    "habit_reminders": true,
    "streak_warnings": true,
    "friend_activity": true,
    "achievements": true,
    "email_notifications": false,
    "push_notifications": true,
    "quiet_hours_start": null,
    "quiet_hours_end": null
  }'::jsonb,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Indexes
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_username ON profiles(username);
CREATE INDEX idx_user_settings_user ON user_settings(user_id);

-- RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Public profiles visible" ON profiles FOR SELECT USING (privacy_level = 'public');

CREATE POLICY "Admins only" ON admins FOR ALL USING (
  EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
);

CREATE POLICY "Users can manage own settings" ON user_settings FOR ALL USING (auth.uid() = user_id);

-- =============================================
-- TRIGGER: Auto-create profile on signup
-- =============================================

-- Admin emails list (auto-grant admin on signup)
-- Add your admin emails here
CREATE OR REPLACE FUNCTION is_admin_email(p_email TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN p_email IN (
    'kamleshgchoudhary007@gmail.com'
    -- Add more admin emails here as needed
  );
END;
$$ LANGUAGE plpgsql;

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Create profile (auto-set is_admin for admin emails)
  INSERT INTO public.profiles (id, email, display_name, avatar_config, is_admin)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    jsonb_build_object('style', 'adventurer', 'seed', NEW.id::text),
    is_admin_email(NEW.email)
  );
  
  -- Also add to admins table if admin email
  IF is_admin_email(NEW.email) THEN
    INSERT INTO public.admins (user_id) VALUES (NEW.id);
  END IF;
  
  -- Create user settings
  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id);
  
  -- Create user rewards
  INSERT INTO public.user_rewards (user_id)
  VALUES (NEW.id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger on auth.users insert
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
