-- =============================================
-- 014: System Tables
-- system_settings, contact_submissions, projects, tasks, rate_limits
-- =============================================

-- System settings
CREATE TABLE system_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contact submissions
CREATE TABLE contact_submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Projects
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  color VARCHAR(20),
  icon VARCHAR(50),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tasks
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  is_completed BOOLEAN DEFAULT false,
  priority INTEGER DEFAULT 0,
  due_date TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Rate Limits (for distributed rate limiting)
CREATE TABLE rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  count INTEGER NOT NULL DEFAULT 1,
  window_start BIGINT NOT NULL,
  window_ms BIGINT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_projects_user_id ON projects(user_id);
CREATE INDEX idx_projects_status ON projects(user_id, status);
CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_project_id ON tasks(project_id);
CREATE INDEX idx_tasks_due_date ON tasks(due_date) WHERE is_completed = false;
CREATE INDEX idx_rate_limits_window ON rate_limits(window_start, window_ms);

-- RLS
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "system_settings_admin_only" ON system_settings FOR ALL USING (
  EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
);
CREATE POLICY "contact_submissions_admin_only" ON contact_submissions FOR SELECT USING (
  EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
);
CREATE POLICY "Anyone can submit contact" ON contact_submissions FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can manage own projects" ON projects FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own tasks" ON tasks FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Service role can manage rate limits" ON rate_limits FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Users can access rate limits via RPC" ON rate_limits FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Anon can access rate limits via RPC" ON rate_limits FOR ALL TO anon USING (true) WITH CHECK (true);

-- =============================================
-- Rate Limiting Functions
-- =============================================

-- Function to atomically check and update rate limit
CREATE OR REPLACE FUNCTION check_rate_limit(
  p_key TEXT,
  p_window_ms BIGINT,
  p_max_requests INTEGER,
  p_now BIGINT
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_entry RECORD;
  v_window_start BIGINT;
  v_count INTEGER;
  v_allowed BOOLEAN;
  v_remaining INTEGER;
  v_reset_time BIGINT;
BEGIN
  v_window_start := p_now - p_window_ms;
  
  SELECT * INTO v_entry FROM rate_limits WHERE key = p_key FOR UPDATE;
  
  IF v_entry IS NULL THEN
    INSERT INTO rate_limits (key, count, window_start, window_ms, updated_at)
    VALUES (p_key, 1, p_now, p_window_ms, NOW())
    ON CONFLICT (key) DO UPDATE SET
      count = CASE 
        WHEN rate_limits.window_start < v_window_start THEN 1
        ELSE rate_limits.count + 1
      END,
      window_start = CASE 
        WHEN rate_limits.window_start < v_window_start THEN p_now
        ELSE rate_limits.window_start
      END,
      window_ms = p_window_ms,
      updated_at = NOW()
    RETURNING * INTO v_entry;
    
    v_count := v_entry.count;
    v_reset_time := v_entry.window_start + p_window_ms;
  ELSE
    IF v_entry.window_start < v_window_start THEN
      UPDATE rate_limits 
      SET count = 1, window_start = p_now, window_ms = p_window_ms, updated_at = NOW()
      WHERE key = p_key;
      
      v_count := 1;
      v_reset_time := p_now + p_window_ms;
    ELSE
      UPDATE rate_limits 
      SET count = count + 1, updated_at = NOW()
      WHERE key = p_key;
      
      v_count := v_entry.count + 1;
      v_reset_time := v_entry.window_start + p_window_ms;
    END IF;
  END IF;
  
  v_allowed := v_count <= p_max_requests;
  v_remaining := GREATEST(0, p_max_requests - v_count);
  
  RETURN json_build_object(
    'allowed', v_allowed,
    'remaining', v_remaining,
    'reset_time', v_reset_time,
    'count', v_count
  );
END;
$$;

-- Function to clean up expired rate limit entries
CREATE OR REPLACE FUNCTION cleanup_rate_limits()
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  DELETE FROM rate_limits 
  WHERE (window_start + window_ms) < (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT;
  
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION check_rate_limit TO authenticated;
GRANT EXECUTE ON FUNCTION check_rate_limit TO anon;
GRANT EXECUTE ON FUNCTION cleanup_rate_limits TO service_role;
