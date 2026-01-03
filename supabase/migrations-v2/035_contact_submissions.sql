-- Contact Submissions Table
-- Migration: 035_contact_submissions.sql

-- Contact form submissions
CREATE TABLE IF NOT EXISTS contact_submission (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    reason VARCHAR(50) NOT NULL DEFAULT 'general',
    message TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in-progress', 'resolved', 'spam')),
    admin_notes TEXT,
    resolved_by UUID REFERENCES user_profile(id) ON DELETE SET NULL,
    resolved_at TIMESTAMPTZ,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_contact_submission_status ON contact_submission(status);
CREATE INDEX IF NOT EXISTS idx_contact_submission_reason ON contact_submission(reason);
CREATE INDEX IF NOT EXISTS idx_contact_submission_created ON contact_submission(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_submission_email ON contact_submission(email);

-- RLS Policies
ALTER TABLE contact_submission ENABLE ROW LEVEL SECURITY;

-- Only admins can view/manage contact submissions
CREATE POLICY "Admins can manage contacts" ON contact_submission
    FOR ALL USING (
        EXISTS (SELECT 1 FROM user_profile WHERE id = auth.uid() AND role = 'admin')
    );

-- Anyone can submit (insert)
CREATE POLICY "Anyone can submit contact" ON contact_submission
    FOR INSERT WITH CHECK (true);
