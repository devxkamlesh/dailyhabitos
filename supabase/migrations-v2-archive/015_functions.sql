-- =============================================
-- 015: Database Functions
-- Core functions for rewards, streaks, user creation, level calculation
-- =============================================

-- Function: Add reward transaction and update balance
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

-- Function: Update habit streak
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

-- Function: Check if user has admin role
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

-- Function: Get user's active plan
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

-- Function: Award achievement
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

-- Function: Complete habit and award rewards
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
-- User Creation Trigger (DiceBear avatars for all users)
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
  -- Get display name from email (ignore OAuth profile data)
  v_display_name := split_part(NEW.email, '@', 1);
  
  -- Generate username (alphanumeric only, max 15 chars + random suffix for uniqueness)
  v_username := LOWER(REGEXP_REPLACE(v_display_name, '[^a-zA-Z0-9]', '', 'g'));
  v_username := SUBSTRING(v_username FROM 1 FOR 15) || FLOOR(RANDOM() * 9999)::TEXT;
  
  -- Always use DiceBear avatar (consistent for all users)
  v_avatar_url := 'https://api.dicebear.com/7.x/avataaars/svg?seed=' || NEW.id::TEXT;
  
  -- Create user record
  INSERT INTO "user" (id, email, created_at, updated_at)
  VALUES (NEW.id, NEW.email, NOW(), NOW())
  ON CONFLICT (id) DO NOTHING;
  
  -- Create profile with DiceBear avatar
  INSERT INTO user_profile (
    user_id, 
    username, 
    display_name, 
    avatar_url,
    avatar_config,
    show_on_leaderboard,
    is_public,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id, 
    v_username, 
    v_display_name, 
    v_avatar_url,
    jsonb_build_object('style', 'avataaars', 'seed', NEW.id::TEXT),
    true,
    true,
    NOW(),
    NOW()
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
-- Level Calculation (XP_BASE=500, XP_MULTIPLIER=0.1)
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
  -- Formula: XP_BASE * level * (1 + level * XP_MULTIPLIER)
  -- Level 1->2: 500 * 1 * (1 + 1 * 0.1) = 550 XP
  -- Level 2->3: 500 * 2 * (1 + 2 * 0.1) = 1200 XP
  -- Level 3->4: 500 * 3 * (1 + 3 * 0.1) = 1950 XP
  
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

-- Trigger: Update level when XP changes
CREATE OR REPLACE FUNCTION update_user_level()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.level := calculate_level(NEW.total_xp);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_reward_balance_update ON reward_balance;
CREATE TRIGGER on_reward_balance_update
  BEFORE UPDATE OF total_xp ON reward_balance
  FOR EACH ROW
  WHEN (OLD.total_xp IS DISTINCT FROM NEW.total_xp)
  EXECUTE FUNCTION update_user_level();

-- =============================================
-- Recalculate all existing user levels
-- =============================================
UPDATE reward_balance SET level = calculate_level(total_xp);
