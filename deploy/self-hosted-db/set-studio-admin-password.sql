-- Sets the password for the `supabase_admin` role that Supabase Studio uses.
--
-- Kept separate from migration 027 so the secret never enters version control.
-- The value must equal POSTGRES_PASSWORD from /home/ubuntu/dailyhabitos-db/.env,
-- because that is what Studio sends.
--
-- Run it with the password passed in as a psql variable, so the literal never
-- appears in a shell history, a chat log, or this file:
--
--   ssh vps-1
--   cd ~/dailyhabitos-db
--   set -a; . ./.env; set +a
--   sudo docker exec -i -e PW="$POSTGRES_PASSWORD" dailyhabitos-postgres \
--     psql -U postgres -d dailyhabitos -v ON_ERROR_STOP=1 \
--     -v pw="$PW" -f - < /tmp/set-studio-admin-password.sql
--
-- :'pw' is quoted by psql itself, so an awkward character in the password
-- cannot break out of the string or be misread as SQL.

\set ON_ERROR_STOP on

ALTER ROLE supabase_admin WITH PASSWORD :'pw';

-- Prove the role is usable without printing the password: rolpassword is
-- readable only by a superuser and shows the SCRAM verifier, not the secret.
SELECT
  rolname,
  rolsuper,
  rolcanlogin,
  left(rolpassword, 14) || '...' AS password_verifier
FROM pg_authid
WHERE rolname = 'supabase_admin';
