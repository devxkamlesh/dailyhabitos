-- =============================================
-- Daily Habit OS - Database Schema V3
-- Migration: 003_rewards.sql
-- Domain: Rewards (reward_balance, reward_transaction, achievement_definition, user_achievement)
-- Version: 3.0.0
-- Date: January 10, 2026
-- =============================================

-- =============================================
-- TABLE: reward_balance
-- Single source of truth for user currencies
-- =============================================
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

-- =============================================
-- TABLE: reward_transaction
-- Immutable ledger of all currency changes
-- =============================================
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

-- =============================================
-- TABLE: achievement_definition
-- Admin-controlled achievement definitions
-- =============================================
CREATE TABLE achievement_definition (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  category VARCHAR(50) NOT NULL,
  rarity VARCHAR(20) DEFAULT 'common' CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
  requirement_type VARCHAR(50),
  requirement_value INTEGER,
  criteria JSONB NOT NULL,
  xp_reward INTEGER DEFAULT 0,
  coin_reward INTEGER DEFAULT 0,
  is_purchasable BOOLEAN DEFAULT false,
  coin_price INTEGER DEFAULT 0,
  is_hidden BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- TABLE: user_achievement
-- User earned achievements (immutable)
-- =============================================
CREATE TABLE user_achievement (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  achievement_key VARCHAR(100) NOT NULL REFERENCES achievement_definition(key),
  earned_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  is_featured BOOLEAN DEFAULT FALSE,
  display_order INTEGER DEFAULT 0,
  UNIQUE(user_id, achievement_key)
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_reward_balance_user_id ON reward_balance(user_id);
CREATE INDEX idx_reward_balance_total_xp ON reward_balance(total_xp DESC);
CREATE INDEX idx_reward_balance_level ON reward_balance(level DESC);

CREATE INDEX idx_reward_transaction_user_id ON reward_transaction(user_id);
CREATE INDEX idx_reward_transaction_created_at ON reward_transaction(created_at DESC);
CREATE INDEX idx_reward_transaction_source ON reward_transaction(source_type, source_id);

CREATE INDEX idx_achievement_definition_category ON achievement_definition(category);
CREATE INDEX idx_achievement_definition_active ON achievement_definition(is_active) WHERE is_active = true;

CREATE INDEX idx_user_achievement_user_id ON user_achievement(user_id);
CREATE INDEX idx_user_achievement_user ON user_achievement(user_id, earned_at DESC);
CREATE INDEX idx_user_achievement_featured ON user_achievement(user_id, is_featured) WHERE is_featured = TRUE;

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE reward_balance ENABLE ROW LEVEL SECURITY;
ALTER TABLE reward_transaction ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievement_definition ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievement ENABLE ROW LEVEL SECURITY;

-- Reward balance: own + leaderboard
CREATE POLICY "balance_read_own" ON reward_balance FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "balance_read_leaderboard" ON reward_balance FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM user_profile 
    WHERE user_profile.user_id = reward_balance.user_id 
    AND user_profile.show_on_leaderboard = true
  )
);

-- Transaction: read own only
CREATE POLICY "transaction_read_own" ON reward_transaction FOR SELECT USING (user_id = auth.uid());

-- Achievement definitions: read active
CREATE POLICY "achievement_def_read" ON achievement_definition FOR SELECT USING (is_active = true);

-- User achievements: read own
CREATE POLICY "user_achievement_read_own" ON user_achievement FOR SELECT USING (user_id = auth.uid());

-- =============================================
-- TRIGGERS
-- =============================================
CREATE TRIGGER trigger_reward_balance_updated_at
  BEFORE UPDATE ON reward_balance
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- FEATURED BADGES CONSTRAINT
-- Maximum 3 featured badges per user
-- =============================================
CREATE OR REPLACE FUNCTION check_featured_badge_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.is_featured = TRUE THEN
    IF (
      SELECT COUNT(*) FROM user_achievement 
      WHERE user_id = NEW.user_id 
        AND is_featured = TRUE 
        AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) >= 3 THEN
      RAISE EXCEPTION 'Maximum 3 featured badges allowed per user';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_featured_badge_limit
  BEFORE INSERT OR UPDATE ON user_achievement
  FOR EACH ROW EXECUTE FUNCTION check_featured_badge_limit();

COMMENT ON TABLE reward_balance IS 'User currency balances (XP, coins, gems)';
COMMENT ON TABLE reward_transaction IS 'Immutable ledger of all currency transactions';
COMMENT ON TABLE achievement_definition IS 'Achievement/badge definitions';
COMMENT ON TABLE user_achievement IS 'User earned achievements';
