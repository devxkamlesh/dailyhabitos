# 🗄️ Database Redesign — V4 Proposal & Comparison

> **Status: ✅ BUILT — `supabase/migrations-v4/` created (000→021).**
> No app code changed. Run on a fresh Supabase project + test before relying on it.

---

## 1. Executive summary

The current schema (v3) is well-built but has grown to **~76 tables** across 17
domains, with duplicate config tables, a redundant purchase table, and several
pages that hit the DB with **many separate queries** per load.

V4 keeps every working feature but:
- **Removes duplication** (3 tables eliminated, 0 features lost)
- **Cuts request count** — page loads go from *many queries* → *one RPC call*
- **Moves hot-write tables off Postgres** (rate limiting → edge)
- **Uses materialized views** for expensive read-heavy aggregates (leaderboard)
- **Leans on JSONB** for dynamic/config data so new settings don't need migrations

Net: same product, fewer tables, far fewer round-trips, lower DB load.

---

## 2. Current state (v3) — what exists

| Domain | Tables | Notes |
|--------|:------:|-------|
| Identity | 3 | user, user_profile, user_setting |
| Rewards | 4 | balance, transaction(ledger), achievement_def, user_achievement |
| Habits | 4 | habit, completion, streak, streak_history |
| Focus | 1 | focus_session |
| Journal | 1 | journal_entry |
| Shop | 5 | shop_item, user_inventory, shop_transaction, icon_pack_content, **user_purchase ⚠ dup** |
| Social | 2 | friendship, leaderboard_snapshot |
| Billing | 5 | plan, subscription, history, order, transaction |
| Notifications | 7 | notification, push_sub, template, queue, log, **user_notification_setting**, email_template |
| Admin | 8 | admin_role, user_admin_role, feature_flag, **system_config + system_setting ⚠ dup**, custom_tag, user_custom_tag, saved_segment |
| Audit | 5 | audit_log, deletion_request, api_logs, security_audit_log, **rate_limit_bucket ⚠ hot writes** |
| Marketing | 9 | announcement(+dismissal), coupon(+usage), campaign, newsletter ×3, tracking_code |
| Support | 11 | feature_request(+vote), contact, cron_job(+log), status ×6 |
| API Keys | 2 | api_key, api_key_usage_log |
| Tasks | 1 | task |
| Blog | 6 | category, post, revision, comment, view, like |
| 2FA | 2 | user_two_factor, user_two_factor_log |
| **TOTAL** | **~76** | |

### Problems (performance + structure)
1. **Duplicate config:** `system_config` (JSONB) **and** `system_setting` (text) — two key/value stores.
2. **Duplicate ownership:** `user_purchase` overlaps `user_inventory` + `shop_transaction`.
3. **Hot-write contention:** `rate_limit_bucket` takes a row lock on **every API request**.
4. **Live leaderboard aggregation:** ranking computed on read = expensive at scale.
5. **N+1 page loads:** dashboard/profile fetch habits, today's completions, streak, balance, announcements as **separate** round-trips.
6. **Split notification prefs:** `user_setting` *and* `user_notification_setting` both hold toggles.

---

## 3. V4 design principles (performance-first)

| Principle | How |
|-----------|-----|
| **One call per page** | RPC functions return everything a screen needs in a single query |
| **Read-cheap counters** | Keep denormalized counts (already done) maintained by triggers |
| **Pre-computed rankings** | Leaderboard = **materialized view**, refreshed by cron, not live |
| **No hot writes in DB** | Rate limiting → edge/Upstash (drop `rate_limit_bucket`) |
| **Dynamic via JSONB** | Config, feature limits, settings in JSONB → add fields w/o migrations |
| **Right indexes** | Composite + partial indexes on the exact filters each query uses |
| **One source of truth** | One config table, one ownership table, one settings table |

---

## 4. Old → New comparison (the actual changes)

| Area | v3 (old) | v4 (new) | Why |
|------|----------|----------|-----|
| Config | `system_config` + `system_setting` | **`app_config`** (single JSONB KV, `is_public` flag) | Kill duplicate; dynamic |
| Shop ownership | `user_inventory` + `user_purchase` | **`user_inventory`** only (+ `shop_transaction` ledger) | Remove dup table |
| Notification prefs | `user_setting` + `user_notification_setting` | **`user_setting.notifications` JSONB** | One settings row per user |
| Rate limiting | `rate_limit_bucket` (Postgres) | **edge/Upstash** (table dropped) | Remove per-request write lock |
| Leaderboard | `leaderboard_snapshot` (live writes) | **`mv_leaderboard`** materialized view + cron refresh | Fast reads, no live aggregation |
| Rarity enum | `common/rare/epic/legendary` | + `uncommon/mythic` | Fixes runtime seed bug |
| `streak_history` | no unique constraint | **unique(user,habit,date,type)** | Prevent dup rows |
| `campaign.created_by` | → `auth.users` | → **`"user"`** | Consistency with all FKs |
| Dashboard read | ~5 queries | **`get_dashboard(uid)`** 1 RPC | Fewer round-trips |
| Profile read | ~4 queries | **`get_profile_full(uid)`** 1 RPC | Fewer round-trips |

