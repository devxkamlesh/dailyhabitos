-- =============================================
-- Daily Habit OS - Database Schema V3
-- Migration: 008_social.sql
-- Domain: Social (friendship, leaderboard_snapshot)
-- Version: 3.0.0
-- Date: January 10, 2026
-- =============================================

-- =============================================
-- TABLE: friendship
-- Directional friendship relationships
-- =============================================
CREATE TABLE friendship (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'blocked')),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  CONSTRAINT unique_friendship UNIQUE (user_id, friend_id),
  CONSTRAINT no_self_friend CHECK (user_id != friend_id)
);

-- =============================================
-- TABLE: leaderboard_snapshot
-- Periodic leaderboard aggregation
-- =============================================
CREATE TABLE leaderboard_snapshot (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  period_type VARCHAR(20) NOT NULL CHECK (period_type IN ('daily', 'weekly', 'monthly', 'all_time')),
  period_start DATE NOT NULL,
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  
  -- Rankings
  rank INTEGER NOT NULL,
  score INTEGER NOT NULL,
  
  -- Breakdown
  xp_earned INTEGER DEFAULT 0,
  habits_completed INTEGER DEFAULT 0,
  focus_minutes INTEGER DEFAULT 0,
  streak_days INTEGER DEFAULT 0,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  CONSTRAINT unique_leaderboard_entry UNIQUE (period_type, period_start, user_id)
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_friendship_user_id ON friendship(user_id);
CREATE INDEX idx_friendship_friend_id ON friendship(friend_id);
CREATE INDEX idx_friendship_status ON friendship(status) WHERE status = 'accepted';
CREATE INDEX idx_friendship_pending ON friendship(friend_id, status) WHERE status = 'pending';
CREATE INDEX idx_friendship_user_status ON friendship(user_id, status);
CREATE INDEX idx_friendship_friend_status ON friendship(friend_id, status);

CREATE INDEX idx_leaderboard_period ON leaderboard_snapshot(period_type, period_start, rank);
CREATE INDEX idx_leaderboard_user ON leaderboard_snapshot(user_id, period_type);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE friendship ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaderboard_snapshot ENABLE ROW LEVEL SECURITY;

-- Users can see friendships they're part of
CREATE POLICY "friendship_select" ON friendship FOR SELECT 
USING (user_id = auth.uid() OR friend_id = auth.uid());

-- Users can insert friendships where they are the user_id (sending requests)
CREATE POLICY "friendship_insert" ON friendship FOR INSERT 
WITH CHECK (user_id = auth.uid());

-- Users can update friendships where they are the friend_id (accepting/rejecting)
CREATE POLICY "friendship_update" ON friendship FOR UPDATE 
USING (friend_id = auth.uid() OR user_id = auth.uid());

-- Users can delete friendships they're part of
CREATE POLICY "friendship_delete" ON friendship FOR DELETE 
USING (user_id = auth.uid() OR friend_id = auth.uid());

-- Leaderboard is public read
CREATE POLICY "leaderboard_read" ON leaderboard_snapshot FOR SELECT USING (true);

-- =============================================
-- TRIGGERS
-- =============================================
CREATE TRIGGER trigger_friendship_updated_at
  BEFORE UPDATE ON friendship
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE friendship IS 'User friendship relationships';
COMMENT ON TABLE leaderboard_snapshot IS 'Periodic leaderboard rankings';
