# V4 App-Layer Migration Checklist

> **When to run this:** at the moment you apply the V4 schema + reset the DB.
> **Do NOT do these before reset** — they would break the app against the live
> V3 database. Apply schema (`migrations-v4/000→021`) and deploy these code
> changes together.
>
> Landing page is excluded (handled by the other AI).

---

## 1. Notification settings → `user_setting.notifications` (JSONB)

V4 drops `user_notification_setting`; prefs live in `user_setting.notifications`.
Reads become `notifications->>'key'`; writes update the JSONB.

| File | Current | Change |
|------|---------|--------|
| `src/lib/services/settings-service.ts` | reads/writes `user_notification_setting` | read/write `user_setting.notifications` JSONB |
| `src/lib/services/notification-service.ts` | get/update via `user_notification_setting` | same → `user_setting.notifications` |
| `src/lib/notifications/service.ts` | reads `user_notification_setting` before send | read `user_setting.notifications` |
| `src/app/api/notifications/subscribe/route.ts` | upserts `push_enabled` | `UPDATE user_setting SET notifications = notifications || '{"push_enabled":true}'` |
| `src/app/api/cron/weekly-summary/route.ts` | `select from user_notification_setting` | filter `notifications->>'weekly_summary' = 'true'` |
| `src/app/api/cron/streak-alerts/route.ts` | `push_enabled, streak_alerts` | `notifications->>'push_enabled'`, `->>'streak_alerts'` |
| `src/app/api/cron/habit-reminders/route.ts` | `push_enabled, habit_reminders, quiet_*` | read from `notifications` JSONB |
| `src/app/api/admin/notifications/upcoming-habits/route.ts` | `push_enabled, habit_reminders` | read from `notifications` JSONB |
| `src/app/(admin)/admin/notifications/page.tsx` | doc text mentions table | cosmetic — update label |

> ⚠️ Cron jobs filter by `push_enabled` etc. With JSONB, either filter in SQL
> (`user_setting.notifications->>'push_enabled' = 'true'`) or fetch + filter in code.
> Add a GIN index on `user_setting.notifications` if these queries get heavy.

---

## 2. System config → `app_config`

V4 merges `system_config` + `system_setting` into `app_config` (value is **JSONB**,
was TEXT in `system_setting`). Wrap string values as JSONB on write.

| File | Current | Change |
|------|---------|--------|
| `src/lib/services/admin-service.ts` | queries `system_settings` (**plural — pre-existing bug**) | → `app_config` |
| `src/app/api/admin/settings/route.ts` | `system_setting` GET/INSERT | → `app_config` (value JSONB) |
| `src/app/api/admin/settings/[id]/route.ts` | `system_setting` UPDATE/DELETE | → `app_config` |
| `src/app/api/admin/security/settings/route.ts` | `system_setting` read/upsert by key | → `app_config` (value JSONB) |
| `src/app/(admin)/admin/audit-logs/page.tsx` | filter label `system_setting` | cosmetic |

---

## 3. Rate limiting → edge (drop `rate_limit_bucket`)

V4 removes the table. Move rate limiting to edge middleware / Upstash Redis.

| File | Current | Change |
|------|---------|--------|
| `src/lib/middleware/rate-limit.ts` | token-bucket vs `rate_limit_bucket` (columns already mismatch v3 schema — likely broken) | rewrite against Upstash/edge; or in-memory per-instance fallback |
| `src/app/api/admin/security/stats/route.ts` | counts `rate_limit_bucket` rows with `tokens = 0` | remove that metric or source from edge provider |

> Note: the existing middleware references `tokens/last_refill/max_tokens` which
> don't exist on the v3 `rate_limit_bucket` (it had `count/window_start/window_ms`).
> Verify whether DB rate limiting currently works at all before porting behavior.

---

## 4. Leaderboard → `mv_leaderboard`

V4 replaces `leaderboard_snapshot` with the `mv_leaderboard` materialized view
(now includes `rank_xp`, `rank_level`, `rank_streak`).

| File | Current | Change |
|------|---------|--------|
| `src/lib/services/social-service.ts` (2 spots) | reads `leaderboard_snapshot` (`snapshot_date`, `rank_*`) | read `mv_leaderboard` (`rank_xp`, `rank_level`, `rank_streak`); no snapshot_date — use "current" |
| cron | (none yet) | add a cron calling `SELECT refresh_leaderboard();` every 5–15 min |

---

## 5. Optional performance wins (new, additive — safe to add anytime post-reset)

| Where | Add |
|-------|-----|
| `/api/dashboard` (new or existing dashboard fetch) | call `get_dashboard(uid)` RPC instead of 5 separate queries |
| `/api/profile/stats` + profile page | call `get_profile_full(uid)` RPC |

---

## 6. user_purchase

✅ No app-code change needed — only the shop RPC functions used it, and they're
already rewritten in `migrations-v4/019_functions.sql` to use `user_inventory`.

---

## Suggested reset-day order
1. Apply `migrations-v4/000 → 021` on the (reset) Supabase project.
2. Deploy the code changes in sections 1–4 together.
3. Add the `refresh_leaderboard()` cron.
4. Smoke test: signup → create/complete habit → buy icon pack → settings toggles
   → leaderboard. (See `migrations-v4/README.md` checklist.)
