-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 024_auth_sessions.sql
--
-- Self-hosted authentication. Replaces Supabase Auth.
--
-- Was supabase/self-hosted/001_auth.sql. The `auth` schema and `auth.users` it
-- extends are created in 000_reset.sql, and the session table references
-- auth.users, so this must run after 000 - which the 024 position guarantees.
--
-- Design: opaque server-side sessions, not JWTs. The cookie carries a random
-- token; only its SHA-256 is stored. Revocation is therefore a single DELETE,
-- and a leaked database dump cannot be replayed as live sessions without also
-- leaking SESSION_SECRET from the environment.
-- =============================================

-- The GRANTs at the bottom target dhos_app, the role the application connects as.
-- It is created by the idempotent role block in 000_reset.sql - NOLOGIN there, with
-- its real LOGIN/BYPASSRLS/password set on the server by
-- deploy/self-hosted-db/enable-public-access.sh, so no credential is in this repo.

-- ---------------------------------------------
-- auth.users: columns Supabase provided that we now own
-- ---------------------------------------------
-- Present in 000_reset.sql, added here defensively so this file can run
-- against a database created before those columns existed.
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS encrypted_password TEXT;
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS email_confirmed_at TIMESTAMPTZ;
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS last_sign_in_at TIMESTAMPTZ;

-- Tracks which algorithm hashed the password, so legacy bcrypt hashes imported
-- from Supabase can be verified and transparently upgraded on next login
-- instead of forcing a password reset on every existing user.
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS password_algorithm VARCHAR(10) DEFAULT 'scrypt'
  CHECK (password_algorithm IN ('scrypt', 'bcrypt'));

-- Brute-force accounting, per account rather than only per IP: an attacker
-- spraying one account from many addresses is the case IP limits miss.
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS failed_login_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ;

COMMENT ON COLUMN auth.users.encrypted_password IS 'scrypt or legacy bcrypt hash; never plaintext or reversible';
COMMENT ON COLUMN auth.users.password_algorithm IS 'Which verifier to use; bcrypt rows are re-hashed to scrypt on next successful login';

-- ---------------------------------------------
-- auth.session
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS auth.session (
  -- sha256(random token + SESSION_SECRET), hex. The raw token only ever exists
  -- in the user's cookie.
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  -- Diagnostics for the "active sessions" screen. Truncated by the app.
  user_agent TEXT,
  ip_address TEXT
);

CREATE INDEX IF NOT EXISTS idx_auth_session_user ON auth.session(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_session_expires ON auth.session(expires_at);

COMMENT ON TABLE auth.session IS 'Opaque server-side sessions; id is a salted hash of the cookie token';

-- ---------------------------------------------
-- auth.verification_token
-- ---------------------------------------------
-- Single-use, expiring tokens for email confirmation and password reset. Same
-- rule as sessions: only the hash is stored.
CREATE TABLE IF NOT EXISTS auth.verification_token (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  purpose VARCHAR(20) NOT NULL CHECK (purpose IN ('email_verify', 'password_reset')),
  expires_at TIMESTAMPTZ NOT NULL,
  -- Set when redeemed. A used token must never be redeemable twice.
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auth_verification_user
  ON auth.verification_token(user_id, purpose) WHERE consumed_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_verification_expires
  ON auth.verification_token(expires_at);

COMMENT ON TABLE auth.verification_token IS 'Single-use email confirmation and password reset tokens (hashed)';

-- ---------------------------------------------
-- Housekeeping
-- ---------------------------------------------
-- Called opportunistically by the app rather than on a schedule, so there is no
-- cron dependency for correctness: expired rows are already rejected on read.
CREATE OR REPLACE FUNCTION auth.prune_expired()
RETURNS void
LANGUAGE sql
AS $$
  DELETE FROM auth.session WHERE expires_at < NOW();
  DELETE FROM auth.verification_token WHERE expires_at < NOW();
$$;

GRANT USAGE ON SCHEMA auth TO dhos_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON auth.users, auth.session, auth.verification_token TO dhos_app;
GRANT EXECUTE ON FUNCTION auth.prune_expired() TO dhos_app;
