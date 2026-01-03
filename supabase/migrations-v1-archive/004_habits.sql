  -- =============================================
  -- 004: Habits System
  -- habits, habit_logs, streak_freezes, reminders
  -- =============================================

  -- Habits Table
  CREATE TABLE habits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    
    -- Basic Fields
    name VARCHAR(100) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL DEFAULT 'morning',
    type VARCHAR(20) NOT NULL DEFAULT 'boolean',
    target_value INTEGER,
    target_unit VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    
    -- Scheduling
    frequency VARCHAR(20) DEFAULT 'daily',
    days_of_week INTEGER[] DEFAULT '{1,2,3,4,5,6,7}',
    habit_time TIME,
    time_slot VARCHAR(20) DEFAULT 'morning',
    
    -- Rewards
    xp_reward INTEGER DEFAULT 10 CHECK (xp_reward >= 5 AND xp_reward <= 50),

    -- Streaks (denormalized for performance)
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_completed_date DATE,
    
    -- Tags & Organization
    tags TEXT[],
    color VARCHAR(20),
    icon VARCHAR(50),
    sort_order INTEGER DEFAULT 0,
    
    -- Focus Timer Integration
    requires_focus BOOLEAN DEFAULT false,
    min_focus_minutes INTEGER DEFAULT 25,
    focus_coins_reward INTEGER DEFAULT 3,
    
    -- Stats (denormalized)
    total_completions INTEGER DEFAULT 0,
    total_xp_earned INTEGER DEFAULT 0,
    completion_rate NUMERIC(5,2) DEFAULT 0,
    streak_freezes_used INTEGER DEFAULT 0,
    streak_freeze_date DATE,
    
    -- Soft Delete
    is_deleted BOOLEAN DEFAULT false,
    deleted_at TIMESTAMPTZ,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT unique_habit_name_per_user UNIQUE (user_id, name),
    CONSTRAINT valid_category CHECK (category IN ('morning', 'work', 'night', 'health', 'focus')),
    CONSTRAINT valid_type CHECK (type IN ('boolean', 'numeric')),
    CONSTRAINT valid_frequency CHECK (frequency IN ('daily', 'weekdays', 'weekends', 'custom')),
    CONSTRAINT valid_time_slot CHECK (time_slot IN ('early_morning', 'morning', 'late_morning', 'afternoon', 'late_afternoon', 'evening', 'night', 'late_night')),
    CONSTRAINT numeric_requires_target CHECK (
      (type = 'numeric' AND target_value IS NOT NULL AND target_value > 0) OR
      (type = 'boolean' AND target_value IS NULL)
    ),
    CONSTRAINT focus_requires_minutes CHECK (
      (requires_focus = true AND target_unit = 'minutes') OR
      (requires_focus = false) OR
      (requires_focus IS NULL)
    )
  );

  -- Habit Logs Table
  CREATE TABLE habit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    
    -- Basic Fields
    date DATE NOT NULL,
    completed BOOLEAN DEFAULT false,
    value INTEGER,
    
    -- Completion Details
    completed_at TIMESTAMPTZ,
    completion_source VARCHAR(20) DEFAULT 'manual',
    
    -- Notes
    notes TEXT,
    mood VARCHAR(20),
    
    -- XP
    xp_earned INTEGER DEFAULT 0,
    streak_bonus INTEGER DEFAULT 0,
    coins_earned INTEGER DEFAULT 0,
    
    -- Focus Session Link
    focus_session_id UUID,
    time_spent INTEGER,
    
    -- Device/Context
    device_type VARCHAR(20),
    timezone VARCHAR(50),
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT unique_habit_log_per_day UNIQUE (habit_id, date),
    CONSTRAINT valid_mood CHECK (mood IS NULL OR mood IN ('happy', 'neutral', 'sad', 'stressed')),
    CONSTRAINT valid_source CHECK (completion_source IN ('manual', 'focus_timer', 'auto', 'api'))
  );

  -- Streak Freezes Table
  CREATE TABLE streak_freezes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    freeze_date DATE NOT NULL,
    coins_spent INTEGER NOT NULL DEFAULT 50,
    streak_protected INTEGER NOT NULL,
    is_auto BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_freeze_per_day UNIQUE (habit_id, freeze_date)
  );

  -- Habit Reminders Table
  CREATE TABLE habit_reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    reminder_time TIME NOT NULL,
    reminder_days INTEGER[] DEFAULT '{1,2,3,4,5,6,7}',
    notification_type VARCHAR(20) DEFAULT 'push',
    custom_message TEXT,
    is_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );

  -- Indexes
  CREATE INDEX idx_habits_user_id ON habits(user_id);
  CREATE INDEX idx_habits_user_active ON habits(user_id) WHERE is_active = true AND is_deleted = false;
  CREATE INDEX idx_habits_category ON habits(user_id, category);
  CREATE INDEX idx_habits_tags ON habits USING GIN(tags);
  CREATE INDEX idx_habits_focus ON habits(user_id) WHERE requires_focus = true;

  CREATE INDEX idx_habit_logs_user_date ON habit_logs(user_id, date DESC);
  CREATE INDEX idx_habit_logs_habit_date ON habit_logs(habit_id, date DESC);
  CREATE INDEX idx_habit_logs_completed ON habit_logs(habit_id, date) WHERE completed = true;
  CREATE INDEX idx_habit_logs_focus_session_id ON habit_logs(focus_session_id) WHERE focus_session_id IS NOT NULL;
  CREATE UNIQUE INDEX idx_habit_logs_unique_focus_session ON habit_logs(focus_session_id) WHERE focus_session_id IS NOT NULL;

  CREATE INDEX idx_reminders_user ON habit_reminders(user_id) WHERE is_enabled = true;
  CREATE INDEX idx_streak_freezes_habit ON streak_freezes(habit_id, freeze_date);

  -- RLS
  ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
  ALTER TABLE habit_logs ENABLE ROW LEVEL SECURITY;
  ALTER TABLE streak_freezes ENABLE ROW LEVEL SECURITY;
  ALTER TABLE habit_reminders ENABLE ROW LEVEL SECURITY;

  CREATE POLICY "users_own_habits" ON habits FOR ALL USING (user_id = auth.uid());
  CREATE POLICY "users_own_logs" ON habit_logs FOR ALL USING (user_id = auth.uid());
  CREATE POLICY "users_own_freezes" ON streak_freezes FOR ALL USING (user_id = auth.uid());
  CREATE POLICY "users_own_reminders" ON habit_reminders FOR ALL USING (user_id = auth.uid());

  -- Get habits with today's status
  CREATE OR REPLACE FUNCTION get_habits_with_status(p_user_id UUID)
  RETURNS TABLE (
    id UUID, name VARCHAR, description TEXT, category VARCHAR, type VARCHAR,
    target_value INTEGER, target_unit VARCHAR, xp_reward INTEGER,
    current_streak INTEGER, longest_streak INTEGER, is_active BOOLEAN,
    tags TEXT[], requires_focus BOOLEAN, time_slot VARCHAR, frequency VARCHAR,
    days_of_week INTEGER[], completed_today BOOLEAN, current_value INTEGER, notes TEXT
  )
  LANGUAGE plpgsql SECURITY DEFINER AS $$
  DECLARE v_today DATE := CURRENT_DATE;
  BEGIN
    RETURN QUERY
    SELECT h.id, h.name, h.description, h.category, h.type, h.target_value, h.target_unit,
      h.xp_reward, h.current_streak, h.longest_streak, h.is_active, h.tags, h.requires_focus,
      h.time_slot, h.frequency, h.days_of_week, COALESCE(l.completed, false), l.value, l.notes
    FROM habits h
    LEFT JOIN habit_logs l ON l.habit_id = h.id AND l.date = v_today
    WHERE h.user_id = p_user_id AND h.is_active = true AND h.is_deleted = false
    ORDER BY h.sort_order, h.created_at;
  END;
  $$;
