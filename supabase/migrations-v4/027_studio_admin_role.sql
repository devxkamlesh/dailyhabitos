-- 027_studio_admin_role.sql
--
-- Creates the `supabase_admin` role that Supabase Studio requires.
--
-- WHY THIS EXISTS
--
-- Studio does not read a role name from configuration. For every request it
-- builds a connection string for postgres-meta with `supabase_admin` hardcoded,
-- which overrides meta's own PG_META_DB_USER. Upstream's self-host stack never
-- notices, because it pairs Studio with the `supabase/postgres` image where
-- `supabase_admin` is a built-in superuser.
--
-- This deployment runs plain `postgres:17-alpine`, which has no such role, so
-- every Studio panel failed with:
--
--   FATAL: no pg_hba.conf entry for host "172.21.0.3",
--          user "supabase_admin", database "dailyhabitos", no encryption
--
-- Setting POSTGRES_USER on the Studio container does not help; it is ignored.
-- The only options were to create the role or to abandon Studio.
--
-- WHY IT IS A SUPERUSER
--
-- Studio reads pg_catalog, pg_authid, RLS policy definitions, function bodies,
-- extensions and replication state. Upstream's `supabase_admin` is a superuser
-- for the same reason. Granting a narrower set would break panels one at a time
-- as they are opened, with errors that look like Studio bugs.
--
-- HOW IT IS CONTAINED
--
-- pg_hba.conf admits this role from 127.0.0.1/32 and 172.16.0.0/12 only - the
-- Docker bridge - exactly like `postgres`, and deliberately never from
-- 0.0.0.0/0. Compare `dhos_app`, which is the only role reachable over the
-- public 5433 port and is not a superuser. So this role adds no new internet
-- reachable surface: to use it an attacker must already be executing code on
-- the host, at which point `postgres` was available anyway.
--
-- THE PASSWORD IS NOT IN THIS FILE
--
-- It has to match POSTGRES_PASSWORD, which Studio sends. That value lives in
-- /home/ubuntu/dailyhabitos-db/.env (mode 600) on the server and must not enter
-- version control, so this migration creates the role without a password and
-- leaves it unable to log in. Set it afterwards with
-- deploy/self-hosted-db/set-studio-admin-password.sql, which takes the value as
-- a psql variable. See deploy/self-hosted-db/README.md.
--
-- Until that runs, Studio will report authentication failures rather than the
-- pg_hba error above. That is the intended intermediate state: a role that
-- exists but cannot yet be used.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'supabase_admin') THEN
    -- No PASSWORD clause on purpose: see the note above. LOGIN without a
    -- password cannot authenticate under scram-sha-256, so the role is inert
    -- until the password is set out of band.
    CREATE ROLE supabase_admin WITH LOGIN SUPERUSER CREATEDB CREATEROLE;
    RAISE NOTICE 'created role supabase_admin (no password yet)';
  ELSE
    RAISE NOTICE 'role supabase_admin already exists, left alone';
  END IF;
END
$$;

COMMENT ON ROLE supabase_admin IS
  'Supabase Studio / postgres-meta only. Studio hardcodes this role name. '
  'Restricted to the Docker bridge by pg_hba.conf - never expose it on 5433. '
  'Created by migrations-v4/027_studio_admin_role.sql.';
