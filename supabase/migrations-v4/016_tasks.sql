-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 016_tasks.sql
-- Domain: Tasks (one-time to-dos with XP)
-- Note: complete_task / uncomplete_task functions live in 019_functions.sql
-- =============================================

CREATE TABLE task (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  priority VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  due_date DATE,
  due_time TIME,
  tags TEXT[] DEFAULT '{}',
  parent_id UUID REFERENCES task(id) ON DELETE CASCADE,
  is_recurring BOOLEAN DEFAULT false,
  recurrence_rule VARCHAR(20) CHECK (recurrence_rule IN ('daily','weekly','monthly')),
  recurrence_end_date DATE,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMPTZ,
  xp_reward INTEGER DEFAULT 3 CHECK (xp_reward >= 1 AND xp_reward <= 10),
  xp_earned INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_task_user_id ON task(user_id);
CREATE INDEX idx_task_user_active ON task(user_id, is_completed, is_deleted) WHERE is_deleted = false;
CREATE INDEX idx_task_due_date ON task(user_id, due_date) WHERE is_completed = false AND is_deleted = false;

ALTER TABLE task ENABLE ROW LEVEL SECURITY;
CREATE POLICY "task_own" ON task FOR ALL USING (user_id = auth.uid());

CREATE TRIGGER trigger_task_updated_at BEFORE UPDATE ON task
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE task IS 'One-time / recurring to-dos with XP rewards';
