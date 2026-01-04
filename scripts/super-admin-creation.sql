-- Replace 'YOUR_USER_ID' with your actual user ID from auth.users
INSERT INTO user_admin_role (user_id, role, is_active, permissions)
VALUES (
  '69d9d49b-d6a6-4c4e-b702-3d8821165539',  -- Get this from auth.users or user table
  'super_admin',
  true,
  ARRAY['all']
)
ON CONFLICT (user_id) DO UPDATE SET is_active = true;
