-- =============================================
-- API Logs Table for Request Monitoring
-- =============================================

-- Create api_logs table
CREATE TABLE IF NOT EXISTS api_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    method VARCHAR(10) NOT NULL,
    path TEXT NOT NULL,
    status_code INTEGER NOT NULL DEFAULT 200,
    response_time INTEGER NOT NULL DEFAULT 0, -- in milliseconds
    user_id UUID,
    ip_address VARCHAR(45), -- supports IPv6
    user_agent TEXT,
    error_message TEXT,
    request_body JSONB,
    response_body JSONB,
    headers JSONB,
    query_params JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_api_logs_created_at ON api_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_logs_path ON api_logs(path);
CREATE INDEX IF NOT EXISTS idx_api_logs_status_code ON api_logs(status_code);
CREATE INDEX IF NOT EXISTS idx_api_logs_method ON api_logs(method);
CREATE INDEX IF NOT EXISTS idx_api_logs_user_id ON api_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_api_logs_response_time ON api_logs(response_time);

-- Composite index for filtering
CREATE INDEX IF NOT EXISTS idx_api_logs_path_status ON api_logs(path, status_code);
CREATE INDEX IF NOT EXISTS idx_api_logs_created_status ON api_logs(created_at DESC, status_code);

-- Disable RLS for simplicity (service role handles all operations)
ALTER TABLE api_logs DISABLE ROW LEVEL SECURITY;

-- Create function to clean old logs (keep last 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_api_logs()
RETURNS void AS $$
BEGIN
    DELETE FROM api_logs WHERE created_at < NOW() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Clean up invalid logs (0ms response time or localhost IPv6)
DELETE FROM api_logs WHERE response_time = 0 OR ip_address = '::1';

-- Create a summary view for analytics
CREATE OR REPLACE VIEW api_logs_summary AS
SELECT 
    date_trunc('hour', created_at) as hour,
    path,
    method,
    COUNT(*) as request_count,
    COUNT(*) FILTER (WHERE status_code >= 400) as error_count,
    AVG(response_time)::INTEGER as avg_response_time,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY response_time)::INTEGER as p95_response_time,
    MIN(response_time) as min_response_time,
    MAX(response_time) as max_response_time
FROM api_logs
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY date_trunc('hour', created_at), path, method
ORDER BY hour DESC;

COMMENT ON TABLE api_logs IS 'Stores API request logs for monitoring and debugging';
