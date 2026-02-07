-- =============================================
-- Announcements Table for Admin Notifications
-- =============================================

-- Create announcements table
CREATE TABLE IF NOT EXISTS announcement (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    type VARCHAR(20) NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'warning', 'success', 'promo')),
    target_audience VARCHAR(20) NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'free', 'pro', 'premium')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    priority INTEGER NOT NULL DEFAULT 0,
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    created_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_announcement_active ON announcement(is_active, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_announcement_priority ON announcement(priority DESC);
CREATE INDEX IF NOT EXISTS idx_announcement_type ON announcement(type);

-- Create announcement dismissals table (track which users dismissed which announcements)
CREATE TABLE IF NOT EXISTS announcement_dismissal (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    announcement_id UUID NOT NULL REFERENCES announcement(id) ON DELETE CASCADE,
    dismissed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    UNIQUE(user_id, announcement_id)
);

CREATE INDEX IF NOT EXISTS idx_announcement_dismissal_user ON announcement_dismissal(user_id);
CREATE INDEX IF NOT EXISTS idx_announcement_dismissal_announcement ON announcement_dismissal(announcement_id);

-- Disable RLS for admin operations
ALTER TABLE announcement DISABLE ROW LEVEL SECURITY;
ALTER TABLE announcement_dismissal DISABLE ROW LEVEL SECURITY;

-- Comments
COMMENT ON TABLE announcement IS 'App-wide announcements and notifications managed by admins';
COMMENT ON TABLE announcement_dismissal IS 'Tracks which users have dismissed which announcements';
