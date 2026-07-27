# Supabase removal playbook

Shared rules for every agent working on this migration. All the `dhos-*` agents load
this file, so behaviour stays consistent across parallel workers.

## Goal

Remove Supabase from Daily Habit OS entirely. Authentication already moved to the
self-hosted PostgreSQL 17 on `vps-1`. What remains is the data layer: 1022
`.from(...)` chains across 177 files.

## The central decision: adapter, not rewrite

Do **not** hand-convert `.from(...)` chains into SQL. `src/lib/db/postgrest.ts`
implements a PostgREST-shaped query builder over `node-postgres`, so existing call
sites keep working unchanged. `src/lib/supabase/server.ts` returns that adapter.

This means: **for most files, the only change is the import.** If you find yourself
rewriting query logic, stop and re-read this section.

```ts
// before
import { createClient } from '@/lib/supabase/server'
const supabase = await createClient()

// after — same call, no Supabase underneath
import { createClient } from '@/lib/db/server'
const supabase = await createClient()
```

## What the adapter supports

Measured against real usage, not guessed:

| Category | Supported |
|---|---|
| Verbs | `select` `insert` `update` `upsert` `delete` |
| Filters | `eq` `neq` `gt` `gte` `lt` `lte` `like` `ilike` `is` `in` `or` `not` `contains` `match` `filter` |
| Modifiers | `order` `limit` `range` `single` `maybeSingle` |
| Counting | `select(cols, { count: 'exact' })` |
| Functions | `rpc(name, args)` |

Anything else throws with a message naming the fix. It never silently returns wrong
rows — that is the failure mode this design exists to prevent.

## Four things the adapter deliberately does NOT support

1. **Embedded resource selects.** `select('*, user_profile(*)')` has no join planner
   behind it. There are 18 of these. Replace each with either an explicit SQL query
   via `query()` from `@/lib/db/pg`, or a second lookup plus an in-memory join.
2. **Unfiltered UPDATE or DELETE.** These throw. Every one in this codebase is
   scoped; an unscoped one is a bug that would empty a table.
3. **Nested `or()` groups.** `or('and(a.eq.1,b.eq.2)')` throws rather than being
   mis-parsed, because a silently wrong OR is a data leak.
4. **Browser access.** A browser cannot reach Postgres. Anything importing
   `@/lib/supabase/client` must go through an API route instead.

## Row-level security — read this before touching a query

Queries run as `dhos_app`, which holds `BYPASSRLS`. **RLS no longer scopes
anything.** The only thing separating one user's data from another's is the explicit
filter in the handler.

This is not a new posture — the app already routed most reads through the Supabase
service-role key, which bypasses RLS identically. But it makes the filter
load-bearing.

So, on every file you touch:

- Confirm each user-owned table read has `.eq('user_id', <the authenticated id>)`.
- Take the user id from `validateAuth(request)` or `getCurrentUser()`. **Never** from
  a query parameter, path segment, or request body.
- If a query has no user filter, work out whether the table is genuinely global
  (`subscription_plan`, `achievement_definition`, `shop_item`, `feature_flag`) or
  whether the filter is missing. Report anything you are unsure about; do not guess.
- Admin routes reading across users are fine, but only behind `validateAdminAuth`.

## Authentication, for reference

- Route handlers: `validateAuth(request)` / `validateAdminAuth(request)` from
  `@/lib/middleware/auth`.
- Server components and layouts: `getCurrentUser()` from `@/lib/auth/server`.
- Client components: `useAuth()` from `@/components/providers/AuthProvider`.
- Sessions are opaque rows in `auth.session`. There is no JWT and no access token.
  Client code cannot read its own session; that is the point of the httpOnly cookie.

## Conventions to match

- Envelope: `{ success: true, data }` or `{ success: false, error }`.
- Route order: `rateLimit` → auth → `logger.request` → plan check → service → respond.
- Services return `ServiceResult<T>` = `{ success, data?, error? }`.
- Parameterised SQL only. Never interpolate a value into a query string.
- No new dependencies without asking.

## Definition of done for a file

1. No import from `@/lib/supabase/*` or `@supabase/*`.
2. `npx tsc --noEmit` reports no new errors.
3. Every user-owned query is explicitly scoped to the authenticated user.
4. Query logic is otherwise unchanged — this is a plumbing change, not a redesign.

## Verifying

```
npx tsc --noEmit                              # must be clean
npx jest tests/unit                           # pure, no database
npx jest tests/integration/postgrest-adapter  # adapter against the real database
npx next build                                # must exit 0
```

Delete `.next/types` first if stale route types complain about files you moved.

## Known gaps, do not silently work around

- ~~**12 Postgres functions exist only in Supabase**~~ **RESOLVED.** All 16 now live in
  `supabase/migrations-v4/026_functions_restored.sql` and are applied to the
  self-hosted database, with `EXECUTE` granted to `dhos_app`.
  Four were **ported** from `supabase/migrations-v3/`: `get_user_badges`,
  `has_two_factor_enabled`, `log_two_factor_event`, `sync_streak_from_completions`.
  Twelve were **reconstructed** from their call sites, because no definition exists
  anywhere in the repo: `activate_boost`, `check_plan_limit`, `check_rank_milestone`,
  `generate_share_code`, `get_friend_streak`, `get_friend_streaks_batch`,
  `get_journal_stats`, `get_leaderboard_by_time`, `increment_coupon_usage`,
  `increment_monthly_usage`, `search_leaderboard_user`, `search_users`.
  Read the `PROVENANCE` comment on each before changing it — three are knowingly
  partial (`check_rank_milestone` never reports `is_new`, `increment_monthly_usage`
  stores nothing, `activate_boost` does not persist) because the tables they would
  need do not exist in v4.
- **No data was migrated** from Supabase. The self-hosted database has all 75 tables
  and zero application rows.
- **`.env.local` still holds Supabase keys.** They stay until the last call site is
  gone, then get deleted in one pass.
