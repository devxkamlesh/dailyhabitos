-- =============================================
-- 003: Rewards Domain
-- reward_balance, reward_transaction, achievement_definition, user_achievement
-- =============================================

-- Reward Balance (single source of truth)
CREATE TABLE reward_balance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES "user"(id) ON DELETE CASCADE,
  xp INTEGER DEFAULT 0 NOT NULL CHECK (xp >= 0),
  total_xp INTEGER DEFAULT 0 NOT NULL CHECK (total_xp >= 0),
  coins INTEGER DEFAULT 0 NOT NULL CHECK (coins >= 0),
  gems INTEGER DEFAULT 0 NOT NULL CHECK (gems >= 0),
  level INTEGER DEFAULT 1 NOT NULL CHECK (level >= 1),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Reward Transaction (immutable ledger)
CREATE TABLE reward_transaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  currency VARCHAR(20) NOT NULL CHECK (currency IN ('xp', 'coins', 'gems')),
  amount INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  source_type VARCHAR(50) NOT NULL,
  source_id UUID,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Achievement Definition (admin-controlled)
CREATE TABLE achievement_definition (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  category VARCHAR(50) NOT NULL,
  criteria JSONB NOT NULL,
  xp_reward INTEGER DEFAULT 0,
  coin_reward INTEGER DEFAULT 0,
  is_hidden BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- User Achievement (immutable)
CREATE TABLE user_achievement (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  achievement_key VARCHAR(100) NOT NULL REFERENCES achievement_definition(key),
  earned_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, achievement_key)
);

-- Indexes
CREATE INDEX idx_reward_balance_user_id ON reward_balance(user_id);
CREATE INDEX idx_reward_transaction_user_id ON reward_transaction(user_id);
CREATE INDEX idx_reward_transaction_created_at ON reward_transaction(created_at DESC);
CREATE INDEX idx_reward_transaction_source ON reward_transaction(source_type, source_id);
CREATE INDEX idx_achievement_definition_category ON achievement_definition(category);
CREATE INDEX idx_user_achievement_user_id ON user_achievement(user_id);

-- Indexes for leaderboard performance
CREATE INDEX idx_reward_balance_total_xp ON reward_balance(total_xp DESC);
CREATE INDEX idx_reward_balance_level ON reward_balance(level DESC);

-- RLS
ALTER TABLE reward_balance ENABLE ROW LEVEL SECURITY;
ALTER TABLE reward_transaction ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievement_definition ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievement ENABLE ROW LEVEL SECURITY;

-- reward_balance: Users can read own + leaderboard users can be read by anyone
CREATE POLICY "balance_read_own" ON reward_balance FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "balance_read_leaderboard" ON reward_balance FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM user_profile 
    WHERE user_profile.user_id = reward_balance.user_id 
    AND user_profile.show_on_leaderboard = true
  )
);

CREATE POLICY "transaction_read_own" ON reward_transaction FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "achievement_def_read" ON achievement_definition FOR SELECT USING (is_active = true);
CREATE POLICY "user_achievement_read_own" ON user_achievement FOR SELECT USING (user_id = auth.uid());
