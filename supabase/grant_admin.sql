-- ============================================
-- Grant Super Admin Access by Email
-- ============================================
-- Usage: Replace 'user@example.com' with the actual email
-- Run this in Supabase SQL Editor
-- ============================================

-- Step 1: First ensure the super_admin role exists
INSERT INTO admin_role (key, name, description, permissions)
VALUES (
    'super_admin',
    'Super Admin',
    'Full access to all admin features',
    '["all", "users", "content", "settings", "billing", "system"]'::jsonb
)
ON CONFLICT (key) DO NOTHING;

-- Step 2: Grant admin access to user by email
-- CHANGE THIS EMAIL ↓↓↓
DO $$
DECLARE
    target_email TEXT := 'kamleshgchoudhary007@gmail.com';  -- <-- CHANGE THIS EMAIL
    target_user_id UUID;
BEGIN
    -- Get user ID from auth.users
    SELECT id INTO target_user_id
    FROM auth.users
    WHERE email = target_email;

    IF target_user_id IS NULL THEN
        RAISE EXCEPTION 'User with email % not found', target_email;
    END IF;

    -- Insert admin role assignment
    INSERT INTO user_admin_role (user_id, role_key, granted_at)
    VALUES (target_user_id, 'super_admin', NOW())
    ON CONFLICT (user_id, role_key) DO NOTHING;

    RAISE NOTICE 'Successfully granted super_admin access to %', target_email;
END $$;

-- Step 3: Verify the admin was created
SELECT 
    u.email,
    uar.role_key,
    ar.name as role_name,
    ar.permissions,
    uar.granted_at
FROM user_admin_role uar
JOIN auth.users u ON u.id = uar.user_id
JOIN admin_role ar ON ar.key = uar.role_key
ORDER BY uar.granted_at DESC
LIMIT 5;
