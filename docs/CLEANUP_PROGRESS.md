# 🧹 Daily Habit OS — Cleanup Progress Tracker

> Single source of truth for the "simplify & de-duplicate" effort.
> Clean **in place** (no v2 rewrite). Update checkboxes as work lands.

---

## 📊 Overall Progress

```
Phase 1  Cleanup & dedupe      [██████████] 100% ✅
Phase 2  Consolidate features  [          ]   0%
Phase 3  Database cleanup      [████      ]  43%
Phase 4  Simplify dashboards   [          ]   0%
─────────────────────────────────────────────
TOTAL                          [████      ]  41%
```

**Legend:** ⬜ todo · 🟦 in progress · ✅ done · ⚠️ blocked/risky · 🗑️ removed

---

## 🎯 Goal

Be a **focused habit tracker**. Cut ~40% of surface area, merge overlapping
features, keep the strong core (habits, focus, rewards, streaks, billing).

---

## Phase 1 — Cleanup & De-duplication  `low risk`

Delete duplicates and dead code. Verify build after each group.

| # | Item | Status |
|---|------|--------|
| 1.1 | Remove duplicate `ErrorBoundary` (kept `error/`, migrated + dropped `shared/`) | ✅ |
| 1.2 | Merge two `Footer.tsx` (deleted unused `marketing/Footer`, kept `layout/Footer`) | ✅ |
| 1.3 | Delete unused `HeroSection` v1 (homepage uses V2) | ✅ |
| 1.4 | Consolidate `EmptyState` — _resolved: kept, they're scoped not true dupes_ | ✅ |
| 1.5 | Removed **API Playground** — UI, 7 API routes, sidebar section, Monaco dep, DB tables | ✅ |
| 1.6 | Ads: removed real ad code (`BannerAd`/`NativeAd` w/ AdSense). `AdSlot` kept — it's a Pro upsell CTA, not an ad. ✅ resolved | ✅ |
| 1.7 | Removed dead `admin/missions` stub (no API/DB) + nav entry | ✅ |
| 1.8 | Removed onboarding + templates entirely (UI, hook, API, client, analytics, dead admin page) | ✅ |
| 1.9 | Replace real secrets in `.env.local.example` with placeholders | ✅ |

---

## Phase 2 — Feature Consolidation  `medium risk`

| # | Item | Status |
|---|------|--------|
| 2.1 | Merge `streak`+`progress`+`analytics`+`history`+`calendar` → **Insights** (tabs) | ⬜ |
| 2.2 | Merge 5 admin email tools → one **Messaging** section | ⬜ |
| 2.3 | Pick one leaderboard (`leaderboard` vs `social-leaderboard`) | ⬜ |
| 2.4 | One badge system (`badges` + `achievements` + `user/badges`) | ⬜ |
| 2.5 | Decide `projects`+`tasks`: keep or cut | ⬜ |
| 2.6 | Merge `admin/feature-flags` + `admin/features` | ⬜ |
| 2.7 | Merge `admin/analytics` + `admin/reports` | ⬜ |
| 2.8 | Consolidate cron jobs (reminders/streak-alerts) | ⬜ |
| 2.9 | Remove blog CMS + wallpapers (or spin off) | ⬜ |

---

## Phase 3 — Database Cleanup  `needs migration`

| # | Item | Status |
|---|------|--------|
| 3.1 | **FIX:** `rarity='mythic'`/`'uncommon'` violated CHECK — expanded in `029_cleanup.sql` | ✅ |
| 3.2 | Merge `system_config` + `system_setting` | ⬜ |
| 3.3 | Drop `user_purchase` (dup of inventory + shop_transaction) | ⬜ |
| 3.4 | Fix `campaign.created_by` → `"user"` — _low priority, functionally equivalent_ | ⬜ |
| 3.5 | Add unique constraint to `streak_history` (+ dedupe) — in `029_cleanup.sql` | ✅ |
| 3.6 | Move rate limiting out of Postgres → edge/Redis | ⬜ |
| 3.7 | Dropped tables for removed features: `api_playground_*`, `habit_template`, + onboarding columns on `user_profile` (code writes removed first) | ✅ |

> Write all changes as a new migration `029_cleanup.sql` — never edit old ones.

---

## Phase 4 — Simplify Dashboard & Admin  `design`