**Tables removed:** `system_setting`, `user_purchase`, `user_notification_setting`, `rate_limit_bucket` → **~76 → ~72**, zero features lost.

**Nothing else changes.** All other domains (billing, blog, tasks, 2FA, support,
marketing, audit) carry over **as-is** with their fixes folded in.

---

## 5. New request flow (fewer round-trips)

```
OLD dashboard load:
  client → /api/habits        (query 1)
         → /api/habits/streak  (query 2)
         → /api/rewards        (query 3)
         → /api/announcements  (query 4)
         → today's completions (query 5)

NEW dashboard load:
  client → /api/dashboard → get_dashboard(uid)   ── single round-trip
           returns { habits[], today_status, streak, balance, announcement }
```

Same pattern for profile, shop, and leaderboard. The DB does the join work once
(with proper indexes) instead of the app making 4–5 trips.

---

## 6. Proposed v4 file layout (`supabase/migrations-v4/`)

```
000_reset.sql          -- clean drop (for your permanent reset)
001_extensions.sql
002_identity.sql       -- user, user_profile (no onboarding cols), user_setting(+notifications JSONB)
003_rewards.sql        -- balance, ledger, achievement_def(fixed rarity), user_achievement
004_habits.sql         -- habit, completion, streak, streak_history(unique)
005_focus.sql
006_journal.sql
007_shop.sql           -- shop_item, user_inventory, shop_transaction, icon_pack_content  (NO user_purchase)
008_social.sql         -- friendship  + mv_leaderboard (materialized view)
009_billing.sql        -- plan, subscription, history, order(+coupon), transaction
010_notifications.sql  -- notification, push_sub, template, queue, log, email_template  (NO settings table)
011_admin.sql          -- admin_role, user_admin_role, feature_flag, app_config, custom_tag(+user), saved_segment
012_audit.sql          -- audit_log, deletion_request, api_logs, security_audit_log  (NO rate_limit_bucket)
013_marketing.sql      -- announcement(+dismissal), coupon(+usage), campaign(fixed FK), newsletter×3, tracking_code
014_support.sql        -- feature_request(+vote), contact, cron_job(+log), status×6
015_api_keys.sql
016_tasks.sql
017_blog.sql
018_two_factor.sql
019_functions.sql      -- all RPCs incl. get_dashboard / get_profile_full aggregators
020_views.sql          -- materialized views + refresh helpers
021_seed.sql           -- roles, plans, achievements(+milestones), shop/icon packs, status services
```

---

## 7. What this requires from the app layer (minimal)

- **No UI/component changes.** (Landing page is the other AI's job — untouched.)
- A few API routes switch from multiple queries to the new RPC (`/api/dashboard`,
  `/api/profile`) — optional, can be done gradually; old routes still work.
- Rate-limit middleware points at edge/Upstash instead of the DB table.
- App code that read `system_setting` / `user_notification_setting` reads the
  merged location instead (small, contained edits).

---

## 8. Risk & honesty

- This is a **from-scratch schema** for a **permanent reset** — there's no data
  migration. You confirmed you'll reset, so that's expected.
- Before relying on it: run `000→021` on a **fresh Supabase project** and test
  **signup + create habit + complete habit + buy shop item + leaderboard**.
- I'll build it faithfully from the current schema so no table/feature is lost.

---

## 9. ✅ Decisions I need before I build

1. **Approve the 3 table removals?** (`system_setting`, `user_purchase`, `user_notification_setting`) — yes/no
2. **Rate limiting → edge** (drop `rate_limit_bucket`)? Or keep in DB for now?
3. **Leaderboard as materialized view** + cron refresh? (recommended)
4. **Add the `get_dashboard` / `get_profile_full` RPC aggregators?** (recommended)
5. Keep **blog / tasks / newsletter / extension** in v4? (they're still in the app — default: keep)

Reply with your calls (even just "yes to all") and I'll generate the full
`migrations-v4/` set. I won't touch any other code.
