-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 019_functions.sql
-- Domain: Core RPC functions + performance aggregators
-- =============================================

-- ---------------------------------------------
-- add_reward: atomic balance update + ledger entry
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION add_reward(
  p_user_id UUID, p_currency VARCHAR(20), p_amount INTEGER,
  p_source_type VARCHAR(50), p_source_id UUID DEFAULT NULL, p_description TEXT DEFAULT NULL
) RETURNS TABLE (new_balance INTEGER, transaction_id UUID)
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_current INTEGER; v_new INTEGER; v_txn UUID;
BEGIN
  SELECT CASE p_currency WHEN 'xp' THEN xp WHEN 'coins' THEN coins WHEN 'gems' THEN gems END
    INTO v_current FROM reward_balance WHERE user_id = p_user_id FOR UPDATE;

  v_new := GREATEST(0, COALESCE(v_current, 0) + p_amount);

  UPDATE reward_balance SET
    xp       = CASE WHEN p_currency = 'xp' THEN v_new ELSE xp END,
    total_xp = CASE WHEN p_currency = 'xp' AND p_amount > 0 THEN total_xp + p_amount ELSE total_xp END,
    coins    = CASE WHEN p_currency = 'coins' THEN v_new ELSE coins END,
    gems     = CASE WHEN p_currency = 'gems' THEN v_new ELSE gems END,
    updated_at = NOW()
  WHERE user_id = p_user_id;

  INSERT INTO reward_transaction (user_id, currency, amount, balance_after, source_type, source_id, description)
  VALUES (p_user_id, p_currency, p_amount, v_new, p_source_type, p_source_id, p_description)
  RETURNING id INTO v_txn;

  RETURN QUERY SELECT v_new, v_txn;
END;
$$;

-- ---------------------------------------------
-- calculate_level + auto-update trigger
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION calculate_level(p_total_xp INTEGER)
RETURNS INTEGER LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE v_level INTEGER := 1; v_needed INTEGER; v_rem INTEGER := p_total_xp;
        v_base INTEGER := 500; v_mult NUMERIC := 0.1;
BEGIN
  WHILE v_level < 100 LOOP
    v_needed := FLOOR(v_base * v_level * (1 + v_level * v_mult));
    IF v_rem < v_needed THEN EXIT; END IF;
    v_rem := v_rem - v_needed; v_level := v_level + 1;
  END LOOP;
  RETURN v_level;
END;
$$;

CREATE OR REPLACE FUNCTION update_user_level()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.level := calculate_level(NEW.total_xp);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_reward_balance_update
  BEFORE UPDATE OF total_xp ON reward_balance
  FOR EACH ROW WHEN (OLD.total_xp IS DISTINCT FROM NEW.total_xp)
  EXECUTE FUNCTION update_user_level();

-- ---------------------------------------------
-- log_streak_event
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION log_streak_event(
  p_user_id UUID, p_habit_id UUID, p_streak_value INTEGER,
  p_streak_type VARCHAR(20), p_event_date DATE DEFAULT CURRENT_DATE
) RETURNS UUID LANGUAGE plpgsql AS $$
DECLARE v_id UUID;
BEGIN
  INSERT INTO streak_history (user_id, habit_id, streak_value, streak_type, event_date)
  VALUES (p_user_id, p_habit_id, p_streak_value, p_streak_type, p_event_date)
  ON CONFLICT (user_id, habit_id, event_date, streak_type) DO NOTHING
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- ---------------------------------------------
-- update_habit_streak_atomic: streak calc + history + milestones
-- returns new_streak, longest_streak, streak_bonus
--
-- The SELECT ... INTO below reads through the alias `hs`, and that is load-bearing.
-- This function declares RETURNS TABLE(new_streak, longest_streak, streak_bonus), so
-- longest_streak is an OUT parameter and therefore a plpgsql variable. An earlier
-- version selected an unqualified `longest_streak` out of habit_streak; under the
-- default plpgsql.variable_conflict = error that is ambiguous and every call aborted
-- with:
--
--   ERROR:  column reference "longest_streak" is ambiguous
--   DETAIL: It could refer to either a PL/pgSQL variable or a table column.
--
-- It went unnoticed because the database held no application rows, so nothing had
-- ever executed this path. Both callers hit it: habit-service.ts on every habit
-- completion, and complete_habit() below. Aliasing habit_streak as hs and qualifying
-- the three columns resolves them to columns rather than OUT parameters.
--
-- search_path is pinned because this is SECURITY DEFINER and a definer with a
-- mutable search_path is a privilege-escalation vector.
--   (Previously carried as supabase/self-hosted/004_fix_update_habit_streak_atomic.sql;
--    folded in here so the lineage holds exactly one definition of this function.)
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION update_habit_streak_atomic(
  p_habit_id UUID, p_user_id UUID, p_completion_date DATE
) RETURNS TABLE (new_streak INTEGER, longest_streak INTEGER, streak_bonus INTEGER)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE v_last DATE; v_cur INTEGER; v_long INTEGER; v_new INTEGER;
        v_yesterday DATE; v_type VARCHAR(20); v_bonus INTEGER := 0;
