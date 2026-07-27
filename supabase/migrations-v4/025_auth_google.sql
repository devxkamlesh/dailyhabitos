-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 025_auth_google.sql
--
-- Google sign-in for the self-hosted auth layer.
--
-- Was supabase/self-hosted/002_oauth.sql. Runs after 024_auth_sessions.sql,
-- which adds the password_algorithm column this file widens.
--
-- Accounts can now exist without a password: someone who only ever signs in with
-- Google has encrypted_password IS NULL. verifyPassword() returns false for a null
-- hash, so such an account simply cannot be signed into with a password, which is
-- the behaviour we want rather than a special case in the login route.
-- =============================================

-- Google's `sub` claim: stable per user per OAuth client, and the only identifier
-- safe to key on. Email is NOT safe for this: Google Workspace admins can reassign
-- an address, so matching on email alone would eventually hand one person's
-- account to another.
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS google_sub TEXT;

-- Partial unique index rather than a UNIQUE constraint: every password-only user
-- has google_sub IS NULL, and Postgres would otherwise allow only one such row on
-- some configurations. Partial keeps the uniqueness where it matters.
CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub_idx
  ON auth.users(google_sub) WHERE google_sub IS NOT NULL;

COMMENT ON COLUMN auth.users.google_sub IS 'Google OIDC subject claim; NULL for password-only accounts';

-- Password-only accounts keep 'scrypt'. OAuth-only accounts have no hash to
-- describe, so the column has to accept NULL.
ALTER TABLE auth.users ALTER COLUMN password_algorithm DROP DEFAULT;
ALTER TABLE auth.users ALTER COLUMN password_algorithm SET DEFAULT 'scrypt';

DO $$
BEGIN
  -- Widen the CHECK so an OAuth-only row can carry a NULL algorithm. A NULL
  -- already satisfies a CHECK in Postgres, but this makes the intent explicit and
  -- keeps the constraint definition readable.
  ALTER TABLE auth.users DROP CONSTRAINT IF EXISTS users_password_algorithm_check;
  ALTER TABLE auth.users ADD CONSTRAINT users_password_algorithm_check
    CHECK (password_algorithm IS NULL OR password_algorithm IN ('scrypt', 'bcrypt'));
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;
