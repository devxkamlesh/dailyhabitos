-- =============================================
-- 029: Distributed Rate Limiting
-- Database-backed rate limiting for serverless environments
-- =============================================

-- Create rate_limits table for distributed rate limiting
CREATE TABLE IF NOT EXISTS rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL,
  count INTEGER DEFAULT 1,
  window_start BIGINT NOT NULL,
  window_ms BIGINT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(key)
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_rate_limits_key ON rate_limits(key);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits(window_start);

-- Atomic rate limit check function
-- Returns: allowed (boolean), remaining (integer), reset_time (bigint)
CREATE OR REPLACE FUNCTION check_rate_limit(
  p_key TEXT,
  p_window_ms BIGINT,
  p_max_requests INTEGER,
  p_now BIGINT
)
RETURNS TABLE (
  allowed BOOLEAN,
  remaining INTEGER,
  reset_time BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_window_start BIGINT;
  v_count INTEGER;
  v_reset_time BIGINT;
BEGIN
  -- Calculate window start
  v_window_start := p_now - p_window_ms;
  
  -- Try to get existing entry with row lock
  SELECT rl.count, rl.window_start + rl.window_ms INTO v_count, v_reset_time
  FROM rate_limits rl
  WHERE rl.key = p_key
  FOR UPDATE;
  
  IF NOT FOUND THEN
    -- No existing entry, create new one
    INSERT INTO rate_limits (key, count, window_start, window_ms, updated_at)
    VALUES (p_key, 1, p_now, p_window_ms, NOW())
    ON CONFLICT (key) DO UPDATE SET
      count = CASE 
        WHEN rate_limits.window_start < v_window_start THEN 1  -- Window expired, reset
        ELSE rate_limits.count + 1
      END,
      window_start = CASE 
        WHEN rate_limits.window_start < v_window_start THEN p_now
        ELSE rate_limits.window_start
      END,
      window_ms = p_window_ms,
      updated_at = NOW()
    RETURNING rate_limits.count, rate_limits.window_start + rate_limits.window_ms INTO v_count, v_reset_time;
  ELSE
    -- Check if window expired
    IF v_reset_time < p_now THEN
      -- Window expired, reset counter
      UPDATE rate_limits SET
        count = 1,
        window_start = p_now,
        window_ms = p_window_ms,
        updated_at = NOW()
      WHERE key = p_key;
      
      v_count := 1;
      v_reset_time := p_now + p_window_ms;
    ELSE
      -- Window still active, increment counter
      UPDATE rate_limits SET
        count = count + 1,
        updated_at = NOW()
      WHERE key = p_key
      RETURNING rate_limits.count INTO v_count;
    END IF;
  END IF;
  
  -- Return result
  RETURN QUERY SELECT 
    v_count <= p_max_requests AS allowed,
    GREATEST(0, p_max_requests - v_count) AS remaining,
    v_reset_time AS reset_time;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION check_rate_limit TO authenticated;
GRANT EXECUTE ON FUNCTION check_rate_limit TO anon;
GRANT EXECUTE ON FUNCTION check_rate_limit TO service_role;

-- Cleanup function for expired rate limit entries
CREATE OR REPLACE FUNCTION cleanup_rate_limits()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  -- Delete entries where window has expired (older than 24 hours)
  DELETE FROM rate_limits
  WHERE window_start + window_ms < (EXTRACT(EPOCH FROM NOW()) * 1000 - 86400000);
  
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

-- Grant execute permission for cleanup
GRANT EXECUTE ON FUNCTION cleanup_rate_limits TO service_role;

-- RLS for rate_limits table (service role only)
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;

-- Only service role can access rate_limits directly
CREATE POLICY "Service role only" ON rate_limits
  FOR ALL
  USING (auth.role() = 'service_role');

-- Comment for documentation
COMMENT ON TABLE rate_limits IS 'Distributed rate limiting storage for serverless environments';
COMMENT ON FUNCTION check_rate_limit IS 'Atomic rate limit check - returns allowed status, remaining requests, and reset time';
