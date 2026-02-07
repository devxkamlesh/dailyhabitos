-- =============================================
-- Daily Habit OS - Database Schema V3
-- Migration: 016_functions.sql
-- Domain: Core Functions (rewards, streaks, user creation, level calculation)
-- Version: 3.0.0
-- Date: January 10, 2026
-- =============================================

-- =============================================
-- FUNCTION: add_reward
-- Add reward transaction and update balance atomically
-- =============================================
CREATE OR REPLACE FUNCTION add_reward(
  p_user_id UUID,
  p_currency VARCHAR(20),
  p_amount INTEGER,
  p_source_type VARCHAR(50),
  p_source_id UUID DEFAULT NULL,
  p_description TEXT DEFAULT NULL
)
RETURNS TABLE (
  new_balance INTEGER,
  transaction_id UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_balance INTEGER;
  v_new_balance INTEGER;
  v_transaction_id UUID;
BEGIN
  SELECT 
    CASE p_currency
      WHEN 'xp' THEN xp
      WHEN 'coins' THEN coins
      WHEN 'gems' THEN gems
    END
  INTO v_current_balance
  FROM reward_balance
  WHERE user_id = p_user_id
  FOR UPDATE;
  
  v_new_balance := GREATEST(0, COALESCE(v_current_balance, 0) + p_amount);
  
  UPDATE reward_balance
  SET 
    xp = CASE WHEN p_currency = 'xp' THEN v_new_balance ELSE xp END,
    total_xp = CASE WHEN p_currency = 'xp' AND p_amount > 0 THEN total_xp + p_amount ELSE total_xp END,
    coins = CASE WHEN p_currency = 'coins' THEN v_new_balance ELSE coins END,
    gems = CASE WHEN p_currency = 'gems' THEN v_new_balance ELSE gems END,
    updated_at = NOW()
  WHERE user_id = p_user_id;
  
  INSERT INTO reward_transaction (user_id, currency, amount, balance_after, source_type, source_id, description)
  VALUES (p_user_id, p_currency, p_amount, v_new_balance, p_source_type, p_source_id, p_description)
  RETURNING id INTO v_transaction_id;
  
  RETURN QUERY SELECT v_new_balance, v_transaction_id;
END;
$$;

-- =============================================
-- FUNCTION: update_habit_streak
-- Calculate and update streak on completion
-- =============================================
CREATE OR REPLACE FUNCTION update_habit_streak(
  p_habit_id UUID,
  p_completion_date DATE
)
RETURNS TABLE (
  current_streak INTEGER,
  longest_streak INTEGER,
  streak_bonus INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_last_date DATE;
  v_current INTEGER;
  v_longest INTEGER;
  v_bonus INTEGER := 0;
BEGIN
  SELECT user_id INTO v_user_id FROM habit WHERE id = p_habit_id;
  
  SELECT last_completion_date, hs.current_streak, hs.longest_streak
  INTO v_last_date, v_current, v_longest
  FROM habit_streak hs
  WHERE habit_id = p_habit_id;
  
  IF v_last_date IS NULL OR p_completion_date - v_last_date > 1 THEN
    v_current := 1;
  ELSIF p_completion_date - v_last_date = 1 THEN
    v_current := COALESCE(v_current, 0) + 1;
  ELSE
    v_current := COALESCE(v_current, 1);
  END IF;
  
  v_longest := GREATEST(COALESCE(v_longest, 0), v_current);
  
  IF v_current > 0 AND v_current % 7 = 0 THEN
    v_bonus := v_current / 7 * 5;
  END IF;
  
  INSERT INTO habit_streak (user_id, habit_id, current_streak, longest_streak, last_completion_date, streak_start_date)
  VALUES (v_user_id, p_habit_id, v_current, v_longest, p_completion_date, 
    CASE WHEN v_current = 1 THEN p_completion_date ELSE NULL END)
  ON CONFLICT (habit_id) DO UPDATE SET
    current_streak = v_current,
    longest_streak = v_longest,
    last_completion_date = p_completion_date,
    streak_start_date = CASE WHEN v_current = 1 THEN p_completion_date ELSE habit_streak.streak_start_date END,
    updated_at = NOW();
  
  RETURN QUERY SELECT v_current, v_longest, v_bonus;
END;
$$;

-- =============================================
-- FUNCTION: is_admin
-- Check if user has admin role
-- =============================================
CREATE OR REPLACE FUNCTION is_admin(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_admin_role
    WHERE user_id = p_user_id
    AND (expires_at IS NULL OR expires_at > NOW())
  );
END;
$$;

-- =============================================
-- FUNCTION: get_user_plan
-- Get user's active subscription plan
-- =============================================
CREATE OR REPLACE FUNCTION get_user_plan(p_user_id UUID)
RETURNS TABLE (
  plan_key VARCHAR(50),
  status VARCHAR(20),
  expires_at TIMESTAMPTZ,
  features JSONB,
  limits JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    us.plan_key,
    us.status,
    us.expires_at,
    sp.features,
    sp.limits
  FROM user_subscription us
  JOIN subscription_plan sp ON sp.key = us.plan_key
  WHERE us.user_id = p_user_id
  AND us.status = 'active'
  AND us.expires_at > NOW()
  LIMIT 1;
  
  IF NOT FOUND THEN
    RETURN QUERY
    SELECT 
      'free'::VARCHAR(50),
      'active'::VARCHAR(20),
      NULL::TIMESTAMPTZ,
      '{"ads": true}'::JSONB,
      '{"habits": 12, "focus_sessions": 10}'::JSONB;
  END IF;
END;
$$;

-- =============================================
-- FUNCTION: award_achievement
-- Award achievement with rewards
-- =============================================
CREATE OR REPLACE FUNCTION award_achievement(
  p_user_id UUID,
  p_achievement_key VARCHAR(100)
)
RETURNS TABLE (
  awarded BOOLEAN,
  already_had BOOLEAN,
  xp_reward INTEGER,
  coin_reward INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_xp INTEGER;
  v_coins INTEGER;
  v_already_had BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM user_achievement
    WHERE user_id = p_user_id AND achievement_key = p_achievement_key
  ) INTO v_already_had;
  
  IF v_already_had THEN
    RETURN QUERY SELECT false, true, 0, 0;
    RETURN;
  END IF;
  
  SELECT ad.xp_reward, ad.coin_reward INTO v_xp, v_coins
  FROM achievement_definition ad
  WHERE ad.key = p_achievement_key AND ad.is_active = true;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, false, 0, 0;
    RETURN;
  END IF;
  
  INSERT INTO user_achievement (user_id, achievement_key)
  VALUES (p_user_id, p_achievement_key);
  
  IF v_xp > 0 THEN
    PERFORM add_reward(p_user_id, 'xp', v_xp, 'achievement', NULL, 'Achievement: ' || p_achievement_key);
  END IF;
  
  IF v_coins > 0 THEN
    PERFORM add_reward(p_user_id, 'coins', v_coins, 'achievement', NULL, 'Achievement: ' || p_achievement_key);
  END IF;
  
  RETURN QUERY SELECT true, false, v_xp, v_coins;
END;
$$;

-- =============================================
-- FUNCTION: complete_habit
-- Complete habit and award rewards
-- =============================================
CREATE OR REPLACE FUNCTION complete_habit(
  p_user_id UUID,
  p_habit_id UUID,
  p_completion_date DATE,
  p_value INTEGER DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_source VARCHAR(20) DEFAULT 'manual',
  p_focus_session_id UUID DEFAULT NULL
)
RETURNS TABLE (
  completion_id UUID,
  xp_earned INTEGER,
  coins_earned INTEGER,
  streak_bonus INTEGER,
  current_streak INTEGER,
  longest_streak INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_completion_id UUID;
  v_habit_xp INTEGER;
  v_xp INTEGER;
  v_coins INTEGER;
  v_streak_bonus INTEGER;
  v_current_streak INTEGER;
  v_longest_streak INTEGER;
BEGIN
  SELECT xp_reward INTO v_habit_xp
  FROM habit
  WHERE id = p_habit_id AND user_id = p_user_id AND is_active = true AND is_deleted = false;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Habit not found or not owned by user';
  END IF;
  
  SELECT us.current_streak, us.longest_streak, us.streak_bonus
  INTO v_current_streak, v_longest_streak, v_streak_bonus
  FROM update_habit_streak(p_habit_id, p_completion_date) us;
  
  v_xp := v_habit_xp + COALESCE(v_streak_bonus, 0);
  v_coins := CASE WHEN v_current_streak >= 7 THEN 1 ELSE 0 END;
  
  INSERT INTO habit_completion (
    user_id, habit_id, completion_date, value, notes, 
    source, focus_session_id, xp_earned, coins_earned, streak_bonus
  )
  VALUES (
    p_user_id, p_habit_id, p_completion_date, p_value, p_notes,
    p_source, p_focus_session_id, v_xp, v_coins, v_streak_bonus
  )
  RETURNING id INTO v_completion_id;
  
  IF v_xp > 0 THEN
    PERFORM add_reward(p_user_id, 'xp', v_xp, 'habit_completion', v_completion_id, NULL);
  END IF;
  
  IF v_coins > 0 THEN
    PERFORM add_reward(p_user_id, 'coins', v_coins, 'habit_completion', v_completion_id, NULL);
  END IF;
  
  RETURN QUERY SELECT v_completion_id, v_xp, v_coins, v_streak_bonus, v_current_streak, v_longest_streak;
END;
$$;

-- =============================================
-- FUNCTION: calculate_level
-- Calculate level from total XP
-- XP_BASE=500, XP_MULTIPLIER=0.1
-- =============================================
CREATE OR REPLACE FUNCTION calculate_level(p_total_xp INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_level INTEGER := 1;
  v_xp_needed INTEGER;
  v_remaining_xp INTEGER := p_total_xp;
  v_xp_base INTEGER := 500;
  v_xp_multiplier NUMERIC := 0.1;
BEGIN
  WHILE v_level < 100 LOOP
    v_xp_needed := FLOOR(v_xp_base * v_level * (1 + v_level * v_xp_multiplier));
    
    IF v_remaining_xp < v_xp_needed THEN
      EXIT;
    END IF;
    
    v_remaining_xp := v_remaining_xp - v_xp_needed;
    v_level := v_level + 1;
  END LOOP;
  
  RETURN v_level;
END;
$$;

-- =============================================
-- FUNCTION: update_user_level
-- Trigger to update level when XP changes
-- =============================================
CREATE OR REPLACE FUNCTION update_user_level()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.level := calculate_level(NEW.total_xp);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_reward_balance_update
  BEFORE UPDATE OF total_xp ON reward_balance
  FOR EACH ROW
  WHEN (OLD.total_xp IS DISTINCT FROM NEW.total_xp)
  EXECUTE FUNCTION update_user_level();

-- =============================================
-- FUNCTION: set_featured_badges
-- Set featured badges atomically
-- =============================================
CREATE OR REPLACE FUNCTION set_featured_badges(
  p_user_id UUID,
  p_badge_keys TEXT[]
)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  achievement_key VARCHAR(100),
  is_featured BOOLEAN,
  display_order INTEGER,
  earned_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF array_length(p_badge_keys, 1) > 3 THEN
    RAISE EXCEPTION 'Maximum 3 featured badges allowed';
  END IF;

  -- Unfeature all current featured badges
  UPDATE user_achievement ua
  SET is_featured = FALSE, display_order = 0
  WHERE ua.user_id = p_user_id AND ua.is_featured = TRUE;

  -- Set new featured badges with display order
  IF p_badge_keys IS NOT NULL AND array_length(p_badge_keys, 1) > 0 THEN
    FOR i IN 1..array_length(p_badge_keys, 1) LOOP
      UPDATE user_achievement ua
      SET is_featured = TRUE, display_order = i
      WHERE ua.user_id = p_user_id AND ua.achievement_key = p_badge_keys[i];
    END LOOP;
  END IF;

  RETURN QUERY
  SELECT ua.id, ua.user_id, ua.achievement_key, ua.is_featured, ua.display_order, ua.earned_at
  FROM user_achievement ua
  WHERE ua.user_id = p_user_id AND ua.is_featured = TRUE
  ORDER BY ua.display_order;
END;
$$;

GRANT EXECUTE ON FUNCTION set_featured_badges(UUID, TEXT[]) TO authenticated;

-- =============================================
-- FUNCTION: get_user_badges
-- Get all badges with progress
-- =============================================
CREATE OR REPLACE FUNCTION get_user_badges(p_user_id UUID)
RETURNS TABLE (
  id UUID,
  name VARCHAR(100),
  description TEXT,
  icon VARCHAR(50),
  rarity VARCHAR(20),
  category VARCHAR(30),
  requirement_type VARCHAR(50),
  requirement_value INTEGER,
  xp_reward INTEGER,
  coin_reward INTEGER,
  ap_reward INTEGER,
  is_time_limited BOOLEAN,
  is_purchasable BOOLEAN,
  coin_price INTEGER,
  sort_order INTEGER,
  is_earned BOOLEAN,
  is_owned BOOLEAN,
  earned_at TIMESTAMPTZ,
  is_featured BOOLEAN,
  progress INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ad.id,
    ad.name::VARCHAR(100),
    ad.description::TEXT,
    COALESCE(ad.icon, '')::VARCHAR(50),
    COALESCE(ad.rarity, 'common')::VARCHAR(20),
    ad.category::VARCHAR(30),
    COALESCE((ad.criteria->>'type')::VARCHAR(50), ad.category::VARCHAR(50)) as requirement_type,
    COALESCE((ad.criteria->>'value')::INTEGER, 0) as requirement_value,
    COALESCE(ad.xp_reward, 0)::INTEGER,
    COALESCE(ad.coin_reward, 0)::INTEGER,
    0::INTEGER as ap_reward,
    false as is_time_limited,
    COALESCE(ad.is_purchasable, false) as is_purchasable,
    COALESCE(ad.coin_price, 0)::INTEGER as coin_price,
    COALESCE(ad.sort_order, 0)::INTEGER,
    CASE WHEN ua.id IS NOT NULL THEN true ELSE false END as is_earned,
    CASE WHEN ua.id IS NOT NULL THEN true ELSE false END as is_owned,
    ua.earned_at,
    COALESCE(ua.is_featured, false) as is_featured,
    CASE 
      WHEN ua.id IS NOT NULL THEN 100
      WHEN ad.category = 'streak' THEN 
        LEAST(100, COALESCE(
          (SELECT GREATEST(MAX(current_streak), 0) * 100 / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, 1), 0)
           FROM habit_streak WHERE habit_streak.user_id = p_user_id), 0
        ))
      WHEN ad.category = 'level' THEN 
        LEAST(100, COALESCE(
          (SELECT COALESCE(level, 1) * 100 / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, 1), 0)
           FROM reward_balance WHERE reward_balance.user_id = p_user_id), 0
        ))
      WHEN ad.category = 'completion' THEN 
        LEAST(100, COALESCE(
          (SELECT COUNT(*) * 100 / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, 1), 0)
           FROM habit_completion WHERE habit_completion.user_id = p_user_id), 0
        ))
      WHEN ad.category = 'social' THEN 
        LEAST(100, COALESCE(
          (SELECT COUNT(*) * 100 / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, 1), 0)
           FROM friendship WHERE friendship.user_id = p_user_id AND status = 'accepted'), 0
        ))
      WHEN ad.category = 'focus' THEN 
        LEAST(100, COALESCE(
          (SELECT COUNT(*) * 100 / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, 1), 0)
           FROM focus_session WHERE focus_session.user_id = p_user_id AND status = 'completed'), 0
        ))
      ELSE 0
    END::INTEGER as progress
  FROM achievement_definition ad
  LEFT JOIN user_achievement ua ON ad.key = ua.achievement_key AND ua.user_id = p_user_id
  WHERE ad.is_active = true
  ORDER BY 
    CASE ad.rarity 
      WHEN 'legendary' THEN 1 
      WHEN 'epic' THEN 2 
      WHEN 'rare' THEN 3 
      ELSE 4 
    END,
    COALESCE(ad.sort_order, 999),
    ad.name;