BEGIN
  v_yesterday := p_completion_date - INTERVAL '1 day';
  SELECT hs.current_streak, hs.longest_streak, hs.last_completion_date
    INTO v_cur, v_long, v_last
    FROM habit_streak hs WHERE hs.habit_id = p_habit_id FOR UPDATE;

  IF NOT FOUND THEN v_cur := 0; v_long := 0; v_last := NULL; END IF;

  IF v_last = v_yesterday THEN
    v_new := COALESCE(v_cur,0) + 1; v_type := 'continued';
  ELSIF v_last = p_completion_date THEN
    v_new := COALESCE(v_cur,0); v_type := 'continued';
  ELSE
    IF v_last IS NOT NULL AND v_cur > 0 THEN
      v_type := 'broken';
      PERFORM log_streak_event(p_user_id, p_habit_id, v_cur, 'broken', p_completion_date);
    ELSE
      v_type := 'started';
    END IF;
    v_new := 1;
  END IF;

  v_long := GREATEST(COALESCE(v_long,0), v_new);

  INSERT INTO habit_streak (user_id, habit_id, current_streak, longest_streak, last_completion_date, streak_start_date, updated_at)
  VALUES (p_user_id, p_habit_id, v_new, v_long, p_completion_date,
          CASE WHEN v_new = 1 THEN p_completion_date ELSE v_last END, NOW())
  ON CONFLICT (habit_id) DO UPDATE SET
    current_streak = v_new, longest_streak = v_long, last_completion_date = p_completion_date,
    streak_start_date = CASE WHEN v_new = 1 THEN p_completion_date ELSE habit_streak.streak_start_date END,
    updated_at = NOW();

  IF v_type != 'continued' THEN
    PERFORM log_streak_event(p_user_id, p_habit_id, v_new, v_type, p_completion_date);
  END IF;
  IF v_new IN (7,14,30,60,100,365) THEN
    PERFORM log_streak_event(p_user_id, p_habit_id, v_new, 'milestone', p_completion_date);
  END IF;

  IF v_new > 0 AND v_new % 7 = 0 THEN v_bonus := v_new / 7 * 5; END IF;

  RETURN QUERY SELECT v_new, v_long, v_bonus;
END;
$$;

-- Explicit rather than relying on Postgres granting EXECUTE to PUBLIC by default,
-- so the app keeps working if that default is ever revoked. dhos_app is created by
-- the role block in 000_reset.sql.
GRANT EXECUTE ON FUNCTION update_habit_streak_atomic(UUID, UUID, DATE) TO dhos_app;

COMMENT ON FUNCTION update_habit_streak_atomic(UUID, UUID, DATE) IS
'Atomically advances a habit streak. The body selects through the alias hs: an earlier
version selected an unqualified longest_streak that collided with its own OUT
parameter, so every call raised "column reference is ambiguous".';

