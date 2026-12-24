# Habitos — Database Schema V4

Clean, performance-first, consolidated schema. On a new, empty database run
`node --env-file=.env.local scripts/setup-database.mjs`. It applies every file in
order except `027` (old self-hosted Studio only) and refuses a database that
already has tables. This is the only migration lineage; `supabase/self-hosted/`
no longer exists, its five real migrations were folded in here (see
[Consolidation](#consolidation-what-moved-where)).

> ⚠️ `000_reset.sql` **drops the entire `public` schema**. Only run on a DB you
> intend to reset permanently.

**`000` now creates the roles it grants to.** It creates `anon`,
`authenticated` and `service_role` before the first `GRANT`, plus the `auth`
schema, `auth.users` and `auth.uid()`. There is no manual pre-step any more: the
lineage runs on a bare PostgreSQL instance as well as on Supabase, where the
idempotent blocks adopt the platform's existing objects instead of fighting them.

## Run order

| File | Domain |
|------|--------|
| 000_reset | **Prerequisites** (`anon`/`authenticated`/`service_role` roles, `auth` schema, `auth.users`, `auth.uid()`/`role()`/`email()`) **+** drop & recreate public schema |
| 001_extensions | Extensions + `update_updated_at_column()` |
| 002_identity | user, user_profile, user_setting (notif prefs JSONB) |
| 003_rewards | balance, ledger, achievements (rarity incl. mythic) |
| 004_habits | habit, completion, streak, streak_history (unique) |
| 005_focus | focus_session |
| 006_journal | journal_entry |
| 007_shop | shop_item, user_inventory, shop_transaction, icon_pack_content |
| 008_social | friendship |
| 009_billing | plans, subscription, orders (coupon), transactions |
| 010_notifications | notification, push, templates, queue, log, email |
| 011_admin | roles, feature_flag, **app_config**, tags, segments |
| 012_audit | audit_log, deletion_request, api_logs, security |
| 013_marketing | announcement, coupon, campaign, newsletter, tracking |
| 014_support | feature_request, contact, cron, status page |
| 015_api_keys | api_key, usage_log |
| 016_tasks | task |
| 017_blog | blog_* |
| 018_two_factor | user_two_factor (+log) |
| 019_functions | RPCs + `get_dashboard` / `get_profile_full` aggregators |
| 020_views | `mv_leaderboard` materialized view + refresh |
| 021_seed | roles, plans, achievements, shop, status, config |
| 022_grants | **table/sequence/function grants to anon/authenticated/service_role** (required — the schema reset wipes default privileges; without this you get error 42501) |
| 023_interview_prep | interview prep content tables |
| 024_auth_sessions | self-hosted auth: `dhos_app` role guard, `auth.users` password/lockout columns, `auth.session`, `auth.verification_token`, `auth.prune_expired()` |
| 025_auth_google | Google sign-in: `auth.users.google_sub` + partial unique index, `password_algorithm` accepts NULL |
| 026_functions_restored | the 16 `.rpc()` functions no earlier migration created — 4 ported from `migrations-v3/`, 12 reconstructed from their call sites — plus `EXECUTE` grants to `dhos_app` |
| 028_rate_limit_bucket | login and signup attempt limits, read by `src/lib/middleware/rate-limit.ts` |

`022_grants` is no longer literally last, but it does not need to be: it grants on
`public`, and 023–026 create objects in `public` (023) and `auth` (024–026) with
their own grants. 023 is covered by the `ALTER DEFAULT PRIVILEGES` in 022.

## Consolidation: what moved where

`supabase/self-hosted/` held a parallel lineage of five migrations plus fifteen
hand-run diagnostic scripts. The diagnostics are deleted; the migrations are here:

| Was | Now | Why |
|---|---|---|
| `000_supabase_compat.sql` | **merged into `000_reset.sql`** | Fixes a real ordering bug. `000_reset` ran `GRANT ALL ON SCHEMA public TO anon, authenticated, service_role` while nothing in v4 created those roles, so on a fresh Postgres it failed at line 13 with `role "anon" does not exist`. Keeping the prerequisites in a separate file that had to be remembered first was the bug. |
| `004_fix_update_habit_streak_atomic.sql` | **merged into `019_functions.sql`** | True duplicate — it redefined `update_habit_streak_atomic`, which 019 already defines. The fix (alias `habit_streak` as `hs`, qualify the three columns, pin `search_path`) is applied in place at 019, so the lineage holds exactly one definition. |
| `001_auth.sql` | `024_auth_sessions.sql` | No overlap; new numbered migration. |
| `002_oauth.sql` | `025_auth_google.sql` | No overlap; new numbered migration. |
| `003_functions.sql` | `026_functions_restored.sql` | All 16 function names checked against 019 first — none is defined twice, so this is a genuine addition rather than a redefinition. All `PROVENANCE` comments preserved; they are the only record of which functions were reconstructed rather than ported. |

### The `update_habit_streak_atomic` bug, in one line

`RETURNS TABLE(..., longest_streak, ...)` makes `longest_streak` a plpgsql
variable, and the body selected an unqualified `longest_streak` from
`habit_streak` — ambiguous under the default `plpgsql.variable_conflict = error`,
so every call aborted. It was invisible because the database had no habit rows to
exercise it. Both callers hit it: `habit-service.ts` on each completion, and
`complete_habit()`.

### `dhos_app`

019, 024 and 026 grant to `dhos_app`, the role the application connects as, so
`000` creates it alongside the three Supabase roles — `NOLOGIN` and
**only if absent**. On the server the real role is created by
`deploy/self-hosted-db/enable-public-access.sh` with `LOGIN`, `BYPASSRLS` and a
password generated on the box. Because `000` never `ALTER`s an existing role, the
live role's attributes are untouched and no credential enters this repo.

## What changed vs V3
- **Removed tables:** `system_setting` (→ `app_config`), `user_purchase`
  (→ `user_inventory`), `user_notification_setting` (→ `user_setting.notifications`),
  `rate_limit_bucket` (→ edge), `habit_template` + onboarding columns (features removed),
  `api_playground_*` (feature removed), `leaderboard_snapshot` (→ `mv_leaderboard`).
- **Fixes:** rarity CHECK includes `uncommon`/`mythic`; `streak_history` unique
  constraint; `campaign.created_by` → `"user"`.
- **Performance:** `get_dashboard()` / `get_profile_full()` aggregators (1 call per
  page); `mv_leaderboard` materialized view; denormalized counters kept.

## Post-reset checklist (test before relying on it)
1. Sign up a new user → confirms `handle_new_user` (user/profile/setting/balance).
2. Create a habit → complete it → check XP/coins/streak.
3. Buy an icon pack → check `user_inventory` + balance deducted.
4. Open leaderboard → run `SELECT refresh_leaderboard();` then query `mv_leaderboard`.

## App-layer follow-ups (small, separate task)
- Rate-limit middleware → edge/Upstash (no DB table).
- Code reading `system_setting` / `user_notification_setting` → read merged location.
- Optionally switch `/api/dashboard` + `/api/profile` to the new RPC aggregators.
