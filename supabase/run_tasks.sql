-- =============================================
-- RUN THIS SQL IN SUPABASE SQL EDITOR
-- Tasks Feature for Daily Habit OS v2
-- =============================================

-- Drop existing if needed
DROP FUNCTION IF EXISTS complete_task(UUID, UUID);
DROP FUNCTION IF EXISTS uncomplete_task(UUID, UUID);
DROP TABLE IF EXISTS task;

-- Create task table
CREATE TABLE task (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  priority VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  due_date DATE,
  due_time TIME,
  tags TEXT[] DEFAULT '{}',
  parent_id UUID REFERENCES task(id) ON DELETE CASCADE,
  is_recurring BOOLEAN DEFAULT false,
  recurrence_rule VARCHAR(20) CHECK (recurrence_rule IN ('daily', 'weekly', 'monthly')),
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMPTZ,
  xp_reward INTEGER DEFAULT 3 CHECK (xp_reward >= 1 AND xp_reward <= 10),
  xp_earned INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE INDEX idx_task_user_id ON task(user_id);
CREATE INDEX idx_task_user_active ON task(user_id, is_completed, is_deleted) WHERE is_deleted = false;
CREATE INDEX idx_task_due_date ON task(user_id, due_date) WHERE is_completed = false AND is_deleted = false;
CREATE INDEX idx_task_tags ON task USING GIN(tags);

-- RLS
ALTER TABLE task ENABLE ROW LEVEL SECURITY;
CREATE POLICY "task_own" ON task FOR ALL USING (user_id = auth.uid());

-- Trigger
CREATE TRIGGER trigger_task_updated_at BEFORE UPDATE ON task FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Complete task - only today or past 7 days
CREATE OR REPLACE FUNCTION complete_task(p_user_id UUID, p_task_id UUID)
RETURNS TABLE (task_id UUID, xp_earned INTEGER, early_bonus INTEGER, total_xp INTEGER)
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_task RECORD;
  v_xp INTEGER;
  v_early_bonus INTEGER := 0;
  v_total INTEGER;
BEGIN
  SELECT * INTO v_task FROM task WHERE id = p_task_id AND user_id = p_user_id AND is_deleted = false FOR UPDATE;
  
  IF NOT FOUND THEN RAISE EXCEPTION 'Task not found'; END IF;
  IF v_task.is_completed THEN RAISE EXCEPTION 'Task already completed'; END IF;
  
  -- Check restrictions
  IF v_task.due_date IS NOT NULL THEN
    -- Future tasks cannot be completed
    IF v_task.due_date > CURRENT_DATE THEN 
      RAISE EXCEPTION 'Cannot complete future tasks. Move to Today first.'; 
    END IF;
    -- Past tasks older than 7 days cannot be completed
    IF v_task.due_date < CURRENT_DATE - 7 THEN 
      RAISE EXCEPTION 'Task is more than 7 days old. Create a new task instead.'; 
    END IF;
  END IF;
  
  -- Calculate XP
  v_xp := CASE v_task.priority WHEN 'high' THEN 5 WHEN 'medium' THEN 3 WHEN 'low' THEN 2 ELSE 3 END;
  
  -- Early bird bonus (+2 XP before noon)
  IF EXTRACT(HOUR FROM NOW()) < 12 THEN v_early_bonus := 2; END IF;
  
  -- On-time bonus (+1 XP if completed on due date)
  IF v_task.due_date IS NOT NULL AND CURRENT_DATE = v_task.due_date THEN v_early_bonus := v_early_bonus + 1; END IF;
  
  -- Time slot bonus (+1 XP if completed within scheduled time)
  IF v_task.due_time IS NOT NULL AND v_task.due_date = CURRENT_DATE THEN
    IF ABS(EXTRACT(HOUR FROM NOW()) - EXTRACT(HOUR FROM v_task.due_time)) <= 1 THEN
      v_early_bonus := v_early_bonus + 1;
    END IF;
  END IF;
  
  v_total := v_xp + v_early_bonus;
  
  UPDATE task SET is_completed = true, completed_at = NOW(), xp_earned = v_total, updated_at = NOW() WHERE id = p_task_id;
  PERFORM add_reward(p_user_id, 'xp', v_total, 'task_completion', p_task_id, 'Task: ' || v_task.title);
  
  -- Handle recurring tasks
  IF v_task.is_recurring AND v_task.recurrence_rule IS NOT NULL THEN
    INSERT INTO task (user_id, title, description, priority, due_time, tags, is_recurring, recurrence_rule, xp_reward, due_date)
    VALUES (p_user_id, v_task.title, v_task.description, v_task.priority, v_task.due_time, v_task.tags, true, v_task.recurrence_rule, v_task.xp_reward,
      CASE v_task.recurrence_rule WHEN 'daily' THEN COALESCE(v_task.due_date, CURRENT_DATE) + 1 WHEN 'weekly' THEN COALESCE(v_task.due_date, CURRENT_DATE) + 7 WHEN 'monthly' THEN COALESCE(v_task.due_date, CURRENT_DATE) + 30 END);
  END IF;
  
  RETURN QUERY SELECT p_task_id, v_xp, v_early_bonus, v_total;
END;
$$;

-- Uncomplete task - same day only
CREATE OR REPLACE FUNCTION uncomplete_task(p_user_id UUID, p_task_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_task RECORD;
BEGIN
  SELECT * INTO v_task FROM task WHERE id = p_task_id AND user_id = p_user_id AND is_deleted = false FOR UPDATE;
  IF NOT FOUND OR NOT v_task.is_completed THEN RETURN false; END IF;
  IF v_task.completed_at::DATE != CURRENT_DATE THEN RETURN false; END IF;
  IF v_task.xp_earned > 0 THEN
    PERFORM add_reward(p_user_id, 'xp', -v_task.xp_earned, 'task_uncomplete', p_task_id, 'Undo: ' || v_task.title);
  END IF;
  UPDATE task SET is_completed = false, completed_at = NULL, xp_earned = 0, updated_at = NOW() WHERE id = p_task_id;
  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION complete_task TO authenticated;
GRANT EXECUTE ON FUNCTION uncomplete_task TO authenticated;

SELECT 'Tasks feature v2 installed!' as status;