END;
$$;

GRANT EXECUTE ON FUNCTION get_user_badges(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_badges(UUID) TO service_role;

-- =============================================
-- FUNCTION: handle_new_user
-- Auto-create user records on signup
-- =============================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_display_name TEXT;
  v_username TEXT;
  v_avatar_url TEXT;
BEGIN
  -- Get display name from email
  v_display_name := split_part(NEW.email, '@', 1);
  
  -- Generate username
  v_username := LOWER(REGEXP_REPLACE(v_display_name, '[^a-zA-Z0-9]', '', 'g'));
  v_username := SUBSTRING(v_username FROM 1 FOR 15) || FLOOR(RANDOM() * 9999)::TEXT;
  
  -- DiceBear avatar
  v_avatar_url := 'https://api.dicebear.com/7.x/avataaars/svg?seed=' || NEW.id::TEXT;
  
  -- Create user record
  INSERT INTO "user" (id, email, created_at, updated_at)
  VALUES (NEW.id, NEW.email, NOW(), NOW())
  ON CONFLICT (id) DO NOTHING;
  
  -- Create profile
  INSERT INTO user_profile (
    user_id, username, display_name, avatar_url, avatar_config,
    show_on_leaderboard, is_public, created_at, updated_at
  )
  VALUES (
    NEW.id, v_username, v_display_name, v_avatar_url,
    jsonb_build_object('style', 'avataaars', 'seed', NEW.id::TEXT),
    true, true, NOW(), NOW()
  )
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Create settings
  INSERT INTO user_setting (user_id, created_at, updated_at)
  VALUES (NEW.id, NOW(), NOW())
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Create reward balance with 100 starting coins
  INSERT INTO reward_balance (user_id, xp, total_xp, coins, gems, level, created_at, updated_at)
  VALUES (NEW.id, 0, 0, 100, 0, 1, NOW(), NOW())
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user error for %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- Create trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- =============================================
-- ADMIN HELPER FUNCTIONS
-- =============================================

-- Function to get all public tables
CREATE OR REPLACE FUNCTION get_all_tables()
RETURNS TABLE(table_name text)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT t.tablename::text
  FROM pg_tables t
  WHERE t.schemaname = 'public'
  ORDER BY t.tablename;
END;
$$;

-- Function to get table row counts
CREATE OR REPLACE FUNCTION get_table_stats()
RETURNS TABLE(
  table_name text,
  row_count bigint,
  table_size text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    t.tablename::text,
    (SELECT COUNT(*) FROM pg_class c WHERE c.relname = t.tablename)::bigint,
    pg_size_pretty(pg_total_relation_size(quote_ident(t.tablename)))::text
  FROM pg_tables t
  WHERE t.schemaname = 'public'
  ORDER BY t.tablename;
END;
$$;

GRANT EXECUTE ON FUNCTION get_all_tables() TO authenticated;
GRANT EXECUTE ON FUNCTION get_table_stats() TO authenticated;

-- =============================================
-- RATE LIMITING FUNCTION
-- =============================================
CREATE OR REPLACE FUNCTION check_rate_limit(
  p_key TEXT,
  p_window_ms BIGINT,
  p_max_requests INTEGER,
  p_now BIGINT
)
RETURNS TABLE (
  allowed BOOLEAN,
  remaining INTEGER,
  reset_time BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_window_start BIGINT;
  v_count INTEGER;
  v_reset_time BIGINT;
BEGIN
  v_window_start := p_now - p_window_ms;
  
  SELECT rl.count, rl.window_start + rl.window_ms INTO v_count, v_reset_time
  FROM rate_limit_bucket rl
  WHERE rl.key = p_key
  FOR UPDATE;
  
  IF NOT FOUND THEN
    INSERT INTO rate_limit_bucket (key, count, window_start, window_ms, updated_at, expires_at)
    VALUES (p_key, 1, p_now, p_window_ms, NOW(), NOW() + INTERVAL '1 day')
    ON CONFLICT (key) DO UPDATE SET
      count = CASE 
        WHEN rate_limit_bucket.window_start < v_window_start THEN 1
        ELSE rate_limit_bucket.count + 1
      END,
      window_start = CASE 
        WHEN rate_limit_bucket.window_start < v_window_start THEN p_now
        ELSE rate_limit_bucket.window_start
      END,
      window_ms = p_window_ms,
      updated_at = NOW(),
      expires_at = NOW() + INTERVAL '1 day'
    RETURNING rate_limit_bucket.count, rate_limit_bucket.window_start + rate_limit_bucket.window_ms INTO v_count, v_reset_time;
  ELSE
    IF v_reset_time < p_now THEN
      UPDATE rate_limit_bucket SET
        count = 1,
        window_start = p_now,
        window_ms = p_window_ms,
        updated_at = NOW(),
        expires_at = NOW() + INTERVAL '1 day'
      WHERE key = p_key;
      
      v_count := 1;
      v_reset_time := p_now + p_window_ms;
    ELSE
      UPDATE rate_limit_bucket SET
        count = count + 1,
        updated_at = NOW()
      WHERE key = p_key
      RETURNING rate_limit_bucket.count INTO v_count;
    END IF;
  END IF;
  
  RETURN QUERY SELECT 
    v_count <= p_max_requests AS allowed,
    GREATEST(0, p_max_requests - v_count) AS remaining,
    v_reset_time AS reset_time;
END;
$$;

GRANT EXECUTE ON FUNCTION check_rate_limit TO authenticated;
GRANT EXECUTE ON FUNCTION check_rate_limit TO anon;
GRANT EXECUTE ON FUNCTION check_rate_limit TO service_role;

-- Cleanup function for expired rate limit entries
CREATE OR REPLACE FUNCTION cleanup_rate_limits()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  DELETE FROM rate_limit_bucket
  WHERE expires_at < NOW();
  
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

GRANT EXECUTE ON FUNCTION cleanup_rate_limits TO service_role;

COMMENT ON FUNCTION add_reward IS 'Add reward transaction and update balance atomically';
COMMENT ON FUNCTION update_habit_streak IS 'Calculate and update streak on completion';
COMMENT ON FUNCTION is_admin IS 'Check if user has admin role';
COMMENT ON FUNCTION get_user_plan IS 'Get user active subscription plan';
COMMENT ON FUNCTION award_achievement IS 'Award achievement with rewards';
COMMENT ON FUNCTION complete_habit IS 'Complete habit and award rewards';
COMMENT ON FUNCTION calculate_level IS 'Calculate level from total XP';
COMMENT ON FUNCTION handle_new_user IS 'Auto-create user records on signup';
COMMENT ON FUNCTION check_rate_limit IS 'Atomic rate limit check';
