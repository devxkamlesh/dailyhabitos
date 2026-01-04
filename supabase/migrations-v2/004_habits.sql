-- =============================================
-- 004: Habits Domain
-- habit, habit_completion, habit_streak, streak_freeze, habit_template
-- =============================================

-- Habit (user-defined)
CREATE TABLE habit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  color VARCHAR(20),
  
  -- Category with validation
  category VARCHAR(50) NOT NULL DEFAULT 'general' CHECK (
    category IN (
      'morning', 'afternoon', 'evening', 'night',
      'health', 'fitness', 'work', 'learning',
      'mindfulness', 'social', 'finance', 'creative', 'general'
    )
  ),
  
  -- Tags for custom filtering
  tags TEXT[] DEFAULT '{}',
  
  -- Tracking
  type VARCHAR(20) NOT NULL DEFAULT 'boolean' CHECK (type IN ('boolean', 'numeric')),
  target_value INTEGER,
  target_unit VARCHAR(50),
  
  -- Scheduling
  frequency VARCHAR(20) DEFAULT 'daily' CHECK (frequency IN ('daily', 'weekdays', 'weekends', 'custom')),
  days_of_week INTEGER[] DEFAULT '{1,2,3,4,5,6,7}',
  
  -- Time window (start_time to end_time)
  start_time TIME,
  end_time TIME,
  reminder_time TIME,
  
  -- Habit duration (for challenges)
  start_date DATE DEFAULT CURRENT_DATE,
  end_date DATE,
  
  -- Rewards
  xp_reward INTEGER DEFAULT 10 CHECK (xp_reward >= 5 AND xp_reward <= 100),
  
  -- Focus Integration (auto-set start_time/end_time based on min_focus_minutes)
  requires_focus BOOLEAN DEFAULT false,
  min_focus_minutes INTEGER DEFAULT 25,
  
  -- Denormalized stats
  total_completions INTEGER DEFAULT 0,
  total_xp_earned INTEGER DEFAULT 0,
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  is_deleted BOOLEAN DEFAULT false,
  deleted_at TIMESTAMPTZ,
  
  -- Metadata
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT numeric_requires_target CHECK (
    (type = 'numeric' AND target_value IS NOT NULL AND target_value > 0) OR
    (type = 'boolean')
  ),
  CONSTRAINT valid_time_window CHECK (
    (start_time IS NULL AND end_time IS NULL) OR
    (start_time IS NOT NULL AND end_time IS NOT NULL AND end_time > start_time)
  )
);

-- Partial unique index for habit name (only for non-deleted habits)
CREATE UNIQUE INDEX idx_habit_unique_name_per_user 
ON habit(user_id, name) 
WHERE is_deleted = false;

-- Habit Completion (immutable)
CREATE TABLE habit_completion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  habit_id UUID NOT NULL REFERENCES habit(id) ON DELETE CASCADE,
  completion_date DATE NOT NULL,
  value INTEGER,
  notes TEXT,
  
  -- Source tracking
  source VARCHAR(20) DEFAULT 'manual' CHECK (source IN ('manual', 'focus', 'api', 'auto')),
  focus_session_id UUID,
  
  -- Time spent (for any habit)
  time_spent INTEGER,
  
  -- Rewards (recorded at completion time)
  xp_earned INTEGER DEFAULT 0,
  coins_earned INTEGER DEFAULT 0,
  streak_bonus INTEGER DEFAULT 0,
  
  -- Metadata
  completed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_completion_per_day UNIQUE (habit_id, completion_date)
);

-- Partial unique index for focus session (one completion per focus session)
CREATE UNIQUE INDEX idx_habit_completion_unique_focus 
ON habit_completion(focus_session_id) 
WHERE focus_session_id IS NOT NULL;

