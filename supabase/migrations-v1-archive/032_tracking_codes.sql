-- Tracking Codes Table for Admin Dashboard
-- Stores Google Analytics, GTM, Ads, Facebook Pixel, and custom tracking scripts

CREATE TABLE IF NOT EXISTS tracking_code (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code_type TEXT NOT NULL CHECK (code_type IN ('google_analytics', 'google_tag_manager', 'google_ads', 'google_search_console', 'facebook_pixel', 'custom')),
  tracking_id TEXT,
  script_code TEXT,
  placement TEXT NOT NULL DEFAULT 'head' CHECK (placement IN ('head', 'body_start', 'body_end')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for quick lookups
CREATE INDEX IF NOT EXISTS idx_tracking_code_active ON tracking_code(is_active);
CREATE INDEX IF NOT EXISTS idx_tracking_code_type ON tracking_code(code_type);

-- Insert some default examples (inactive by default)
INSERT INTO tracking_code (name, code_type, tracking_id, placement, is_active) VALUES
  ('Google Analytics', 'google_analytics', NULL, 'head', false),
  ('Google Tag Manager', 'google_tag_manager', NULL, 'head', false),
  ('Google Search Console', 'google_search_console', NULL, 'head', false)
ON CONFLICT DO NOTHING;
