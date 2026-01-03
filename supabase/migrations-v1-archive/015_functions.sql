-- =============================================
-- 015: Utility Functions & Triggers
-- Common functions used across the application
-- =============================================

-- Auto-update updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to tables
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_habits_updated_at BEFORE UPDATE ON habits FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Safe coin spending with optimistic locking
CREATE OR REPLACE FUNCTION spend_coins_safe(p_user_id UUID, p_amount INTEGER)
RETURNS BOOLEAN AS $$
DECLARE 
  v_current_coins INTEGER; 
  v_version INTEGER;
BEGIN
  SELECT coins, version INTO v_current_coins, v_version FROM user_rewards WHERE user_id = p_user_id FOR UPDATE;
  IF v_current_coins IS NULL OR v_current_coins < p_amount THEN RETURN FALSE; END IF;
  UPDATE user_rewards SET coins = coins - p_amount, version = version + 1, updated_at = NOW() WHERE user_id = p_user_id AND version = v_version;
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Get level title
CREATE OR REPLACE FUNCTION get_level_title(p_level INTEGER)
RETURNS VARCHAR(50) LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  RETURN CASE
    WHEN p_level >= 96 THEN 'Legend'
    WHEN p_level >= 81 THEN 'Grandmaster'
    WHEN p_level >= 61 THEN 'Master'
    WHEN p_level >= 41 THEN 'Expert'
    WHEN p_level >= 26 THEN 'Practitioner'
    WHEN p_level >= 11 THEN 'Apprentice'
    ELSE 'Beginner'
  END;
END;
$$;

-- Calculate level from XP using formula: XP_for_level = 500 * level * (1 + level * 0.1) [5x harder]
CREATE OR REPLACE FUNCTION calculate_level_from_xp(p_total_xp INTEGER)
RETURNS INTEGER LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE 
  v_level INTEGER := 1; 
  v_xp_remaining INTEGER := COALESCE(p_total_xp, 0); 
  v_xp_for_level INTEGER;
BEGIN
  LOOP
    v_xp_for_level := FLOOR(500 * v_level * (1 + v_level * 0.1));
    EXIT WHEN v_xp_remaining < v_xp_for_level OR v_level >= 100;
    v_xp_remaining := v_xp_remaining - v_xp_for_level;
    v_level := v_level + 1;
  END LOOP;
  RETURN v_level;
END;
$$;

-- Add XP and handle level up (uses proper level calculation)
CREATE OR REPLACE FUNCTION add_xp(p_user_id UUID, p_amount INTEGER)
RETURNS TABLE(new_xp INTEGER, new_level INTEGER, leveled_up BOOLEAN) AS $$
DECLARE 
  v_xp INTEGER; 
  v_level INTEGER; 
  v_new_level INTEGER;
BEGIN
  SELECT xp, level INTO v_xp, v_level FROM user_rewards WHERE user_id = p_user_id;
  IF v_xp IS NULL THEN
    INSERT INTO user_rewards (user_id, xp, level, title) VALUES (p_user_id, p_amount, calculate_level_from_xp(p_amount), get_level_title(calculate_level_from_xp(p_amount)));
    RETURN QUERY SELECT p_amount, calculate_level_from_xp(p_amount), FALSE;
    RETURN;
  END IF;
  v_xp := v_xp + p_amount;
  v_new_level := calculate_level_from_xp(v_xp);
  UPDATE user_rewards SET xp = v_xp, level = v_new_level, title = get_level_title(v_new_level), updated_at = NOW() WHERE user_id = p_user_id;
  RETURN QUERY SELECT v_xp, v_new_level, v_new_level > v_level;
END;
$$ LANGUAGE plpgsql;

-- Update global streak
CREATE OR REPLACE FUNCTION update_global_streak(p_user_id UUID)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE 
  v_today DATE := CURRENT_DATE; 
  v_yesterday DATE := CURRENT_DATE - 1; 
  v_last_activity DATE; 
  v_current_streak INTEGER; 
  v_new_streak INTEGER; 
  v_completed_today BOOLEAN;
BEGIN
  SELECT EXISTS(SELECT 1 FROM habit_logs WHERE user_id = p_user_id AND date = v_today AND completed = true) INTO v_completed_today;
  IF NOT v_completed_today THEN RETURN json_build_object('success', false, 'error', 'No habits completed today'); END IF;
  
  SELECT last_activity_date, global_streak INTO v_last_activity, v_current_streak FROM user_rewards WHERE user_id = p_user_id;
  
  IF v_last_activity = v_yesterday THEN v_new_streak := COALESCE(v_current_streak, 0) + 1;
  ELSIF v_last_activity = v_today THEN v_new_streak := v_current_streak;
  ELSE v_new_streak := 1;
  END IF;
  
  UPDATE user_rewards SET global_streak = v_new_streak, current_streak = v_new_streak, longest_streak = GREATEST(COALESCE(longest_streak, 0), v_new_streak), last_activity_date = v_today, updated_at = NOW() WHERE user_id = p_user_id;
  RETURN json_build_object('success', true, 'new_streak', v_new_streak, 'streak_increased', v_new_streak > COALESCE(v_current_streak, 0));
END;
$$;

-- Trigger: Auto-update level on XP change
CREATE OR REPLACE FUNCTION trigger_update_level()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.xp IS DISTINCT FROM OLD.xp OR OLD.level IS NULL OR OLD.level = 0 THEN
    NEW.level := calculate_level_from_xp(COALESCE(NEW.xp, 0));
    NEW.title := get_level_title(NEW.level);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS update_level_on_xp_change ON user_rewards;
CREATE TRIGGER update_level_on_xp_change BEFORE UPDATE ON user_rewards FOR EACH ROW EXECUTE FUNCTION trigger_update_level();

-- Fix existing users' levels based on their current XP
UPDATE user_rewards 
SET 
  level = calculate_level_from_xp(COALESCE(xp, 0)),
  title = get_level_title(calculate_level_from_xp(COALESCE(xp, 0))),
  updated_at = NOW()
WHERE level != calculate_level_from_xp(COALESCE(xp, 0)) OR level IS NULL;
