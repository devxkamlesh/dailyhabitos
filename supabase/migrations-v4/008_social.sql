-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 008_social.sql
-- Domain: Social (friendship) + leaderboard via MATERIALIZED VIEW
-- V4 CHANGES: leaderboard is a materialized view (mv_leaderboard) refreshed by
--             cron, instead of live aggregation / snapshot writes.
--             (The mv is created in 020_views.sql once reward tables exist.)
-- =============================================

CREATE TABLE friendship (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','blocked')),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT unique_friendship UNIQUE (user_id, friend_id),
  CONSTRAINT no_self_friend CHECK (user_id != friend_id)
);

CREATE INDEX idx_friendship_user_status ON friendship(user_id, status);
CREATE INDEX idx_friendship_friend_status ON friendship(friend_id, status);
CREATE INDEX idx_friendship_pending ON friendship(friend_id, status) WHERE status = 'pending';

ALTER TABLE friendship ENABLE ROW LEVEL SECURITY;
CREATE POLICY "friendship_select" ON friendship FOR SELECT USING (user_id = auth.uid() OR friend_id = auth.uid());
CREATE POLICY "friendship_insert" ON friendship FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "friendship_update" ON friendship FOR UPDATE USING (friend_id = auth.uid() OR user_id = auth.uid());
CREATE POLICY "friendship_delete" ON friendship FOR DELETE USING (user_id = auth.uid() OR friend_id = auth.uid());

CREATE TRIGGER trigger_friendship_updated_at BEFORE UPDATE ON friendship
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE friendship IS 'User friendship relationships (leaderboard = mv_leaderboard in 020)';
