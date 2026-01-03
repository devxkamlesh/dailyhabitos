	# Row Level Security (RLS) Policies

**Last Updated:** December 25, 2025  
**Database:** PostgreSQL (Supabase → Oracle Cloud)  
**Status:** Documentation of existing RLS policies  

## Overview

Row Level Security (RLS) policies enforce data isolation at the database level, ensuring users can only access their own data regardless of application-level bugs or vulnerabilities.

## RLS Policy Structure

### Policy Types
- **SELECT** - Controls read access
- **INSERT** - Controls create access
- **UPDATE** - Controls modify access
- **DELETE** - Controls remove access

### Policy Expression
```sql
-- Basic user isolation pattern
CREATE POLICY "policy_name" ON table_name
  FOR operation
  TO authenticated
  USING (user_id = auth.uid());
```

## Core Table Policies

### profiles

```sql
-- Users can read their own profile
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid());

-- Profile created on signup (service role)
CREATE POLICY "Service can create profiles"
  ON profiles FOR INSERT
  TO service_role
  WITH CHECK (true);
```

### habits

```sql
-- Users can read their own habits
CREATE POLICY "Users can view own habits"
  ON habits FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can create habits for themselves
CREATE POLICY "Users can create own habits"
  ON habits FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can update their own habits
CREATE POLICY "Users can update own habits"
  ON habits FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- Users can delete their own habits
CREATE POLICY "Users can delete own habits"
  ON habits FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
```

### habit_logs

```sql
-- Users can read their own logs
CREATE POLICY "Users can view own habit logs"
  ON habit_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can create logs for themselves
CREATE POLICY "Users can create own habit logs"
  ON habit_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can update their own logs
CREATE POLICY "Users can update own habit logs"
  ON habit_logs FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- Users can delete their own logs
CREATE POLICY "Users can delete own habit logs"
  ON habit_logs FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
```

### user_rewards

```sql
-- Users can read their own rewards
CREATE POLICY "Users can view own rewards"
  ON user_rewards FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Service role manages rewards (prevents client manipulation)
CREATE POLICY "Service manages rewards"
  ON user_rewards FOR ALL
  TO service_role
  WITH CHECK (true);

-- Users cannot directly modify rewards
-- All reward changes go through API with service role
```

### user_plans

```sql
-- Users can read their own plan
CREATE POLICY "Users can view own plan"
  ON user_plans FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Service role manages plans (payment verification)
CREATE POLICY "Service manages plans"
  ON user_plans FOR ALL
  TO service_role
  WITH CHECK (true);
```

## Social Feature Policies

### friends

```sql
-- Users can see their own friendships
CREATE POLICY "Users can view own friends"
  ON friends FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR friend_id = auth.uid());

-- Users can create friendships
CREATE POLICY "Users can create friendships"
  ON friends FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can remove friendships they're part of
CREATE POLICY "Users can delete own friendships"
  ON friends FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() OR friend_id = auth.uid());
```

### friend_requests

```sql
-- Users can see requests to/from them
CREATE POLICY "Users can view own friend requests"
  ON friend_requests FOR SELECT
  TO authenticated
  USING (from_user_id = auth.uid() OR to_user_id = auth.uid());

-- Users can send requests
CREATE POLICY "Users can send friend requests"
  ON friend_requests FOR INSERT
  TO authenticated
  WITH CHECK (from_user_id = auth.uid());

-- Users can update requests sent to them
CREATE POLICY "Users can respond to friend requests"
  ON friend_requests FOR UPDATE
  TO authenticated
  USING (to_user_id = auth.uid());
```

### blocked_users

```sql
-- Users can see their blocked list
CREATE POLICY "Users can view own blocked users"
  ON blocked_users FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can block others
CREATE POLICY "Users can block users"
  ON blocked_users FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can unblock
CREATE POLICY "Users can unblock users"
  ON blocked_users FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
```

## Shop & Inventory Policies

### shop_items

```sql
-- Anyone can view active shop items
CREATE POLICY "Anyone can view shop items"
  ON shop_items FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Admin only for modifications
CREATE POLICY "Admin manages shop items"
  ON shop_items FOR ALL
  TO service_role
  WITH CHECK (true);
```

### user_purchases

