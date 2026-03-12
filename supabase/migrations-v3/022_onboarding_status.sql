-- Migration: Add onboarding status tracking
-- This stores user onboarding completion status in the database
-- so it persists across devices and sessions

-- Add onboarding columns to user_profile table
ALTER TABLE user_profile
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS tutorial_completed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS tutorial_completed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS onboarding_version VARCHAR(10) DEFAULT '1.0.0';

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_user_profile_onboarding 
ON user_profile(onboarding_completed);

-- Add comment
COMMENT ON COLUMN user_profile.onboarding_completed IS 'Whether user has completed the onboarding flow';
COMMENT ON COLUMN user_profile.onboarding_completed_at IS 'When user completed onboarding';
COMMENT ON COLUMN user_profile.tutorial_completed IS 'Whether user has completed the interactive tutorial';
COMMENT ON COLUMN user_profile.tutorial_completed_at IS 'When user completed tutorial';
COMMENT ON COLUMN user_profile.onboarding_version IS 'Version of onboarding flow completed';

-- Create habit templates table
CREATE TABLE IF NOT EXISTS habit_template (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL DEFAULT 'general' CHECK (
    category IN (
      'morning', 'afternoon', 'evening', 'night',
      'health', 'fitness', 'work', 'learning',
      'mindfulness', 'social', 'finance', 'creative', 'general'
    )
  ),
  type VARCHAR(20) NOT NULL DEFAULT 'boolean' CHECK (type IN ('boolean', 'numeric')),
  target_value INTEGER,
  target_unit VARCHAR(50),
  frequency VARCHAR(20) DEFAULT 'daily' CHECK (frequency IN ('daily', 'weekdays', 'weekends', 'custom')),
  days_of_week INTEGER[],
  start_time TIME,
  end_time TIME,
  reminder_time TIME,
  color VARCHAR(7) DEFAULT '#6366f1',
  icon VARCHAR(50) DEFAULT 'check',
  tags TEXT[],
  xp_reward INTEGER DEFAULT 10,
  
  -- Template metadata
  is_official BOOLEAN DEFAULT TRUE,
  is_popular BOOLEAN DEFAULT FALSE,
  usage_count INTEGER DEFAULT 0,
  created_by UUID REFERENCES "user"(id) ON DELETE SET NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_habit_template_category ON habit_template(category);
CREATE INDEX IF NOT EXISTS idx_habit_template_popular ON habit_template(is_popular) WHERE is_popular = TRUE;
CREATE INDEX IF NOT EXISTS idx_habit_template_official ON habit_template(is_official) WHERE is_official = TRUE;
CREATE INDEX IF NOT EXISTS idx_habit_template_created_by ON habit_template(created_by);

-- Enable RLS
ALTER TABLE habit_template ENABLE ROW LEVEL SECURITY;

-- RLS Policies for habit_template
-- Everyone can read official templates
CREATE POLICY "Anyone can view official templates"
ON habit_template FOR SELECT
USING (is_official = TRUE);

-- Users can view their own custom templates
CREATE POLICY "Users can view own templates"
ON habit_template FOR SELECT
USING (created_by = auth.uid());

-- Users can create their own templates
CREATE POLICY "Users can create templates"
ON habit_template FOR INSERT
WITH CHECK (created_by = auth.uid() AND is_official = FALSE);

-- Users can update their own templates
CREATE POLICY "Users can update own templates"
ON habit_template FOR UPDATE
USING (created_by = auth.uid() AND is_official = FALSE);

-- Users can delete their own templates
CREATE POLICY "Users can delete own templates"
ON habit_template FOR DELETE
USING (created_by = auth.uid() AND is_official = FALSE);

-- Admins can manage all templates
CREATE POLICY "Admins can manage all templates"
ON habit_template FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM user_admin_role
    WHERE user_admin_role.user_id = auth.uid()
    AND user_admin_role.role_key IN ('super_admin', 'admin')
  )
);

