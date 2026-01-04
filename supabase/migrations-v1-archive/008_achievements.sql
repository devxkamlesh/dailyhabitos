-- =============================================
-- 008: Achievements & Badges System
-- achievements, badges, user_achievements, user_badges
-- =============================================

-- Achievements Table
CREATE TABLE achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50) NOT NULL,
  category VARCHAR(30) NOT NULL CHECK (category IN ('consistency', 'milestones', 'focus', 'wellness', 'explorer', 'special')),
  tier VARCHAR(20) DEFAULT 'bronze' CHECK (tier IN ('bronze', 'silver', 'gold', 'platinum')),
  requirement_type VARCHAR(50) NOT NULL,
  requirement_value INTEGER NOT NULL,
  requirement_category VARCHAR(30),
  xp_reward INTEGER DEFAULT 50,
  coin_reward INTEGER DEFAULT 10,
  ap_reward INTEGER DEFAULT 10,
  is_hidden BOOLEAN DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Achievements Table
CREATE TABLE user_achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  current_progress INTEGER DEFAULT 0,
  is_completed BOOLEAN DEFAULT false,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE(user_id, achievement_id)
);

-- Badges Table
CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50) NOT NULL,
  rarity VARCHAR(20) NOT NULL DEFAULT 'common' CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
  category VARCHAR(30) NOT NULL CHECK (category IN ('streak', 'level', 'category_mastery', 'special', 'event', 'social')),
  requirement_type VARCHAR(50) NOT NULL,
  requirement_value INTEGER NOT NULL,
  requirement_category VARCHAR(30),
  xp_reward INTEGER DEFAULT 25,
  coin_reward INTEGER DEFAULT 5,
  ap_reward INTEGER DEFAULT 10,
  is_time_limited BOOLEAN DEFAULT false,
  available_from DATE,
  available_until DATE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Badges Table
CREATE TABLE user_badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  badge_id UUID NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  is_featured BOOLEAN DEFAULT false,
  display_order INTEGER DEFAULT 0,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, badge_id)
);

-- Streak Milestones Table
CREATE TABLE streak_milestones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  milestone_days INTEGER NOT NULL,
  milestone_type VARCHAR(20) NOT NULL CHECK (milestone_type IN ('global', 'perfect_day', 'habit')),
  habit_id UUID REFERENCES habits(id) ON DELETE CASCADE,
  xp_claimed INTEGER DEFAULT 0,
  coins_claimed INTEGER DEFAULT 0,
  achieved_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, milestone_days, milestone_type, habit_id)
);

-- Level Rewards Table
CREATE TABLE level_rewards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  level INTEGER NOT NULL UNIQUE,
  coin_reward INTEGER DEFAULT 10,
  streak_freeze_reward INTEGER DEFAULT 0,
  badge_id UUID REFERENCES badges(id),
  unlock_type VARCHAR(30),
  unlock_value VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Level Claims Table
CREATE TABLE user_level_claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  level INTEGER NOT NULL,
  coins_claimed INTEGER DEFAULT 0,
  streak_freezes_claimed INTEGER DEFAULT 0,
  claimed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, level)
);

-- Indexes
CREATE INDEX idx_achievements_category ON achievements(category);
CREATE INDEX idx_achievements_tier ON achievements(tier);
CREATE INDEX idx_user_achievements_user ON user_achievements(user_id);
CREATE INDEX idx_user_achievements_completed ON user_achievements(user_id) WHERE is_completed = true;
CREATE INDEX idx_badges_rarity ON badges(rarity);
CREATE INDEX idx_badges_category ON badges(category);
CREATE INDEX idx_user_badges_user ON user_badges(user_id);
CREATE INDEX idx_user_badges_featured ON user_badges(user_id) WHERE is_featured = true;
CREATE INDEX idx_streak_milestones_user ON streak_milestones(user_id);
CREATE INDEX idx_level_rewards_level ON level_rewards(level);

-- RLS
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE streak_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE level_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_level_claims ENABLE ROW LEVEL SECURITY;

CREATE POLICY "achievements_public_read" ON achievements FOR SELECT USING (true);
CREATE POLICY "user_achievements_own" ON user_achievements FOR ALL USING (user_id = auth.uid());
CREATE POLICY "badges_public_read" ON badges FOR SELECT USING (true);
CREATE POLICY "user_badges_own" ON user_badges FOR ALL USING (user_id = auth.uid());
CREATE POLICY "streak_milestones_own" ON streak_milestones FOR ALL USING (user_id = auth.uid());
CREATE POLICY "level_rewards_public_read" ON level_rewards FOR SELECT USING (true);
CREATE POLICY "user_level_claims_own" ON user_level_claims FOR ALL USING (user_id = auth.uid());
