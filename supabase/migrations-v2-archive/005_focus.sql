-- =============================================
-- 005: Focus Domain
-- focus_session
-- =============================================

-- Focus Session
CREATE TABLE focus_session (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  
  -- Session details
  type VARCHAR(20) NOT NULL CHECK (type IN ('focus', 'short_break', 'long_break')),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0 AND duration_minutes <= 120),
  
  -- Timing
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  
  -- Status
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'abandoned')),
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Ensure only one active session per user
CREATE UNIQUE INDEX idx_focus_session_one_active 
ON focus_session(user_id) 
WHERE status = 'active';

-- Other indexes
CREATE INDEX idx_focus_session_user_id ON focus_session(user_id);
CREATE INDEX idx_focus_session_started_at ON focus_session(started_at DESC);
CREATE INDEX idx_focus_session_user_date ON focus_session(user_id, started_at DESC);

-- RLS
ALTER TABLE focus_session ENABLE ROW LEVEL SECURITY;

CREATE POLICY "focus_session_own" ON focus_session FOR ALL USING (user_id = auth.uid());
