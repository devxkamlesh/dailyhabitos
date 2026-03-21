-- =============================================
-- Daily Habit OS - Database Schema V3
-- Migration: 027_fix_notification_settings.sql
-- Description: Fix notification settings creation for new users
-- Version: 3.0.0
-- Date: January 23, 2026
-- =============================================

-- =============================================
-- PART 1: Update handle_new_user() Function
-- =============================================
-- Add user_notification_setting creation to new user signup flow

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
  
  -- Create notification settings (NEW - FIX FOR EMAIL SYSTEM)
  INSERT INTO user_notification_setting (
    user_id,
    push_enabled,
    email_enabled,
    quiet_hours_enabled,
    quiet_hours_start,
    quiet_hours_end,
    timezone,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    true,  -- Enable push notifications by default
    true,  -- Enable email notifications by default
    false, -- Quiet hours disabled by default
    '22:00',
    '08:00',
    'Asia/Kolkata',
    NOW(),
    NOW()
  )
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

-- =============================================
-- PART 2: Backfill Existing Users
-- =============================================
-- Create notification settings for users who don't have them

INSERT INTO user_notification_setting (
  user_id,
  push_enabled,
  email_enabled,
  quiet_hours_enabled,
  quiet_hours_start,
  quiet_hours_end,
  timezone,
  created_at,
  updated_at
)
SELECT 
  u.id,
  true,  -- Enable push notifications by default
  true,  -- Enable email notifications by default
  false, -- Quiet hours disabled by default
  '22:00',
  '08:00',
  'Asia/Kolkata',
  NOW(),
  NOW()
FROM "user" u
LEFT JOIN user_notification_setting uns ON u.id = uns.user_id
WHERE uns.id IS NULL
ON CONFLICT (user_id) DO NOTHING;

-- =============================================
-- VERIFICATION QUERIES
-- =============================================
-- Run these to verify the migration worked:

-- Check total users vs users with notification settings
-- SELECT 
--   (SELECT COUNT(*) FROM "user") as total_users,
--   (SELECT COUNT(*) FROM user_notification_setting) as users_with_settings;

-- Find any users still missing notification settings
-- SELECT u.id, u.email, u.created_at
-- FROM "user" u
-- LEFT JOIN user_notification_setting uns ON u.id = uns.user_id
-- WHERE uns.id IS NULL;

-- =============================================
-- COMMENTS
-- =============================================
COMMENT ON FUNCTION handle_new_user IS 'Auto-create user records on signup (includes notification settings)';
