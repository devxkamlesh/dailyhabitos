-- Feature Requests & Voting System
-- Migration: 033_feature_requests.sql

-- Feature requests table
CREATE TABLE IF NOT EXISTS feature_request (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL DEFAULT 'general',
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'considering', 'planned', 'in-progress', 'completed', 'rejected')),
    votes INTEGER NOT NULL DEFAULT 0,
    quarter VARCHAR(10), -- e.g., 'Q2 2026'
    submitted_by UUID REFERENCES user_profile(id) ON DELETE SET NULL,
    submitted_email VARCHAR(255),
    is_public BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Feature votes table (to track who voted)
CREATE TABLE IF NOT EXISTS feature_vote (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feature_id UUID NOT NULL REFERENCES feature_request(id) ON DELETE CASCADE,
    user_id UUID REFERENCES user_profile(id) ON DELETE CASCADE,
    voter_ip VARCHAR(45), -- For anonymous votes
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(feature_id, user_id),
    UNIQUE(feature_id, voter_ip)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_feature_request_status ON feature_request(status);
CREATE INDEX IF NOT EXISTS idx_feature_request_category ON feature_request(category);
CREATE INDEX IF NOT EXISTS idx_feature_request_votes ON feature_request(votes DESC);
CREATE INDEX IF NOT EXISTS idx_feature_vote_feature ON feature_vote(feature_id);

-- RLS Policies
ALTER TABLE feature_request ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_vote ENABLE ROW LEVEL SECURITY;

-- Anyone can view public feature requests
CREATE POLICY "Anyone can view public features" ON feature_request
    FOR SELECT USING (is_public = true);

-- Anyone can submit feature requests
CREATE POLICY "Anyone can submit features" ON feature_request
    FOR INSERT WITH CHECK (true);

-- Only admins can update/delete
CREATE POLICY "Admins can manage features" ON feature_request
    FOR ALL USING (
        EXISTS (SELECT 1 FROM user_profile WHERE id = auth.uid() AND role = 'admin')
    );

-- Users can view their own votes
CREATE POLICY "Users can view votes" ON feature_vote
    FOR SELECT USING (true);

-- Users can vote
CREATE POLICY "Users can vote" ON feature_vote
    FOR INSERT WITH CHECK (true);

-- Function to increment vote count
CREATE OR REPLACE FUNCTION increment_feature_votes()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE feature_request SET votes = votes + 1, updated_at = NOW() WHERE id = NEW.feature_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for vote count
DROP TRIGGER IF EXISTS trigger_increment_feature_votes ON feature_vote;
CREATE TRIGGER trigger_increment_feature_votes
    AFTER INSERT ON feature_vote
    FOR EACH ROW EXECUTE FUNCTION increment_feature_votes();

-- Seed initial roadmap features
INSERT INTO feature_request (title, description, category, status, votes, quarter, is_public) VALUES
-- Considering features
('Apple Calendar Sync', 'Sync with Apple Calendar', 'calendar', 'considering', 12, NULL, true),
('AI Journal Insights', 'AI-powered reflection prompts', 'journal', 'considering', 24, NULL, true),
('Activity Feed', 'See friends'' achievements and milestones', 'social', 'considering', 8, NULL, true),
('Export Data', 'Download your data as CSV/JSON', 'analytics', 'considering', 5, NULL, true),
('Apple Watch App', 'Quick habit logging from watch', 'platform', 'considering', 18, NULL, true),
-- Planned features
('Ambient Sounds', 'Background sounds for focus sessions', 'productivity', 'planned', 32, 'Q2 2026', true),
('Year Heatmap', 'GitHub-style yearly activity view', 'calendar', 'planned', 28, 'Q2 2026', true),
('Mood Analytics', 'Visualize mood trends over time', 'journal', 'planned', 19, 'Q2 2026', true),
('Daily Deals', 'Rotating shop discounts', 'gamification', 'planned', 15, 'Q2 2026', true),
('Seasonal Events', 'Limited-time items and challenges', 'gamification', 'planned', 22, 'Q3 2026', true),
('Habit Challenges', 'Create group challenges with friends', 'social', 'planned', 35, 'Q3 2026', true),
('AI Insights', 'Personalized habit recommendations', 'analytics', 'planned', 41, 'Q3 2026', true),
('iOS App', 'Native iPhone and iPad app', 'platform', 'planned', 67, 'Q4 2026', true),
('Android App', 'Native Android app', 'platform', 'planned', 54, 'Q4 2026', true),
-- In Progress
('Habit Correlations', 'Discover which habits pair well', 'analytics', 'in-progress', 38, 'Q2 2026', true)
ON CONFLICT DO NOTHING;