-- Habit Streak (cached/derived)
CREATE TABLE habit_streak (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  habit_id UUID NOT NULL UNIQUE REFERENCES habit(id) ON DELETE CASCADE,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_completion_date DATE,
  streak_start_date DATE,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Streak Freeze (paid protection)
CREATE TABLE streak_freeze (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  habit_id UUID NOT NULL REFERENCES habit(id) ON DELETE CASCADE,
  freeze_date DATE NOT NULL,
  coins_spent INTEGER NOT NULL DEFAULT 50,
  streak_protected INTEGER NOT NULL,
  is_auto BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT unique_freeze_per_day UNIQUE (habit_id, freeze_date)
);

-- Habit Template (preset habits for onboarding)
CREATE TABLE habit_template (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL CHECK (
    category IN (
      'morning', 'afternoon', 'evening', 'night',
      'health', 'fitness', 'work', 'learning',
      'mindfulness', 'social', 'finance', 'creative', 'general'
    )
  ),
  type VARCHAR(20) NOT NULL DEFAULT 'boolean' CHECK (type IN ('boolean', 'numeric')),
  target_value INTEGER,
  target_unit VARCHAR(50),
  suggested_xp INTEGER DEFAULT 10,
  icon VARCHAR(50),
  color VARCHAR(20),
  tags TEXT[] DEFAULT '{}',
  suggested_time TIME,
  is_featured BOOLEAN DEFAULT false,
  use_count INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================

-- Habit indexes
CREATE INDEX idx_habit_user_id ON habit(user_id);
CREATE INDEX idx_habit_user_active ON habit(user_id) WHERE is_active = true AND is_deleted = false;
CREATE INDEX idx_habit_category ON habit(user_id, category);
CREATE INDEX idx_habit_tags ON habit USING GIN(tags);
CREATE INDEX idx_habit_reminder ON habit(user_id, reminder_time) 
  WHERE reminder_time IS NOT NULL AND is_active = true AND is_deleted = false;
CREATE INDEX idx_habit_date_range ON habit(user_id, start_date, end_date) 
  WHERE end_date IS NOT NULL;

-- Completion indexes
CREATE INDEX idx_habit_completion_user_date ON habit_completion(user_id, completion_date DESC);
CREATE INDEX idx_habit_completion_habit_date ON habit_completion(habit_id, completion_date DESC);

-- Streak indexes
CREATE INDEX idx_habit_streak_user_id ON habit_streak(user_id);
CREATE INDEX idx_streak_freeze_habit ON streak_freeze(habit_id, freeze_date);

-- Template indexes
CREATE INDEX idx_habit_template_featured ON habit_template(is_featured, sort_order) 
  WHERE is_featured = true;

-- ============================================
-- RLS POLICIES
-- ============================================

ALTER TABLE habit ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_completion ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_streak ENABLE ROW LEVEL SECURITY;
ALTER TABLE streak_freeze ENABLE ROW LEVEL SECURITY;

CREATE POLICY "habit_own" ON habit FOR ALL USING (user_id = auth.uid());
CREATE POLICY "completion_own" ON habit_completion FOR ALL USING (user_id = auth.uid());

-- habit_streak: Users can read own + leaderboard users can be read by anyone
CREATE POLICY "streak_own" ON habit_streak FOR ALL USING (user_id = auth.uid());
CREATE POLICY "streak_read_leaderboard" ON habit_streak FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM user_profile 
    WHERE user_profile.user_id = habit_streak.user_id 
    AND user_profile.show_on_leaderboard = true
  )
);

CREATE POLICY "freeze_own" ON streak_freeze FOR ALL USING (user_id = auth.uid());

-- Templates are public read
CREATE POLICY "template_read" ON habit_template FOR SELECT USING (true);

-- ============================================
-- TRIGGER: Auto-update habit stats
-- ============================================

CREATE OR REPLACE FUNCTION update_habit_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND NEW.value IS DISTINCT FROM OLD.value) THEN
    UPDATE habit SET
      total_completions = (
        SELECT COUNT(*) FROM habit_completion 
        WHERE habit_id = NEW.habit_id AND value IS NOT NULL
      ),
      total_xp_earned = (
        SELECT COALESCE(SUM(xp_earned), 0) FROM habit_completion 
        WHERE habit_id = NEW.habit_id
      ),
      updated_at = NOW()
    WHERE id = NEW.habit_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_habit_stats
AFTER INSERT OR UPDATE ON habit_completion
FOR EACH ROW
EXECUTE FUNCTION update_habit_stats();

-- ============================================
-- SEED: Default habit templates
-- ============================================

