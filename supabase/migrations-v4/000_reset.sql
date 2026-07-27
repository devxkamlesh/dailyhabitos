-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 000_reset.sql
-- Purpose: PREREQUISITES + CLEAN RESET.
--          Creates the Supabase-compatible objects the rest of the lineage
--          depends on (roles, `auth` schema, auth.users, auth.uid()), and drops
--          and recreates the `public` schema.
-- Version: 4.0.0
--
-- ⚠️  DESTRUCTIVE: removes ALL data and objects in `public`.
-- Only run this on a database you intend to reset permanently.
-- Run order: 000 -> 026.
--
-- WHY THE PREREQUISITES LIVE HERE
--   These were previously in supabase/self-hosted/000_supabase_compat.sql, a
--   separate file that had to be run first by hand. That was an ordering trap:
--   the reset below runs `GRANT ALL ON SCHEMA public TO anon, authenticated,
--   service_role` while nothing in migrations-v4 ever created those roles, so on
--   a plain PostgreSQL instance 000 failed at the first GRANT with
--   `role "anon" does not exist`. Folding the two files together makes the
--   lineage self-contained: 000 -> 026 now runs on a bare Postgres with no
--   manual pre-step.
--
--   What the rest of the migrations assume exists, and why each is needed:
--     * roles `anon`, `authenticated`, `service_role`  -> every GRANT in 000/022
--     * schema `auth` + table `auth.users`             -> "user".id FK in 002,
--                                                         on_auth_user_created
--                                                         trigger in 019
--     * function `auth.uid()`                          -> 60+ RLS policies
--
--   On a Supabase-hosted database these objects already exist and are managed by
--   the platform. Every statement in section 1 and section 3 is idempotent
--   (IF NOT EXISTS / CREATE OR REPLACE), so running this file there adopts the
--   existing objects rather than fighting them.
--
--   Ordering inside this file matters: the roles must exist before the grants in
--   section 2, and the `auth` schema is created after the reset because
--   DROP SCHEMA public CASCADE does not touch it.
-- =============================================

-- =============================================
-- 1. ROLES  (must precede the grants in section 2)
-- =============================================
-- Supabase ships these three. NOLOGIN because nothing connects as them
-- directly; the application connects as its own role and RLS is evaluated
-- against auth.uid() (see the caveat at the bottom of this file).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN NOINHERIT BYPASSRLS;
  END IF;

  -- dhos_app is the role the self-hosted application connects as. 019 and 024-026
  -- grant to it, so it has to exist by then.
  --
  -- On the server it is created by deploy/self-hosted-db/enable-public-access.sh
  -- with LOGIN, BYPASSRLS and a 32-character password generated on the box, so no
  -- credential ever enters this repo. This branch exists only so the lineage runs
  -- on a bare cluster: it creates a NOLOGIN, passwordless role that cannot connect
  -- until someone deliberately sets a password on the server. If the role already
  -- exists it is left exactly as it is - no ALTER - so the live role's attributes
  -- are never touched.
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dhos_app') THEN
    CREATE ROLE dhos_app NOLOGIN;
  END IF;
END
$$;

-- =============================================
-- 2. RESET public
-- =============================================
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;

GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO anon;
GRANT ALL ON SCHEMA public TO authenticated;
GRANT ALL ON SCHEMA public TO service_role;

COMMENT ON SCHEMA public IS 'Daily Habit OS V4 schema';

-- =============================================
-- 3. auth SCHEMA
-- =============================================
-- Created after the reset on purpose: DROP SCHEMA public CASCADE above does not
-- touch `auth`, so auth.users and any rows in it survive a re-run of this file.
CREATE SCHEMA IF NOT EXISTS auth;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;

-- pgcrypto lives in public and is dropped by the reset above, so
-- gen_random_uuid() is not available to this section. Install it in the auth
-- schema instead, where it survives, and let 001_extensions install its own
-- copy in public.
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA auth;

-- ---------------------------------------------
-- auth.users
-- ---------------------------------------------
-- Minimal stand-in for Supabase's auth.users. Only `id` and `email` are read by
-- the v4 migrations (handle_new_user derives a username from the email), but the
-- password and confirmation columns are here so a self-hosted auth layer has
-- somewhere to put them without another migration.
-- 024_auth_sessions.sql extends this table with the columns the self-hosted
-- login flow needs (password_algorithm, lockout counters) and 025_auth_google
-- adds google_sub.
CREATE TABLE IF NOT EXISTS auth.users (
  id UUID PRIMARY KEY DEFAULT auth.gen_random_uuid(),
  email VARCHAR(255) NOT NULL,
  -- Never a plaintext or reversible value. Argon2id or scrypt.
  encrypted_password TEXT,
  email_confirmed_at TIMESTAMPTZ,
  last_sign_in_at TIMESTAMPTZ,
  raw_user_meta_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Case-insensitive uniqueness: nobody should be able to register Kamlesh@x
-- when kamlesh@x already exists.
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON auth.users (lower(email));

GRANT ALL ON auth.users TO service_role;
GRANT SELECT ON auth.users TO authenticated;

-- =============================================
-- 4. auth.uid() AND FRIENDS
-- =============================================
-- Supabase derives these from the request's JWT claims. Self-hosted, the
-- application is responsible for stating who it is acting as, per transaction:
--
--   BEGIN;
--   SET LOCAL app.current_user_id = '<uuid>';
--   ... queries ...
--   COMMIT;
--
-- `true` as the second argument to current_setting means "return NULL if unset"
-- rather than raising, so a query outside that pattern fails closed: auth.uid()
-- returns NULL, and every `user_id = auth.uid()` policy matches nothing.
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '')::UUID
$$;

CREATE OR REPLACE FUNCTION auth.role()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('app.current_role', true), ''), 'anon')
$$;

CREATE OR REPLACE FUNCTION auth.email()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT email FROM auth.users WHERE id = auth.uid()
$$;

GRANT EXECUTE ON FUNCTION auth.uid(), auth.role(), auth.email()
  TO anon, authenticated, service_role;

COMMENT ON SCHEMA auth IS 'Supabase-compatible auth objects for self-hosted Daily Habit OS';
COMMENT ON FUNCTION auth.uid() IS 'Reads app.current_user_id; returns NULL when unset so RLS fails closed';

-- =============================================
-- CAVEAT, worth being blunt about
--
-- Creating these objects makes the RLS policies in 002-023 *install*. It does
-- not make them *enforce* anything on its own, for two reasons:
--
--   1. A superuser (and any role with BYPASSRLS) ignores RLS entirely. If the
--      app connects as the postgres superuser, every policy is inert.
--   2. auth.uid() only returns a value if the app sets app.current_user_id on
--      the connection. It will not do that by accident.
--
-- So until the application connects as a non-superuser role AND sets that
-- setting per request, authorisation is entirely application-level. That is the
-- same position the current code is already in, because every service uses the
-- Supabase service-role key, which also bypasses RLS. Worth fixing, but it is
-- not a regression introduced by self-hosting.
-- =============================================