-- Function to update usage count
CREATE OR REPLACE FUNCTION increment_template_usage(template_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE habit_template
  SET usage_count = usage_count + 1,
      updated_at = NOW()
  WHERE id = template_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Insert official templates
INSERT INTO habit_template (name, description, category, type, target_value, target_unit, frequency, color, icon, tags, is_official, is_popular) VALUES
-- Morning Routines
('Morning Meditation', 'Start your day with mindfulness and clarity', 'morning', 'numeric', 10, 'minutes', 'daily', '#8b5cf6', 'brain', ARRAY['mindfulness', 'morning'], TRUE, TRUE),
('Morning Exercise', 'Get your body moving first thing', 'morning', 'numeric', 30, 'minutes', 'daily', '#22c55e', 'dumbbell', ARRAY['fitness', 'morning'], TRUE, TRUE),
('Morning Journaling', 'Reflect and set intentions for the day', 'morning', 'numeric', 10, 'minutes', 'daily', '#f97316', 'pen-tool', ARRAY['mindfulness', 'morning'], TRUE, TRUE),
('Make Bed', 'Start the day with a small win', 'morning', 'boolean', NULL, NULL, 'daily', '#3b82f6', 'bed', ARRAY['productivity', 'morning'], TRUE, FALSE),
('Drink Water (Morning)', 'Hydrate after sleep', 'morning', 'numeric', 2, 'glasses', 'daily', '#06b6d4', 'droplets', ARRAY['health', 'morning'], TRUE, TRUE),

-- Health & Wellness
('Drink 8 Glasses Water', 'Stay hydrated throughout the day', 'health', 'numeric', 8, 'glasses', 'daily', '#06b6d4', 'droplets', ARRAY['health', 'hydration'], TRUE, TRUE),
('Take Vitamins', 'Daily supplement routine', 'health', 'boolean', NULL, NULL, 'daily', '#eab308', 'pill', ARRAY['health', 'wellness'], TRUE, TRUE),
('Healthy Breakfast', 'Fuel your body right', 'health', 'boolean', NULL, NULL, 'daily', '#f97316', 'coffee', ARRAY['health', 'nutrition'], TRUE, FALSE),
('Track Calories', 'Monitor daily food intake', 'health', 'boolean', NULL, NULL, 'daily', '#ef4444', 'calculator', ARRAY['health', 'nutrition'], TRUE, FALSE),
('Stretch', 'Improve flexibility and reduce tension', 'health', 'numeric', 10, 'minutes', 'daily', '#22c55e', 'move', ARRAY['health', 'flexibility'], TRUE, TRUE),

-- Fitness
('Workout', 'Daily exercise session', 'fitness', 'numeric', 30, 'minutes', 'daily', '#22c55e', 'dumbbell', ARRAY['fitness', 'exercise'], TRUE, TRUE),
('Walk 10,000 Steps', 'Hit your daily step goal', 'fitness', 'numeric', 10000, 'steps', 'daily', '#14b8a6', 'footprints', ARRAY['fitness', 'walking'], TRUE, TRUE),
('Run', 'Cardio training', 'fitness', 'numeric', 5, 'km', 'weekdays', '#ef4444', 'zap', ARRAY['fitness', 'running'], TRUE, FALSE),
('Yoga', 'Mind-body practice', 'fitness', 'numeric', 20, 'minutes', 'daily', '#8b5cf6', 'heart', ARRAY['fitness', 'yoga'], TRUE, TRUE),
('Strength Training', 'Build muscle and strength', 'fitness', 'numeric', 45, 'minutes', 'custom', '#f97316', 'dumbbell', ARRAY['fitness', 'strength'], TRUE, FALSE),

-- Learning & Productivity
('Read Books', 'Daily reading habit', 'learning', 'numeric', 20, 'pages', 'daily', '#3b82f6', 'book-open', ARRAY['learning', 'reading'], TRUE, TRUE),
('Learn New Language', 'Practice language skills', 'learning', 'numeric', 15, 'minutes', 'daily', '#ec4899', 'globe', ARRAY['learning', 'language'], TRUE, FALSE),
('Online Course', 'Continue learning journey', 'learning', 'numeric', 30, 'minutes', 'weekdays', '#6366f1', 'graduation-cap', ARRAY['learning', 'education'], TRUE, FALSE),
('Practice Coding', 'Improve programming skills', 'learning', 'numeric', 60, 'minutes', 'daily', '#22c55e', 'code', ARRAY['learning', 'coding'], TRUE, TRUE),
('Watch Educational Video', 'Learn something new', 'learning', 'numeric', 20, 'minutes', 'daily', '#f97316', 'video', ARRAY['learning', 'education'], TRUE, FALSE),

-- Mindfulness & Mental Health
('Evening Meditation', 'Wind down before bed', 'evening', 'numeric', 10, 'minutes', 'daily', '#8b5cf6', 'brain', ARRAY['mindfulness', 'evening'], TRUE, TRUE),
('Gratitude Journal', 'Write what you''re grateful for', 'mindfulness', 'boolean', NULL, NULL, 'daily', '#eab308', 'heart', ARRAY['mindfulness', 'gratitude'], TRUE, TRUE),
('Deep Breathing', 'Reduce stress and anxiety', 'mindfulness', 'numeric', 5, 'minutes', 'daily', '#06b6d4', 'wind', ARRAY['mindfulness', 'breathing'], TRUE, FALSE),
('No Social Media', 'Digital detox time', 'mindfulness', 'boolean', NULL, NULL, 'daily', '#ef4444', 'smartphone', ARRAY['mindfulness', 'digital-detox'], TRUE, FALSE),
('Practice Mindfulness', 'Be present in the moment', 'mindfulness', 'numeric', 15, 'minutes', 'daily', '#8b5cf6', 'sparkles', ARRAY['mindfulness', 'presence'], TRUE, FALSE),

-- Evening & Night
('Evening Walk', 'Unwind with a walk', 'evening', 'numeric', 20, 'minutes', 'daily', '#14b8a6', 'footprints', ARRAY['fitness', 'evening'], TRUE, FALSE),
('Prepare Tomorrow', 'Plan for the next day', 'evening', 'boolean', NULL, NULL, 'daily', '#6366f1', 'calendar', ARRAY['productivity', 'evening'], TRUE, FALSE),
('Skincare Routine', 'Take care of your skin', 'night', 'boolean', NULL, NULL, 'daily', '#ec4899', 'sparkles', ARRAY['health', 'skincare'], TRUE, FALSE),
('Read Before Bed', 'Wind down with a book', 'night', 'numeric', 30, 'minutes', 'daily', '#3b82f6', 'book-open', ARRAY['learning', 'night'], TRUE, TRUE),
('Sleep 8 Hours', 'Get quality rest', 'night', 'boolean', NULL, NULL, 'daily', '#8b5cf6', 'moon', ARRAY['health', 'sleep'], TRUE, TRUE),

-- Work & Productivity
('No Phone First Hour', 'Start day without distractions', 'work', 'boolean', NULL, NULL, 'weekdays', '#ef4444', 'smartphone', ARRAY['productivity', 'focus'], TRUE, FALSE),
('Deep Work Session', 'Focused work time', 'work', 'numeric', 90, 'minutes', 'weekdays', '#6366f1', 'zap', ARRAY['productivity', 'work'], TRUE, TRUE),
('Inbox Zero', 'Clear email inbox', 'work', 'boolean', NULL, NULL, 'weekdays', '#3b82f6', 'mail', ARRAY['productivity', 'email'], TRUE, FALSE),
('Review Goals', 'Check progress on goals', 'work', 'boolean', NULL, NULL, 'custom', '#eab308', 'target', ARRAY['productivity', 'goals'], TRUE, FALSE),

-- Social & Relationships
('Call Family', 'Stay connected with loved ones', 'social', 'boolean', NULL, NULL, 'custom', '#ec4899', 'phone', ARRAY['social', 'family'], TRUE, FALSE),
('Quality Time with Partner', 'Nurture relationship', 'social', 'numeric', 30, 'minutes', 'daily', '#ef4444', 'heart', ARRAY['social', 'relationship'], TRUE, FALSE),
('Meet Friends', 'Social connection', 'social', 'boolean', NULL, NULL, 'custom', '#f97316', 'users', ARRAY['social', 'friends'], TRUE, FALSE),

-- Creative
('Creative Writing', 'Express yourself through writing', 'creative', 'numeric', 30, 'minutes', 'daily', '#ec4899', 'pen-tool', ARRAY['creative', 'writing'], TRUE, FALSE),
('Draw or Paint', 'Practice art', 'creative', 'numeric', 30, 'minutes', 'daily', '#f97316', 'palette', ARRAY['creative', 'art'], TRUE, FALSE),
('Play Music', 'Practice instrument', 'creative', 'numeric', 30, 'minutes', 'daily', '#8b5cf6', 'music', ARRAY['creative', 'music'], TRUE, FALSE),

-- Finance
('Track Expenses', 'Monitor spending', 'finance', 'boolean', NULL, NULL, 'daily', '#22c55e', 'dollar-sign', ARRAY['finance', 'budgeting'], TRUE, FALSE),
('Save Money', 'Add to savings', 'finance', 'boolean', NULL, NULL, 'daily', '#eab308', 'piggy-bank', ARRAY['finance', 'saving'], TRUE, FALSE),
('Review Budget', 'Check financial health', 'finance', 'boolean', NULL, NULL, 'custom', '#6366f1', 'trending-up', ARRAY['finance', 'budgeting'], TRUE, FALSE);

-- Add comments
COMMENT ON TABLE habit_template IS 'Pre-configured habit templates for quick start';
COMMENT ON COLUMN habit_template.is_official IS 'Official templates created by the platform';
COMMENT ON COLUMN habit_template.is_popular IS 'Popular templates based on usage';
COMMENT ON COLUMN habit_template.usage_count IS 'Number of times template has been used';
COMMENT ON COLUMN habit_template.created_by IS 'User who created custom template (NULL for official)';