-- ---------------------------------------------
-- complete_habit: completion + rewards (one transaction)
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION complete_habit(
  p_user_id UUID, p_habit_id UUID, p_completion_date DATE,
  p_value INTEGER DEFAULT NULL, p_notes TEXT DEFAULT NULL,
  p_source VARCHAR(20) DEFAULT 'manual', p_focus_session_id UUID DEFAULT NULL
) RETURNS TABLE (completion_id UUID, xp_earned INTEGER, coins_earned INTEGER,
                 streak_bonus INTEGER, current_streak INTEGER, longest_streak INTEGER)
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_completion UUID; v_habit_xp INTEGER; v_xp INTEGER; v_coins INTEGER;
        v_bonus INTEGER; v_cur INTEGER; v_long INTEGER;
BEGIN
  SELECT xp_reward INTO v_habit_xp FROM habit
   WHERE id = p_habit_id AND user_id = p_user_id AND is_active = true AND is_deleted = false;
  IF NOT FOUND THEN RAISE EXCEPTION 'Habit not found or not owned by user'; END IF;

  SELECT s.new_streak, s.longest_streak, s.streak_bonus
    INTO v_cur, v_long, v_bonus
    FROM update_habit_streak_atomic(p_habit_id, p_user_id, p_completion_date) s;

  v_xp := v_habit_xp + COALESCE(v_bonus, 0);
  v_coins := CASE WHEN v_cur >= 7 THEN 1 ELSE 0 END;

  INSERT INTO habit_completion (user_id, habit_id, completion_date, value, notes, source,
                                focus_session_id, xp_earned, coins_earned, streak_bonus)
  VALUES (p_user_id, p_habit_id, p_completion_date, p_value, p_notes, p_source,
          p_focus_session_id, v_xp, v_coins, v_bonus)
  RETURNING id INTO v_completion;

  IF v_xp > 0 THEN PERFORM add_reward(p_user_id, 'xp', v_xp, 'habit_completion', v_completion, NULL); END IF;
  IF v_coins > 0 THEN PERFORM add_reward(p_user_id, 'coins', v_coins, 'habit_completion', v_completion, NULL); END IF;

  RETURN QUERY SELECT v_completion, v_xp, v_coins, v_bonus, v_cur, v_long;
END;
$$;

-- ---------------------------------------------
-- award_achievement
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION award_achievement(p_user_id UUID, p_achievement_key VARCHAR(100))
RETURNS TABLE (awarded BOOLEAN, already_had BOOLEAN, xp_reward INTEGER, coin_reward INTEGER)
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_xp INTEGER; v_coins INTEGER; v_had BOOLEAN;
BEGIN
  SELECT EXISTS (SELECT 1 FROM user_achievement WHERE user_id = p_user_id AND achievement_key = p_achievement_key) INTO v_had;
  IF v_had THEN RETURN QUERY SELECT false, true, 0, 0; RETURN; END IF;

  SELECT ad.xp_reward, ad.coin_reward INTO v_xp, v_coins
    FROM achievement_definition ad WHERE ad.key = p_achievement_key AND ad.is_active = true;
  IF NOT FOUND THEN RETURN QUERY SELECT false, false, 0, 0; RETURN; END IF;

  INSERT INTO user_achievement (user_id, achievement_key) VALUES (p_user_id, p_achievement_key);
  IF v_xp > 0 THEN PERFORM add_reward(p_user_id, 'xp', v_xp, 'achievement', NULL, 'Achievement: ' || p_achievement_key); END IF;
  IF v_coins > 0 THEN PERFORM add_reward(p_user_id, 'coins', v_coins, 'achievement', NULL, 'Achievement: ' || p_achievement_key); END IF;

  RETURN QUERY SELECT true, false, v_xp, v_coins;
END;
$$;

-- ---------------------------------------------
-- is_admin / get_user_plan
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION is_admin(p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = p_user_id AND (expires_at IS NULL OR expires_at > NOW()));
END;
$$;

