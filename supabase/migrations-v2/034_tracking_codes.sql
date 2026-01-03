-- ============================================
-- TRACKING CODES TABLE
-- For Google Analytics, GSC, Google Ads, etc.
-- ============================================

CREATE TABLE IF NOT EXISTS tracking_code (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code_type TEXT NOT NULL CHECK (code_type IN ('google_analytics', 'google_tag_manager', 'google_ads', 'google_search_console', 'facebook_pixel', 'custom')),
  tracking_id TEXT, -- e.g., G-XXXXXXXX, GTM-XXXXXX, AW-XXXXXXXX
  script_code TEXT, -- Full script code if needed
  placement TEXT NOT NULL DEFAULT 'head' CHECK (placement IN ('head', 'body_start', 'body_end')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES "user"(id) ON DELETE SET NULL
);

-- Index for quick lookups
CREATE INDEX idx_tracking_code_active ON tracking_code(is_active) WHERE is_active = true;
CREATE INDEX idx_tracking_code_type ON tracking_code(code_type);

-- RLS
ALTER TABLE tracking_code ENABLE ROW LEVEL SECURITY;

-- Only admins can manage tracking codes
CREATE POLICY "Admins can manage tracking codes" ON tracking_code
  FOR ALL USING (
    EXISTS (SELECT 1 FROM admin WHERE user_id = auth.uid() AND is_active = true)
  );

-- Public can read active tracking codes (for rendering in pages)
CREATE POLICY "Public can read active tracking codes" ON tracking_code
  FOR SELECT USING (is_active = true);

-- Updated at trigger
CREATE TRIGGER update_tracking_code_updated_at
  BEFORE UPDATE ON tracking_code
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default Google AdSense (already in use)
INSERT INTO tracking_code (name, code_type, tracking_id, placement, is_active) VALUES
  ('Google AdSense', 'google_ads', 'ca-pub-9040114877467261', 'head', true)
ON CONFLICT DO NOTHING;
