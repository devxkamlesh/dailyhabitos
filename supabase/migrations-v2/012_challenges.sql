-- =============================================
-- 012: Challenges Domain
-- challenge, user_challenge
-- =============================================

-- Challenge (admin-defined time-bound goals)
CREATE TABLE challenge (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  
  -- Type
  type VARCHAR(50) NOT NULL CHECK (type IN ('habit_streak', 'focus_time', 'completion_count', 'xp_earned', 'custom')),
  
  -- Goal
  target_value INTEGER NOT NULL,
  target_unit VARCHAR(50),
  
  -- Duration
  duration_days INTEGER NOT NULL,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  
  -- Rewards
  xp_reward INTEGER DEFAULT 0,
  coin_reward INTEGER DEFAULT 0,
  badge_key VARCHAR(100),
  
  -- Display
  icon VARCHAR(50),
  color VARCHAR(20),
  difficulty VARCHAR(20) DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard', 'extreme')),
  
  -- Availability
  is_active BOOLEAN DEFAULT true,
  is_recurring BOOLEAN DEFAULT false,
  max_participants INTEGER,
  
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- User Challenge (participation)
CREATE TABLE user_challenge (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  challenge_key VARCHAR(100) NOT NULL REFERENCES challenge(key),
  
  -- Progress
  current_value INTEGER DEFAULT 0,
  target_value INTEGER NOT NULL,
  
  -- Status
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'failed', 'abandoned')),
  
  -- Dates
  joined_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  completed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  
  -- Rewards claimed
  rewards_claimed BOOLEAN DEFAULT false,
  
  CONSTRAINT unique_user_challenge UNIQUE (user_id, challenge_key)
);

-- Indexes
CREATE INDEX idx_challenge_active ON challenge(is_active, starts_at, ends_at);
CREATE INDEX idx_user_challenge_user ON user_challenge(user_id, status);
CREATE INDEX idx_user_challenge_active ON user_challenge(user_id) WHERE status = 'active';
CREATE INDEX idx_user_challenge_expires ON user_challenge(expires_at) WHERE status = 'active';

-- RLS
ALTER TABLE challenge ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_challenge ENABLE ROW LEVEL SECURITY;

CREATE POLICY "challenge_read" ON challenge FOR SELECT USING (is_active = true);
CREATE POLICY "user_challenge_own" ON user_challenge FOR ALL USING (user_id = auth.uid());