CREATE OR REPLACE FUNCTION get_user_plan(p_user_id UUID)
RETURNS TABLE (plan_key VARCHAR(50), status VARCHAR(20), expires_at TIMESTAMPTZ, features JSONB, limits JSONB)
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  SELECT us.plan_key, us.status, us.expires_at, sp.features, sp.limits
  FROM user_subscription us JOIN subscription_plan sp ON sp.key = us.plan_key
  WHERE us.user_id = p_user_id AND us.status = 'active' AND us.expires_at > NOW() LIMIT 1;
  IF NOT FOUND THEN
    RETURN QUERY SELECT 'free'::VARCHAR(50), 'active'::VARCHAR(20), NULL::TIMESTAMPTZ,
      '{"ads": true}'::JSONB, '{"habits": 12, "focus_sessions": 10}'::JSONB;
  END IF;
END;
$$;

-- ---------------------------------------------
-- handle_new_user (V4: NO onboarding fields)
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_display TEXT; v_username TEXT; v_avatar TEXT;
BEGIN
  v_display := split_part(NEW.email, '@', 1);
  v_username := LOWER(REGEXP_REPLACE(v_display, '[^a-zA-Z0-9]', '', 'g'));
  v_username := SUBSTRING(v_username FROM 1 FOR 15) || FLOOR(RANDOM() * 9999)::TEXT;
  v_avatar := 'https://api.dicebear.com/7.x/avataaars/svg?seed=' || NEW.id::TEXT;

  INSERT INTO "user" (id, email, created_at, updated_at)
  VALUES (NEW.id, NEW.email, NOW(), NOW()) ON CONFLICT (id) DO NOTHING;

  INSERT INTO user_profile (user_id, username, display_name, avatar_url, avatar_config, show_on_leaderboard, is_public, created_at, updated_at)
  VALUES (NEW.id, v_username, v_display, v_avatar, jsonb_build_object('style','avataaars','seed',NEW.id::TEXT), true, true, NOW(), NOW())
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO user_setting (user_id, created_at, updated_at)
  VALUES (NEW.id, NOW(), NOW()) ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO reward_balance (user_id, xp, total_xp, coins, gems, level, created_at, updated_at)
  VALUES (NEW.id, 0, 0, 100, 0, 1, NOW(), NOW()) ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'handle_new_user error for %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ---------------------------------------------
-- set_featured_badges
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION set_featured_badges(p_user_id UUID, p_badge_keys TEXT[])
RETURNS TABLE (id UUID, user_id UUID, achievement_key VARCHAR(100), is_featured BOOLEAN, display_order INTEGER, earned_at TIMESTAMPTZ)
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF array_length(p_badge_keys, 1) > 3 THEN RAISE EXCEPTION 'Maximum 3 featured badges allowed'; END IF;
  UPDATE user_achievement ua SET is_featured = FALSE, display_order = 0 WHERE ua.user_id = p_user_id AND ua.is_featured = TRUE;
  IF p_badge_keys IS NOT NULL AND array_length(p_badge_keys, 1) > 0 THEN
    FOR i IN 1..array_length(p_badge_keys, 1) LOOP
      UPDATE user_achievement ua SET is_featured = TRUE, display_order = i
      WHERE ua.user_id = p_user_id AND ua.achievement_key = p_badge_keys[i];
    END LOOP;
  END IF;
  RETURN QUERY SELECT ua.id, ua.user_id, ua.achievement_key, ua.is_featured, ua.display_order, ua.earned_at
  FROM user_achievement ua WHERE ua.user_id = p_user_id AND ua.is_featured = TRUE ORDER BY ua.display_order;
END;
$$;

