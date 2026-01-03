-- =============================================
-- 029: Habit Schema Update (for existing databases)
-- Add new columns without recreating tables
-- =============================================

-- Add new columns to habit table
ALTER TABLE habit ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';
ALTER TABLE habit ADD COLUMN IF NOT EXISTS start_time TIME;
ALTER TABLE habit ADD COLUMN IF NOT EXISTS end_time TIME;
ALTER TABLE habit ADD COLUMN IF NOT EXISTS reminder_time TIME;
ALTER TABLE habit ADD COLUMN IF NOT EXISTS start_date DATE DEFAULT CURRENT_DATE;
ALTER TABLE habit ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE habit ADD COLUMN IF NOT EXISTS total_completions INTEGER DEFAULT 0;
ALTER TABLE habit ADD COLUMN IF NOT EXISTS total_xp_earned INTEGER DEFAULT 0;

-- Add time_spent to habit_completion
ALTER TABLE habit_completion ADD COLUMN IF NOT EXISTS time_spent INTEGER;

-- Drop old time_slot column if exists
ALTER TABLE habit DROP COLUMN IF EXISTS time_slot;

-- FIRST: Migrate old category values to new ones BEFORE adding constraint
UPDATE habit SET category = 'general' WHERE category = 'focus';
UPDATE habit SET category = 'general' WHERE category NOT IN (
  'morning', 'afternoon', 'evening', 'night',
  'health', 'fitness', 'work', 'learning',
  'mindfulness', 'social', 'finance', 'creative', 'general'
);

-- Update category constraint to include new categories
ALTER TABLE habit DROP CONSTRAINT IF EXISTS habit_category_check;
ALTER TABLE habit ADD CONSTRAINT habit_category_check CHECK (
  category IN (
    'morning', 'afternoon', 'evening', 'night',
    'health', 'fitness', 'work', 'learning',
    'mindfulness', 'social', 'finance', 'creative', 'general'
  )
);

-- Add time window validation
ALTER TABLE habit DROP CONSTRAINT IF EXISTS valid_time_window;
ALTER TABLE habit ADD CONSTRAINT valid_time_window CHECK (
  (start_time IS NULL AND end_time IS NULL) OR
  (start_time IS NOT NULL AND end_time IS NOT NULL AND end_time > start_time)
);

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_habit_tags ON habit USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_habit_reminder ON habit(user_id, reminder_time) 
  WHERE reminder_time IS NOT NULL AND is_active = true AND is_deleted = false;
CREATE INDEX IF NOT EXISTS idx_habit_date_range ON habit(user_id, start_date, end_date) 
  WHERE end_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_habit_time ON habit(user_id, start_time) 
  WHERE start_time IS NOT NULL AND is_active = true AND is_deleted = false;

-- Create habit_template table if not exists
CREATE TABLE IF NOT EXISTS habit_template (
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

CREATE INDEX IF NOT EXISTS idx_habit_template_featured ON habit_template(is_featured, sort_order) 
  WHERE is_featured = true;

-- RLS for templates
ALTER TABLE habit_template ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "template_read" ON habit_template;
CREATE POLICY "template_read" ON habit_template FOR SELECT USING (true);

-- Trigger for auto-updating stats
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

DROP TRIGGER IF EXISTS trigger_update_habit_stats ON habit_completion;
CREATE TRIGGER trigger_update_habit_stats
AFTER INSERT OR UPDATE ON habit_completion
FOR EACH ROW
EXECUTE FUNCTION update_habit_stats();

-- Backfill existing stats
UPDATE habit h SET
  total_completions = COALESCE((
    SELECT COUNT(*) FROM habit_completion hc 
    WHERE hc.habit_id = h.id AND hc.value IS NOT NULL
  ), 0),
  total_xp_earned = COALESCE((
    SELECT SUM(xp_earned) FROM habit_completion hc 
    WHERE hc.habit_id = h.id
  ), 0),
  start_date = COALESCE(h.start_date, h.created_at::DATE)
WHERE total_completions IS NULL OR total_completions = 0;
