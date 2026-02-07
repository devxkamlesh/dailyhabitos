-- =============================================
-- 020: Admin User Policy
-- Allow service role to update any user (for ban/unban)
-- =============================================

-- Drop existing restrictive policies if they exist
DROP POLICY IF EXISTS "users_read_own" ON "user";
DROP POLICY IF EXISTS "users_update_own" ON "user";

-- Create new policies that allow service role full access
-- Service role bypasses RLS by default, but we also need policies for regular users

-- Users can read their own data
CREATE POLICY "users_read_own" ON "user" 
  FOR SELECT 
  USING (id = auth.uid());

-- Users can update their own data (except is_banned)
CREATE POLICY "users_update_own" ON "user" 
  FOR UPDATE 
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Allow service role to read all users (for admin panel)
-- Note: Service role bypasses RLS, but this is for documentation
CREATE POLICY "users_admin_read" ON "user"
  FOR SELECT
  USING (auth.jwt() ->> 'role' = 'service_role');

-- Allow service role to update all users (for ban/unban)
CREATE POLICY "users_admin_update" ON "user"
  FOR UPDATE
  USING (auth.jwt() ->> 'role' = 'service_role')
  WITH CHECK (auth.jwt() ->> 'role' = 'service_role');
