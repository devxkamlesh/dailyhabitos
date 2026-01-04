-- =============================================
-- 010: Ads Domain
-- ad_placement, ad_impression
-- =============================================

-- Ad Placement (admin-controlled)
CREATE TABLE ad_placement (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  
  -- Format
  format VARCHAR(50) NOT NULL CHECK (format IN ('banner', 'interstitial', 'native', 'rewarded')),
  position VARCHAR(50) NOT NULL,
  
  -- Frequency
  frequency_cap INTEGER DEFAULT 3,
  cooldown_minutes INTEGER DEFAULT 5,
  
  -- Targeting
  target_plans TEXT[] DEFAULT '{free}',
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Ad Impression (append-only log)
CREATE TABLE ad_impression (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  placement_key VARCHAR(100) NOT NULL,
  
  -- Event
  event_type VARCHAR(20) NOT NULL CHECK (event_type IN ('view', 'click', 'complete')),
  
  -- Context
  page VARCHAR(100),
  device_type VARCHAR(20),
  
  -- Metadata
  shown_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Partition by month for performance (optional, depends on scale)
-- CREATE TABLE ad_impression_y2025m01 PARTITION OF ad_impression
-- FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

-- Indexes
CREATE INDEX idx_ad_placement_active ON ad_placement(is_active);
CREATE INDEX idx_ad_impression_user ON ad_impression(user_id, shown_at DESC);
CREATE INDEX idx_ad_impression_placement ON ad_impression(placement_key, shown_at DESC);
CREATE INDEX idx_ad_impression_date ON ad_impression(shown_at DESC);

-- RLS
ALTER TABLE ad_placement ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_impression ENABLE ROW LEVEL SECURITY;

CREATE POLICY "placement_read" ON ad_placement FOR SELECT USING (is_active = true);
CREATE POLICY "impression_own" ON ad_impression FOR SELECT USING (user_id = auth.uid());
