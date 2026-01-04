-- =============================================
-- 020: Focus Timer Security Enhancements
-- Adds abandoned flag and indexes for security fixes
-- =============================================

-- Add abandoned column to track cancelled/abandoned sessions
ALTER TABLE focus_sessions 
ADD COLUMN IF NOT EXISTS abandoned BOOLEAN DEFAULT FALSE;

-- Add index for querying active (non-completed) sessions
CREATE INDEX IF NOT EXISTS idx_focus_sessions_active 
ON focus_sessions (user_id, completed_at) 
WHERE completed_at IS NULL;

-- Add index for querying non-abandoned completed sessions
CREATE INDEX IF NOT EXISTS idx_focus_sessions_completed_valid 
ON focus_sessions (user_id, started_at DESC) 
WHERE completed_at IS NOT NULL AND abandoned = FALSE;

-- Add index for daily session count (for rate limiting)
CREATE INDEX IF NOT EXISTS idx_focus_sessions_daily 
ON focus_sessions (user_id, started_at);

-- Comment explaining the security model
COMMENT ON COLUMN focus_sessions.abandoned IS 
'True if session was cancelled/abandoned before completion. Abandoned sessions do not count towards stats or rewards.';
