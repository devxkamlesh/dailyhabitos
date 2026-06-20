# Daily Habit OS — Database Schema V4

Clean, performance-first, consolidated schema. Run files **in order `000 → 022`**
on a fresh Supabase project.

> ⚠️ `000_reset.sql` **drops the entire `public` schema**. Only run on a DB you
> intend to reset permanently.

## Run order

| File | Domain |
|------|--------|
| 000_reset | Drop & recreate public schema |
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
