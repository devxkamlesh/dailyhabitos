-- =============================================
-- 019: User Ban System
-- Add temp ban and permanent ban support
-- =============================================

-- Add ban-related columns to user table
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS ban_type VARCHAR(20) DEFAULT NULL CHECK (ban_type IN ('temp', 'permanent'));
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS ban_reason TEXT;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS banned_at TIMESTAMPTZ;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS banned_until TIMESTAMPTZ;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS banned_by UUID REFERENCES "user"(id);

-- Create index for ban queries
CREATE INDEX IF NOT EXISTS idx_user_ban_status ON "user"(is_banned, ban_type, banned_until);

-- Function to check if temp ban has expired
CREATE OR REPLACE FUNCTION check_temp_ban_expired()
RETURNS TRIGGER AS $$
BEGIN
  -- If user has temp ban and it has expired, unban them
  IF NEW.is_banned = true 
     AND NEW.ban_type = 'temp' 
     AND NEW.banned_until IS NOT NULL 
     AND NEW.banned_until < NOW() THEN
    NEW.is_banned := false;
    NEW.ban_type := NULL;
    NEW.ban_reason := NULL;
    NEW.banned_at := NULL;
    NEW.banned_until := NULL;
    NEW.banned_by := NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-unban expired temp bans on user access
DROP TRIGGER IF EXISTS check_temp_ban_on_access ON "user";
CREATE TRIGGER check_temp_ban_on_access
  BEFORE UPDATE ON "user"
  FOR EACH ROW
  EXECUTE FUNCTION check_temp_ban_expired();

-- Ban history table for audit trail
CREATE TABLE IF NOT EXISTS user_ban_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  action VARCHAR(20) NOT NULL CHECK (action IN ('ban', 'unban')),
  ban_type VARCHAR(20) CHECK (ban_type IN ('temp', 'permanent')),
  reason TEXT,
  duration_hours INTEGER,
  banned_until TIMESTAMPTZ,
  performed_by UUID REFERENCES "user"(id),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ban_history_user ON user_ban_history(user_id);
CREATE INDEX IF NOT EXISTS idx_ban_history_created ON user_ban_history(created_at DESC);

-- RLS for ban history (admin only via service role)
ALTER TABLE user_ban_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "ban_history_service_only" ON user_ban_history;
CREATE POLICY "ban_history_service_only" ON user_ban_history FOR ALL USING (false);
