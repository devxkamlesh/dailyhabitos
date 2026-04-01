-- =====================================================
-- API PLAYGROUND SYSTEM
-- =====================================================
-- Description: Tables for API Playground feature
-- Version: 1.0
-- Last Updated: 2026-01-23
-- =====================================================

-- =====================================================
-- TABLES
-- =====================================================

-- API Playground Collections
CREATE TABLE IF NOT EXISTS api_playground_collections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT api_playground_collections_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 100)
);

-- API Playground Requests
CREATE TABLE IF NOT EXISTS api_playground_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  collection_id UUID NOT NULL REFERENCES api_playground_collections(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  method TEXT NOT NULL,
  url TEXT NOT NULL,
  headers JSONB DEFAULT '{}',
  params JSONB DEFAULT '{}',
  body TEXT,
  auth JSONB DEFAULT '{"type": "none"}',
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT api_playground_requests_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 200),
  CONSTRAINT api_playground_requests_method_check CHECK (method IN ('GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD')),
  CONSTRAINT api_playground_requests_url_check CHECK (char_length(url) >= 1)
);

-- API Playground Environments
CREATE TABLE IF NOT EXISTS api_playground_environments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  variables JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT api_playground_environments_name_check CHECK (char_length(name) >= 1 AND char_length(name) <= 100)
);

-- API Playground History
CREATE TABLE IF NOT EXISTS api_playground_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  method TEXT NOT NULL,
  url TEXT NOT NULL,
  status_code INTEGER,
  response_time INTEGER, -- in milliseconds
  executed_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT api_playground_history_method_check CHECK (method IN ('GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'))
);

-- =====================================================
-- INDEXES
-- =====================================================

-- Collections indexes
CREATE INDEX IF NOT EXISTS idx_api_playground_collections_user_id 
  ON api_playground_collections(user_id);
CREATE INDEX IF NOT EXISTS idx_api_playground_collections_created_at 
  ON api_playground_collections(created_at DESC);

-- Requests indexes
CREATE INDEX IF NOT EXISTS idx_api_playground_requests_collection_id 
  ON api_playground_requests(collection_id);
CREATE INDEX IF NOT EXISTS idx_api_playground_requests_order_index 
  ON api_playground_requests(collection_id, order_index);

-- Environments indexes
CREATE INDEX IF NOT EXISTS idx_api_playground_environments_user_id 
  ON api_playground_environments(user_id);
CREATE INDEX IF NOT EXISTS idx_api_playground_environments_is_active 
  ON api_playground_environments(user_id, is_active) WHERE is_active = true;

-- History indexes
CREATE INDEX IF NOT EXISTS idx_api_playground_history_user_id 
  ON api_playground_history(user_id);
CREATE INDEX IF NOT EXISTS idx_api_playground_history_executed_at 
  ON api_playground_history(user_id, executed_at DESC);

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS
ALTER TABLE api_playground_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_playground_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_playground_environments ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_playground_history ENABLE ROW LEVEL SECURITY;

-- Collections policies
CREATE POLICY "Users can view their own collections"
  ON api_playground_collections FOR SELECT
  USING (user_id = auth.uid() OR is_public = true);

CREATE POLICY "Users can create their own collections"
  ON api_playground_collections FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own collections"
  ON api_playground_collections FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own collections"
  ON api_playground_collections FOR DELETE
  USING (user_id = auth.uid());

-- Requests policies
CREATE POLICY "Users can view requests in their collections"
  ON api_playground_requests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM api_playground_collections
      WHERE id = api_playground_requests.collection_id
      AND (user_id = auth.uid() OR is_public = true)
    )
  );

CREATE POLICY "Users can create requests in their collections"
  ON api_playground_requests FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM api_playground_collections
      WHERE id = api_playground_requests.collection_id
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update requests in their collections"
  ON api_playground_requests FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM api_playground_collections
      WHERE id = api_playground_requests.collection_id
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete requests in their collections"
  ON api_playground_requests FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM api_playground_collections
      WHERE id = api_playground_requests.collection_id
      AND user_id = auth.uid()
    )
  );

-- Environments policies
CREATE POLICY "Users can view their own environments"
  ON api_playground_environments FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own environments"
  ON api_playground_environments FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own environments"
  ON api_playground_environments FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own environments"
  ON api_playground_environments FOR DELETE
  USING (user_id = auth.uid());

-- History policies
CREATE POLICY "Users can view their own history"
  ON api_playground_history FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own history"
  ON api_playground_history FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own history"
  ON api_playground_history FOR DELETE
  USING (user_id = auth.uid());

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_api_playground_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_api_playground_collections_updated_at
  BEFORE UPDATE ON api_playground_collections
  FOR EACH ROW
  EXECUTE FUNCTION update_api_playground_updated_at();

CREATE TRIGGER update_api_playground_requests_updated_at
  BEFORE UPDATE ON api_playground_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_api_playground_updated_at();

CREATE TRIGGER update_api_playground_environments_updated_at
  BEFORE UPDATE ON api_playground_environments
  FOR EACH ROW
  EXECUTE FUNCTION update_api_playground_updated_at();

-- Function to cleanup old history (keep last 100 per user)
CREATE OR REPLACE FUNCTION cleanup_api_playground_history()
RETURNS void AS $$
BEGIN
  DELETE FROM api_playground_history
  WHERE id IN (
    SELECT id FROM (
      SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY executed_at DESC) as rn
      FROM api_playground_history
    ) t
    WHERE rn > 100
  );
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE api_playground_collections IS 'Stores API request collections for the API Playground';
COMMENT ON TABLE api_playground_requests IS 'Stores individual API requests within collections';
COMMENT ON TABLE api_playground_environments IS 'Stores environment configurations with variables';
COMMENT ON TABLE api_playground_history IS 'Stores request execution history (last 100 per user)';

COMMENT ON COLUMN api_playground_collections.is_public IS 'Whether the collection can be viewed by other users';
COMMENT ON COLUMN api_playground_requests.order_index IS 'Display order within the collection';
COMMENT ON COLUMN api_playground_requests.auth IS 'Authentication configuration (type, token, etc.)';
COMMENT ON COLUMN api_playground_environments.is_active IS 'Whether this environment is currently active';
COMMENT ON COLUMN api_playground_history.response_time IS 'Request response time in milliseconds';

-- =====================================================
-- SEED DATA (Optional - Default Environments)
-- =====================================================

-- Note: Seed data will be created per-user when they first access the API Playground
-- This is handled in the application code, not in the migration

-- =====================================================
-- END OF MIGRATION
-- =====================================================
