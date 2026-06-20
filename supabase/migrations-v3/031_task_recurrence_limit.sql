-- =============================================
-- Daily Habit OS - V3: Task recurrence limit
-- =============================================
-- Adds an optional "repeat until" date to recurring tasks. When set, the
-- complete_task function stops spawning the next occurrence once the next
-- due date would pass the limit. NULL = repeat forever (previous behaviour).
-- Safe to run multiple times.
-- =============================================

ALTER TABLE task ADD COLUMN IF NOT EXISTS recurrence_end_date DATE;

CREATE OR REPLACE FUNCTION complete_task(p_user_id UUID, p_task_id UUID)
RETURNS TABLE (task_id UUID, xp_earned INTEGER, early_bonus INTEGER, total_xp INTEGER)
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_task RECORD;
  v_xp INTEGER;
  v_early_bonus INTEGER := 0;
  v_total INTEGER;
  v_next_due DATE;
BEGIN
  SELECT * INTO v_task FROM task WHERE id = p_task_id AND user_id = p_user_id AND is_deleted = false FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Task not found'; END IF;
  IF v_task.is_completed THEN RAISE EXCEPTION 'Task already completed'; END IF;

  v_xp := CASE v_task.priority WHEN 'high' THEN 5 WHEN 'medium' THEN 3 WHEN 'low' THEN 2 ELSE 3 END;
  IF EXTRACT(HOUR FROM NOW()) < 12 THEN v_early_bonus := 2; END IF;
  IF v_task.due_date IS NOT NULL AND CURRENT_DATE <= v_task.due_date THEN v_early_bonus := v_early_bonus + 1; END IF;
  v_total := v_xp + v_early_bonus;

  UPDATE task SET is_completed = true, completed_at = NOW(), xp_earned = v_total, updated_at = NOW() WHERE id = p_task_id;
  PERFORM add_reward(p_user_id, 'xp', v_total, 'task_completion', p_task_id, 'Task: ' || v_task.title);

  IF v_task.is_recurring AND v_task.recurrence_rule IS NOT NULL THEN
    v_next_due := CASE v_task.recurrence_rule
      WHEN 'daily'   THEN COALESCE(v_task.due_date, CURRENT_DATE) + 1
      WHEN 'weekly'  THEN COALESCE(v_task.due_date, CURRENT_DATE) + 7
      WHEN 'monthly' THEN COALESCE(v_task.due_date, CURRENT_DATE) + 30
    END;
    -- Respect the repeat limit: only spawn the next occurrence if there is no
    -- end date, or the next due date is still on/before the limit.
    IF v_task.recurrence_end_date IS NULL OR v_next_due <= v_task.recurrence_end_date THEN
      INSERT INTO task (user_id, title, description, priority, due_time, tags, is_recurring, recurrence_rule, recurrence_end_date, xp_reward, due_date)
      VALUES (p_user_id, v_task.title, v_task.description, v_task.priority, v_task.due_time, v_task.tags, true, v_task.recurrence_rule, v_task.recurrence_end_date, v_task.xp_reward, v_next_due);
    END IF;
  END IF;
  RETURN QUERY SELECT p_task_id, v_xp, v_early_bonus, v_total;
END;
$$;

GRANT EXECUTE ON FUNCTION complete_task TO authenticated;