-- ---------------------------------------------
-- SHOP: purchase_shop_item (V4: uses user_inventory + shop_transaction)
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION purchase_shop_item(p_user_id UUID, p_item_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_item shop_item; v_bal reward_balance; v_txn UUID; v_reward_txn UUID;
BEGIN
  IF p_user_id != auth.uid() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  SELECT * INTO v_item FROM shop_item WHERE id = p_item_id AND is_active = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item not found or unavailable'; END IF;
  IF EXISTS (SELECT 1 FROM user_inventory WHERE user_id = p_user_id AND item_id = p_item_id) THEN
    RAISE EXCEPTION 'You already own this item';
  END IF;
  SELECT * INTO v_bal FROM reward_balance WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'User balance not found'; END IF;
  IF v_item.currency = 'coins' AND v_bal.coins < v_item.price THEN
    RAISE EXCEPTION 'Insufficient coins. Need %, have %', v_item.price, v_bal.coins;
  ELSIF v_item.currency = 'gems' AND v_bal.gems < v_item.price THEN
    RAISE EXCEPTION 'Insufficient gems. Need %, have %', v_item.price, v_bal.gems;
  END IF;

  -- spend currency via ledger
  SELECT transaction_id INTO v_reward_txn FROM add_reward(
    p_user_id, v_item.currency, -v_item.price, 'shop_purchase', p_item_id, 'Purchase: ' || v_item.name);

  INSERT INTO user_inventory (user_id, item_id) VALUES (p_user_id, p_item_id);
  INSERT INTO shop_transaction (user_id, item_id, price_paid, currency, reward_transaction_id)
  VALUES (p_user_id, p_item_id, v_item.price, v_item.currency, v_reward_txn) RETURNING id INTO v_txn;

  RETURN jsonb_build_object(
    'transaction_id', v_txn,
    'item', jsonb_build_object('id', v_item.id, 'name', v_item.name, 'type', v_item.category),
    'spent', v_item.price, 'currency', v_item.currency
  );
END;
$$;

-- get_shop_items (icon packs) using user_inventory
CREATE OR REPLACE FUNCTION get_shop_items(p_user_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_items JSONB; v_balance JSONB;
BEGIN
  IF p_user_id != auth.uid() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  SELECT jsonb_agg(jsonb_build_object(
    'id', si.id, 'type', si.category, 'key', si.key, 'name', si.name, 'description', si.description,
    'price', jsonb_build_object('coins', si.price, 'gems', 0),
    'preview', jsonb_build_object(
      'icon', si.icon,
      'icons', COALESCE((SELECT jsonb_agg(ipc.icon_name ORDER BY ipc.icon_order) FROM icon_pack_content ipc WHERE ipc.pack_key = si.key), '[]'::jsonb),
      'icon_count', COALESCE((SELECT COUNT(*)::INTEGER FROM icon_pack_content ipc WHERE ipc.pack_key = si.key), 0)
    ),
    'is_owned', CASE WHEN inv.id IS NOT NULL THEN true ELSE false END,
    'purchased_at', inv.purchased_at,
    'sort_order', si.sort_order
  ) ORDER BY si.sort_order) INTO v_items
  FROM shop_item si
  LEFT JOIN user_inventory inv ON inv.item_id = si.id AND inv.user_id = p_user_id
  WHERE si.is_active = true AND si.key LIKE '%\_pack';

  SELECT jsonb_build_object('coins', COALESCE(coins,0), 'gems', COALESCE(gems,0)) INTO v_balance
  FROM reward_balance WHERE user_id = p_user_id;

  RETURN jsonb_build_object('items', COALESCE(v_items, '[]'::jsonb), 'user_balance', COALESCE(v_balance, '{"coins":0,"gems":0}'::jsonb));
END;
$$;

-- get_user_icon_inventory using user_inventory
CREATE OR REPLACE FUNCTION get_user_icon_inventory(p_user_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_default JSONB; v_unlocked JSONB; v_locked JSONB;
        v_default_list TEXT[] := ARRAY['check','target','star','heart','zap','flame','trophy','book','calendar','clock'];
BEGIN
  IF p_user_id != auth.uid() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  SELECT jsonb_agg(jsonb_build_object('name', n, 'icon', n, 'source', 'default')) INTO v_default
  FROM unnest(v_default_list) AS n;

  SELECT jsonb_agg(jsonb_build_object('name', ipc.icon_name, 'icon', ipc.icon_name, 'source', 'shop_purchase', 'source_name', si.name, 'unlocked_at', inv.purchased_at)) INTO v_unlocked
  FROM user_inventory inv JOIN shop_item si ON si.id = inv.item_id JOIN icon_pack_content ipc ON ipc.pack_key = si.key
  WHERE inv.user_id = p_user_id AND si.key LIKE '%\_pack';

  SELECT jsonb_agg(jsonb_build_object('name', ipc.icon_name, 'icon', ipc.icon_name, 'pack_name', si.name, 'pack_id', si.id, 'price', si.price)) INTO v_locked
  FROM shop_item si JOIN icon_pack_content ipc ON ipc.pack_key = si.key
  WHERE si.key LIKE '%\_pack' AND si.is_active = true
    AND NOT EXISTS (SELECT 1 FROM user_inventory inv WHERE inv.user_id = p_user_id AND inv.item_id = si.id);

  RETURN jsonb_build_object('default', COALESCE(v_default,'[]'::jsonb), 'unlocked', COALESCE(v_unlocked,'[]'::jsonb), 'locked', COALESCE(v_locked,'[]'::jsonb));
END;
$$;

-- ---------------------------------------------
-- TASKS: complete / uncomplete
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION complete_task(p_user_id UUID, p_task_id UUID)
RETURNS TABLE (task_id UUID, xp_earned INTEGER, early_bonus INTEGER, total_xp INTEGER)
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_task RECORD; v_xp INTEGER; v_early INTEGER := 0; v_total INTEGER; v_next_due DATE;
BEGIN
  SELECT * INTO v_task FROM task WHERE id = p_task_id AND user_id = p_user_id AND is_deleted = false FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Task not found'; END IF;
  IF v_task.is_completed THEN RAISE EXCEPTION 'Task already completed'; END IF;
  v_xp := CASE v_task.priority WHEN 'high' THEN 5 WHEN 'medium' THEN 3 WHEN 'low' THEN 2 ELSE 3 END;
  IF EXTRACT(HOUR FROM NOW()) < 12 THEN v_early := 2; END IF;
  IF v_task.due_date IS NOT NULL AND CURRENT_DATE <= v_task.due_date THEN v_early := v_early + 1; END IF;
  v_total := v_xp + v_early;
  UPDATE task SET is_completed = true, completed_at = NOW(), xp_earned = v_total, updated_at = NOW() WHERE id = p_task_id;
  PERFORM add_reward(p_user_id, 'xp', v_total, 'task_completion', p_task_id, 'Task: ' || v_task.title);
  IF v_task.is_recurring AND v_task.recurrence_rule IS NOT NULL THEN
    v_next_due := CASE v_task.recurrence_rule WHEN 'daily' THEN COALESCE(v_task.due_date, CURRENT_DATE) + 1
                                              WHEN 'weekly' THEN COALESCE(v_task.due_date, CURRENT_DATE) + 7
                                              WHEN 'monthly' THEN COALESCE(v_task.due_date, CURRENT_DATE) + 30 END;
    -- Respect the optional repeat limit (NULL = repeat forever)
    IF v_task.recurrence_end_date IS NULL OR v_next_due <= v_task.recurrence_end_date THEN
      INSERT INTO task (user_id, title, description, priority, due_time, tags, is_recurring, recurrence_rule, recurrence_end_date, xp_reward, due_date)
      VALUES (p_user_id, v_task.title, v_task.description, v_task.priority, v_task.due_time, v_task.tags, true, v_task.recurrence_rule, v_task.recurrence_end_date, v_task.xp_reward, v_next_due);
    END IF;
  END IF;
  RETURN QUERY SELECT p_task_id, v_xp, v_early, v_total;
END;
$$;

CREATE OR REPLACE FUNCTION uncomplete_task(p_user_id UUID, p_task_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_task RECORD;
BEGIN
  SELECT * INTO v_task FROM task WHERE id = p_task_id AND user_id = p_user_id AND is_deleted = false FOR UPDATE;
  IF NOT FOUND OR NOT v_task.is_completed THEN RETURN false; END IF;
  IF v_task.completed_at::DATE != CURRENT_DATE THEN RETURN false; END IF;
  IF v_task.xp_earned > 0 THEN PERFORM add_reward(p_user_id, 'xp', -v_task.xp_earned, 'task_uncomplete', p_task_id, 'Undo: ' || v_task.title); END IF;
  UPDATE task SET is_completed = false, completed_at = NULL, xp_earned = 0, updated_at = NOW() WHERE id = p_task_id;
  RETURN true;
END;
$$;

-- ---------------------------------------------
-- PERFORMANCE AGGREGATORS (V4) — one round-trip per page
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION get_dashboard(p_user_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_today DATE := CURRENT_DATE; v_result JSONB;
BEGIN
  IF p_user_id != auth.uid() THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  SELECT jsonb_build_object(
    'balance', (SELECT jsonb_build_object('xp', xp, 'total_xp', total_xp, 'coins', coins, 'gems', gems, 'level', level)
                FROM reward_balance WHERE user_id = p_user_id),
    'habits', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', h.id, 'name', h.name, 'icon', h.icon, 'color', h.color, 'category', h.category,
        'type', h.type, 'target_value', h.target_value, 'target_unit', h.target_unit,
        'xp_reward', h.xp_reward,
        'completed_today', EXISTS (SELECT 1 FROM habit_completion c WHERE c.habit_id = h.id AND c.completion_date = v_today),
        'current_streak', COALESCE((SELECT current_streak FROM habit_streak s WHERE s.habit_id = h.id), 0)
      ) ORDER BY h.sort_order)
      FROM habit h WHERE h.user_id = p_user_id AND h.is_active = true AND h.is_deleted = false
    ), '[]'::jsonb),
    'best_streak', COALESCE((SELECT MAX(current_streak) FROM habit_streak WHERE user_id = p_user_id), 0),
    'announcement', (
      SELECT jsonb_build_object('id', a.id, 'title', a.title, 'content', a.content, 'type', a.type)
      FROM announcement a
      WHERE a.is_active = true
        AND (a.starts_at IS NULL OR a.starts_at <= NOW())
        AND (a.ends_at IS NULL OR a.ends_at >= NOW())
        AND NOT EXISTS (SELECT 1 FROM announcement_dismissal d WHERE d.announcement_id = a.id AND d.user_id = p_user_id)
      ORDER BY a.priority DESC, a.created_at DESC LIMIT 1
    )
  ) INTO v_result;
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION get_profile_full(p_user_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'profile', (SELECT to_jsonb(p) FROM user_profile p WHERE p.user_id = p_user_id),
    'balance', (SELECT jsonb_build_object('total_xp', total_xp, 'coins', coins, 'gems', gems, 'level', level)
                FROM reward_balance WHERE user_id = p_user_id),
    'stats', jsonb_build_object(
      'total_habits', (SELECT COUNT(*) FROM habit WHERE user_id = p_user_id AND is_deleted = false),
      'total_completions', (SELECT COUNT(*) FROM habit_completion WHERE user_id = p_user_id),
      'longest_streak', COALESCE((SELECT MAX(longest_streak) FROM habit_streak WHERE user_id = p_user_id), 0),
      'current_streak', COALESCE((SELECT MAX(current_streak) FROM habit_streak WHERE user_id = p_user_id), 0),
      'badges_earned', (SELECT COUNT(*) FROM user_achievement WHERE user_id = p_user_id)
    ),
    'featured_badges', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('key', ua.achievement_key, 'name', ad.name, 'icon', ad.icon, 'rarity', ad.rarity) ORDER BY ua.display_order)
      FROM user_achievement ua JOIN achievement_definition ad ON ad.key = ua.achievement_key
      WHERE ua.user_id = p_user_id AND ua.is_featured = true
    ), '[]'::jsonb)
  ) INTO v_result;
  RETURN v_result;
END;
$$;

-- ---------------------------------------------
-- GRANTS
-- ---------------------------------------------
GRANT EXECUTE ON FUNCTION set_featured_badges(UUID, TEXT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION purchase_shop_item(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_shop_items(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_icon_inventory(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION complete_task(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION uncomplete_task(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_dashboard(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_profile_full(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION log_streak_event(UUID, UUID, INTEGER, VARCHAR, DATE) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION update_habit_streak_atomic(UUID, UUID, DATE) TO authenticated, service_role;

COMMENT ON FUNCTION get_dashboard IS 'V4 aggregator: balance + habits(+today status, streak) + announcement in ONE call';
COMMENT ON FUNCTION get_profile_full IS 'V4 aggregator: profile + balance + stats + featured badges in ONE call';