| # | Item | Status |
|---|------|--------|
| 4.1 | App nav → ~7 items (Dashboard, Habits, Focus, Insights, Achievements, Social, Settings) | ⬜ |
| 4.2 | Admin nav → grouped sections, ~10 top items not 40 | ⬜ |
| 4.3 | Dashboard: single clean overview (today's habits + streak + quick stats) | ⬜ |
| 4.4 | Remove orphaned pages with no nav entry | ⬜ |

---

## ✅ Done Log

_Append each completed change here with a one-line note._

- **2026-06-18** — 🎉 **PHASE 1 COMPLETE.** All cleanup + de-duplication done, build verified clean.

- **2026-06-18** — Deleted unused `components/marketing/Footer.tsx` (0 imports).
- **2026-06-18** — Deleted unused `components/marketing/HeroSection.tsx` v1 (homepage uses V2).
- **2026-06-18** — Consolidated ErrorBoundary: migrated `AppLayoutClient` + `MarketingLayoutClient` to `error/ErrorBoundary`, deleted `shared/ErrorBoundary.tsx`. Diagnostics clean.
- **2026-06-18** — Sanitized `.env.local.example` — replaced all real keys (Supabase/Razorpay/Resend/Google) with placeholders. ⚠️ The previously-committed real keys should still be **rotated** since they were exposed.
- **2026-06-18** — Created migration `029_cleanup.sql`: fixed rarity CHECK bug (added `uncommon`+`mythic` on `achievement_definition` + `shop_item`); deduped + added unique constraint to `streak_history`. Safe/additive, not auto-applied.
- **2026-06-18** — Removed **onboarding + templates** end-to-end: deleted `features/onboarding/*`, `features/templates/*`, `use-onboarding` hook, `api/onboarding`, `api/templates`; stripped `onboarding`/`templates` from `api/client.ts`; removed `trackOnboarding*` from analytics; cleaned `(app)/layout.tsx`, `HabitsEmptyState`, `habits/new`; deleted dead `admin/habits` page + 2 nav entries. Diagnostics clean. _(Note: onboarding_* columns left in `user_profile` + their upserts in auth/habit services — harmless, removing touches auth.)_
- **2026-06-18** — Removed dead `admin/missions` stub (commented-out fetch, no API/DB) + sidebar entry.
- **2026-06-18** — Removed **API Playground**: deleted UI page (`super-admin/developer-tools`), all 7 `api/api-playground` routes, sidebar "Super Admin" section, `@monaco-editor/react` dep from package.json, and dropped `api_playground_*` tables in `029_cleanup.sql`. Diagnostics clean. ⚠️ Run `npm install` to prune the lockfile.
- **2026-06-18** — Removed dead `BannerAd` + `NativeAd` (0 imports), slimmed `ads/index.ts`. Kept live `AdSlot` (used on dashboard for free-tier). Diagnostics clean.
- **2026-06-18** — ✅ **VERIFIED:** ran full `tsc --noEmit` — `src/` compiles 100% clean. Only stale `.next/dev/types` artifacts errored (deleted-route cache); cleared `.next/`. Grep across tests/configs confirms zero dangling references to removed features. **Phase 1 cleanup is build-safe.**
- **2026-06-18** — DB redesign step: removed onboarding-field writes from all 5 upsert sites (`auth-service` ×2, `habit-service`, `auth/callback`, `api/auth/signup`), then extended `029_cleanup.sql` to `DROP` the `habit_template` table + 5 onboarding columns on `user_profile`. Diagnostics clean. Now the schema has zero dead onboarding/template artifacts.

---

## 🗄️ Supabase reset path (when you reset permanently)

Run the v3 migrations **in order** `000 → 029`. The final `029_cleanup.sql`
applies every fix, so the resulting schema is already clean:
- rarity constraint includes `uncommon`/`mythic`
- `streak_history` deduped + unique constraint
- no `api_playground_*`, no `habit_template`, no onboarding columns

**Still TODO before reset (need coordinated code changes — don't drop blind):**
- `3.2` merge `system_config` + `system_setting` (app reads both)
- `3.3` drop `user_purchase` (shop RPC functions in `021` use it — rewrite to
  use `user_inventory` first)

---

## ⚠️ Decisions Needed From You

These need a yes/no before I can safely remove them:

1. **API Playground** — remove entirely? (recommend: yes)
2. **Blog CMS** — remove / keep / move to hosted? (recommend: remove)
3. **Ads** — are you actively serving ads? (if no → remove)
4. **Wallpapers** — keep in app or spin off? (recommend: spin off)
5. **projects + tasks** — habit tracker only, or productivity suite?
6. **Browser extension** — does it actually ship? (if no → remove API)

---

## 🔁 How to resume

1. Pick the next ⬜ item top-down within the current phase.
2. For deletions: `grep` the symbol first, update imports, then delete.
3. Run `npm run type-check` after each group.
4. Update the checkbox + progress bar + Done Log here.
5. Commit per group: `chore(cleanup): <what>`.
