-- =============================================
-- 002: Identity Domain
-- user, user_profile, user_setting
-- =============================================

-- User (links to Supabase Auth)
CREATE TABLE "user" (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL UNIQUE,
  is_banned BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- User Profile (display information)
CREATE TABLE user_profile (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES "user"(id) ON DELETE CASCADE,
  username VARCHAR(50) UNIQUE,
  display_name VARCHAR(100) NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  avatar_config JSONB DEFAULT '{"style": "adventurer"}',
  timezone VARCHAR(50) DEFAULT 'UTC',
  social_links JSONB DEFAULT '{}',
  privacy_level VARCHAR(20) DEFAULT 'public' CHECK (privacy_level IN ('public', 'friends', 'private')),
  show_on_leaderboard BOOLEAN DEFAULT true,
  is_public BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- User Settings (preferences)
CREATE TABLE user_setting (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES "user"(id) ON DELETE CASCADE,
  theme VARCHAR(20) DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  language VARCHAR(10) DEFAULT 'en',
  notifications_enabled BOOLEAN DEFAULT true,
  email_notifications BOOLEAN DEFAULT true,
  sound_enabled BOOLEAN DEFAULT true,
  haptic_enabled BOOLEAN DEFAULT true,
  focus_settings JSONB DEFAULT '{"focus_duration": 25, "short_break": 5, "long_break": 15}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE INDEX idx_user_email ON "user"(email);
CREATE INDEX idx_user_profile_user_id ON user_profile(user_id);
CREATE INDEX idx_user_profile_username ON user_profile(username);
CREATE INDEX idx_user_setting_user_id ON user_setting(user_id);

-- RLS
ALTER TABLE "user" ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_setting ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_read_own" ON "user" FOR SELECT USING (id = auth.uid());
CREATE POLICY "users_update_own" ON "user" FOR UPDATE USING (id = auth.uid());

CREATE POLICY "profile_read_public" ON user_profile FOR SELECT USING (is_public = true OR user_id = auth.uid());
CREATE POLICY "profile_write_own" ON user_profile FOR ALL USING (user_id = auth.uid());

CREATE POLICY "settings_own" ON user_setting FOR ALL USING (user_id = auth.uid());
