-- Fix handle_new_user trigger for V2 schema
-- Run this in Supabase SQL Editor

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Create user record
  INSERT INTO "user" (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  
  -- Create profile
  INSERT INTO user_profile (user_id, display_name, username, timezone, is_public, show_on_leaderboard)
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    split_part(NEW.email, '@', 1),
    'UTC',
    true,
    true
  )
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Create settings
  INSERT INTO user_setting (user_id, theme, language, notifications_enabled)
  VALUES (NEW.id, 'system', 'en', true)
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Create reward balance with welcome bonus
  INSERT INTO reward_balance (user_id, xp, total_xp, coins, gems, level, version)
  VALUES (NEW.id, 0, 0, 100, 0, 1, 1)
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log error but don't fail signup
  RAISE WARNING 'handle_new_user failed for %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;

-- Recreate trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