INSERT INTO habit_template (name, description, category, type, target_value, target_unit, suggested_xp, icon, tags, suggested_time, is_featured, sort_order) VALUES
-- Featured habits
('Morning Meditation', 'Start your day with mindfulness', 'mindfulness', 'numeric', 10, 'minutes', 15, 'brain', ARRAY['mindfulness', 'morning'], '07:00', true, 1),
('Drink Water', 'Stay hydrated throughout the day', 'health', 'numeric', 8, 'glasses', 10, 'droplet', ARRAY['health', 'hydration'], '08:00', true, 2),
('Morning Exercise', '30 minutes of physical activity', 'fitness', 'numeric', 30, 'minutes', 20, 'dumbbell', ARRAY['fitness', 'morning'], '06:30', true, 3),
('Read', 'Read for personal growth', 'learning', 'numeric', 20, 'pages', 15, 'book-open', ARRAY['learning', 'reading'], '21:00', true, 4),
('Journal', 'Write your thoughts and reflections', 'mindfulness', 'boolean', NULL, NULL, 10, 'pencil', ARRAY['mindfulness', 'writing'], '22:00', true, 5),
('Walk 10K Steps', 'Daily step goal', 'fitness', 'numeric', 10000, 'steps', 20, 'footprints', ARRAY['fitness', 'walking'], NULL, true, 6),
('Deep Work', 'Focused work session', 'work', 'numeric', 90, 'minutes', 25, 'target', ARRAY['work', 'productivity'], '10:00', true, 7),

-- Health habits
('Take Vitamins', 'Daily vitamin supplements', 'health', 'boolean', NULL, NULL, 5, 'pill', ARRAY['health', 'supplements'], '08:00', false, 10),
('Healthy Breakfast', 'Eat a nutritious breakfast', 'health', 'boolean', NULL, NULL, 10, 'utensils', ARRAY['health', 'nutrition'], '08:30', false, 11),
('Sleep 8 Hours', 'Get adequate sleep', 'health', 'numeric', 8, 'hours', 15, 'moon', ARRAY['health', 'sleep'], '22:00', false, 12),
('No Sugar', 'Avoid added sugars', 'health', 'boolean', NULL, NULL, 15, 'candy-off', ARRAY['health', 'nutrition'], NULL, false, 13),

-- Work habits
('Check Email', 'Process inbox to zero', 'work', 'boolean', NULL, NULL, 5, 'mail', ARRAY['work', 'communication'], '09:00', false, 20),
('Plan Tomorrow', 'Plan next day tasks', 'work', 'boolean', NULL, NULL, 10, 'calendar', ARRAY['work', 'planning'], '21:00', false, 21),
('Learn Something New', 'Spend time learning', 'learning', 'numeric', 30, 'minutes', 15, 'graduation-cap', ARRAY['learning', 'growth'], '19:00', false, 22),

-- Mindfulness habits
('Gratitude', 'Write 3 things you are grateful for', 'mindfulness', 'boolean', NULL, NULL, 10, 'heart', ARRAY['mindfulness', 'gratitude'], '22:00', false, 30),
('No Phone First Hour', 'Avoid phone after waking', 'mindfulness', 'boolean', NULL, NULL, 15, 'smartphone-off', ARRAY['mindfulness', 'digital-detox'], '07:00', false, 31),
('Evening Reflection', 'Reflect on your day', 'mindfulness', 'boolean', NULL, NULL, 10, 'sunset', ARRAY['mindfulness', 'reflection'], '21:30', false, 32),

-- Social habits
('Call Family', 'Stay connected with family', 'social', 'boolean', NULL, NULL, 10, 'phone', ARRAY['social', 'family'], '19:00', false, 40),

-- Finance habits
('Track Expenses', 'Log daily spending', 'finance', 'boolean', NULL, NULL, 10, 'wallet', ARRAY['finance', 'money'], '21:00', false, 50),

-- Creative habits
('Practice Instrument', 'Practice music', 'creative', 'numeric', 30, 'minutes', 15, 'music', ARRAY['creative', 'music'], '18:00', false, 60),
('Write', 'Creative or professional writing', 'creative', 'numeric', 500, 'words', 15, 'pen-tool', ARRAY['creative', 'writing'], '20:00', false, 61);
