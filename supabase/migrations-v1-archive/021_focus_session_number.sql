-- =============================================
-- 021: Focus Session Number
-- Adds human-readable session numbers per user per day
-- =============================================

-- Add session_number column for human-readable session identification
-- Format: Sequential number per user per day (e.g., 1, 2, 3...)

-- Add session_number column
ALTER TABLE focus_sessions 
ADD COLUMN IF NOT EXISTS session_number INTEGER;

-- Create a function to auto-generate session numbers
CREATE OR REPLACE FUNCTION generate_focus_session_number()
RETURNS TRIGGER AS $$
DECLARE
  today_start TIMESTAMP;
  next_number INTEGER;
BEGIN
  -- Get start of today in UTC
  today_start := DATE_TRUNC('day', NOW());
  
  -- Get the next session number for this user today
  SELECT COALESCE(MAX(session_number), 0) + 1 INTO next_number
  FROM focus_sessions
  WHERE user_id = NEW.user_id
    AND started_at >= today_start;
  
  NEW.session_number := next_number;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-set session_number on insert
DROP TRIGGER IF EXISTS set_focus_session_number ON focus_sessions;
CREATE TRIGGER set_focus_session_number
  BEFORE INSERT ON focus_sessions
  FOR EACH ROW
  EXECUTE FUNCTION generate_focus_session_number();

-- Backfill existing sessions with session numbers
WITH numbered_sessions AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id, DATE_TRUNC('day', started_at)
      ORDER BY started_at
    ) as num
  FROM focus_sessions
  WHERE session_number IS NULL
)
UPDATE focus_sessions fs
SET session_number = ns.num
FROM numbered_sessions ns
WHERE fs.id = ns.id;

-- Add index for querying by session number
CREATE INDEX IF NOT EXISTS idx_focus_sessions_number 
ON focus_sessions (user_id, session_number);

-- Add comment
COMMENT ON COLUMN focus_sessions.session_number IS 'Sequential session number per user per day (1, 2, 3...)';