```sql
-- Users can see their own purchases
CREATE POLICY "Users can view own purchases"
  ON user_purchases FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Service role handles purchases
CREATE POLICY "Service manages purchases"
  ON user_purchases FOR INSERT
  TO service_role
  WITH CHECK (true);
```

### user_inventory

```sql
-- Users can see their own inventory
CREATE POLICY "Users can view own inventory"
  ON user_inventory FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can update their inventory (equip items)
CREATE POLICY "Users can update own inventory"
  ON user_inventory FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());
```

## Admin Policies

### admins

```sql
-- Only service role can access admin table
CREATE POLICY "Service role only"
  ON admins FOR ALL
  TO service_role
  WITH CHECK (true);
```

### audit_logs

```sql
-- Admins can view audit logs (via service role)
CREATE POLICY "Service role reads audit logs"
  ON audit_logs FOR SELECT
  TO service_role
  USING (true);

-- Service role creates audit logs
CREATE POLICY "Service role creates audit logs"
  ON audit_logs FOR INSERT
  TO service_role
  WITH CHECK (true);
```

### system_settings

```sql
-- Public settings readable by all
CREATE POLICY "Public settings readable"
  ON system_settings FOR SELECT
  TO authenticated
  USING (is_public = true);

-- Admin manages all settings
CREATE POLICY "Admin manages settings"
  ON system_settings FOR ALL
  TO service_role
  WITH CHECK (true);
```

## Notification Policies

### notifications

```sql
-- Users can see their own notifications
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can update their notifications (mark read)
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- Users can delete their notifications
CREATE POLICY "Users can delete own notifications"
  ON notifications FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Service creates notifications
CREATE POLICY "Service creates notifications"
  ON notifications FOR INSERT
  TO service_role
  WITH CHECK (true);
```

## Focus Session Policies

### focus_sessions

```sql
-- Users can see their own sessions
CREATE POLICY "Users can view own focus sessions"
  ON focus_sessions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can create sessions
CREATE POLICY "Users can create focus sessions"
  ON focus_sessions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can update their sessions
CREATE POLICY "Users can update own focus sessions"
  ON focus_sessions FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());
```

## Leaderboard Policies

### user_rewards (Leaderboard View)

```sql
-- Public leaderboard data (respects privacy)
CREATE POLICY "Leaderboard visible for opted-in users"
  ON user_rewards FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = user_rewards.user_id 
      AND profiles.show_on_leaderboard = true
    )
    OR user_id = auth.uid()
  );
```

## Oracle Cloud Migration

### RLS in Self-Hosted PostgreSQL

When migrating to Oracle Cloud PostgreSQL:

1. **Enable RLS on tables:**
```sql
ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;
```

2. **Create application role:**
```sql
CREATE ROLE app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
```

3. **Set user context in application:**
```sql
-- Set at connection time
SET app.current_user_id = 'user-uuid-here';

-- Use in policies
CREATE POLICY "user_isolation" ON table_name
  USING (user_id = current_setting('app.current_user_id')::uuid);
```

### Service Role Equivalent

```sql
-- Create service role for admin operations
CREATE ROLE service_role SUPERUSER;

-- Application uses service role for admin APIs
-- Regular APIs use app_user role with RLS
```

## Security Considerations

### Policy Best Practices

1. **Default Deny:** Enable RLS with no policies = no access
2. **Explicit Grants:** Only grant necessary permissions
3. **Service Role Bypass:** Use for admin operations only
4. **Audit Logging:** Log policy violations

### Common Vulnerabilities

1. **Missing RLS:** Table without RLS enabled
2. **Overly Permissive:** Policies that allow too much
3. **Service Role Leak:** Exposing service key to client
4. **Policy Bypass:** Application bugs that skip RLS

## Testing RLS Policies

```sql
-- Test as specific user
SET ROLE app_user;
SET app.current_user_id = 'test-user-uuid';

-- Try to access other user's data (should fail)
SELECT * FROM habits WHERE user_id != current_setting('app.current_user_id')::uuid;

-- Reset
RESET ROLE;
```

## Related Documentation

- [[checklist#Database Security]] - Security checklist
- [[vulnerabilities]] - Known vulnerabilities
- [[../01-architecture/database]] - Database schema
- [[../02-infrastructure/oracle-cloud#PostgreSQL]] - Oracle PostgreSQL setup