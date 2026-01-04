-- =============================================
-- 003: User Rewards & Gamification
-- XP, coins, levels, streaks
-- =============================================

CREATE TABLE user_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  -- XP & Level
  xp INTEGER DEFAULT 0 CHECK (xp >= 0),
  total_xp INTEGER DEFAULT 0 CHECK (total_xp >= 0),
  level INTEGER DEFAULT 1,
  title VARCHAR(50) DEFAULT 'Beginner',
  
  -- Currency
  coins INTEGER DEFAULT 0 CHECK (coins >= 0),
  gems INTEGER DEFAULT 0 CHECK (gems >= 0),
  
  -- Streaks
  global_streak INTEGER DEFAULT 0,
  perfect_day_streak INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  perfect_days INTEGER DEFAULT 0,
  last_activity_date DATE,
  
  -- Streak Protection
  streak_freeze_count INTEGER DEFAULT 0,
  
  -- Achievement Points
  achievement_points INTEGER DEFAULT 0,
  
  -- Customization
  current_theme VARCHAR(50) DEFAULT 'default',
  current_avatar VARCHAR(100),
  unlocked_themes TEXT[] DEFAULT '{}',
  unlocked_avatars TEXT[] DEFAULT '{}',
  
  -- Optimistic Locking
  version INTEGER DEFAULT 1,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id)
);

-- Indexes
CREATE INDEX idx_user_rewards_user_id ON user_rewards(user_id);
CREATE INDEX idx_user_rewards_level ON user_rewards(level);
CREATE INDEX idx_user_rewards_xp ON user_rewards(total_xp DESC);

-- RLS
ALTER TABLE user_rewards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own rewards" ON user_rewards FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own rewards" ON user_rewards FOR UPDATE USING (auth.uid() = user_id);

-- Auto-create user_rewards on profile creation
CREATE OR REPLACE FUNCTION create_user_rewards()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_rewards (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_created_rewards
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION create_user_rewards();

-- Add user rewards function
CREATE OR REPLACE FUNCTION add_user_rewards(
  p_user_id UUID,
  p_xp INTEGER DEFAULT 0,
  p_coins INTEGER DEFAULT 0
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE user_rewards SET
    xp = xp + p_xp,
    total_xp = total_xp + p_xp,
    coins = coins + p_coins,
    updated_at = NOW()
  WHERE user_id = p_user_id;
  
  IF NOT FOUND THEN
    INSERT INTO user_rewards (user_id, xp, total_xp, coins, level)
    VALUES (p_user_id, p_xp, p_xp, p_coins, 1);
  END IF;
END;
$$;
