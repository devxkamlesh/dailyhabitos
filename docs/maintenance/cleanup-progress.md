# 🧹 Daily Habit OS — Cleanup Progress Tracker

> Single source of truth for the "simplify & de-duplicate" effort.
> Clean **in place** (no v2 rewrite). Update checkboxes as work lands.

---

## 📊 Overall Progress

```
Phase 1  Cleanup & dedupe      [██████████] 100% ✅
Phase 2  Consolidate features  [██████████] 100% ✅
Phase 3  Database cleanup      [█████████ ]  93%
Phase 4  Simplify dashboards   [██████████] 100% ✅
─────────────────────────────────────────────
TOTAL                          [█████████ ]  98%
```

> **V4 schema built** → `supabase/migrations-v4/` (000→021). See
> `docs/DATABASE_V4_DESIGN.md` (design + comparison) and
> `docs/V4_APP_MIGRATION_CHECKLIST.md` (code to deploy with the reset).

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

| #   | Item                                                                                                                                                                              | Status |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 2.1 | Merged `streak`+`progress`+`analytics`+`history`+`calendar` → **Insights** via a `(insights)` route group with a shared tab-bar layout (URLs unchanged, no broken links, server fetching + analytics Pro-gate preserved). Collapsed the 5 nav entries into 1 "Insights" in Sidebar + Header                                                                                                 | ✅      |
| 2.2 | Merge 5 admin email tools → one **Messaging** section                                                                                                                             | ✅      |
| 2.3 | Merged `social-leaderboard` into `/leaderboard` as a tabbed page (**Global** \| **Friends**). `/social-leaderboard` now redirects to `/leaderboard?tab=friends`; removed duplicate "Friends Board" nav entries                            | ✅      |
| 2.4 | Consolidated to one badge system: removed dead `AchievementService` + `/api/achievements` (GET) + `/api/achievements/check` + client section. `badgeService` is the single source | ✅      |
| 2.5 | `projects` was an in-memory mock (no API/table, lost on refresh) — **removed**; kept real `tasks`. Cleaned page, MobileNav, middleware (×2), routes constant                      | ✅      |
| 2.6 | Merge `admin/feature-flags` + `admin/features` — _resolved: different features (flags vs user requests), kept separate_                                                           | ✅      |
| 2.7 | `admin/reports` was a non-functional mock (fake `alert`, no backend) — **removed** + nav entries; real `admin/analytics` stays                                                    | ✅      |
| 2.8 | Cron fixes: rewrote `reset-streaks` against `habit_streak`; removed broken `send-reminders`; fixed admin cron defaults to real endpoints (see findings)                           | ✅      |
| 2.9 | **Wallpapers removed** (orphaned, off-topic). **Blog kept** (user decision — real SEO-wired CMS). ✅ resolved                                                                      | ✅      |

---

## Phase 3 — Database Cleanup  `needs migration`

| # | Item | Status |
|---|------|--------|
| 3.1 | **FIX:** `rarity='mythic'`/`'uncommon'` violated CHECK — expanded in `029_cleanup.sql` | ✅ |
| 3.2 | Merge `system_config` + `system_setting` → **`app_config`** (v4 schema) | ✅ |
| 3.3 | Drop `user_purchase` → `user_inventory` + rewritten shop RPCs (v4 schema) | ✅ |
| 3.4 | Fix `campaign.created_by` → `"user"` (v4 schema) | ✅ |
| 3.5 | Add unique constraint to `streak_history` (+ dedupe) — in `029_cleanup.sql` | ✅ |
| 3.6 | Rate limiting → edge (drop `rate_limit_bucket`) — removed in v4; app port in checklist | 🟦 |
| 3.7 | Dropped tables for removed features: `api_playground_*`, `habit_template`, + onboarding columns on `user_profile` (code writes removed first) | ✅ |

> Write all changes as a new migration `029_cleanup.sql` — never edit old ones.

---

## 🐛 Cron subsystem findings (2.8 — ✅ FIXED 2026-06-18)

All four issues resolved (⚠️ **untested** — user will verify):

1. ✅ **`send-reminders`** (queried non-existent `user_habit`) — **removed**;
   `habit-reminders` is the real reminder cron. Refs cleaned from admin defaults.
2. ✅ **`reset-streaks`** — **rewritten** to use `habit_streak`
   (zeros `current_streak` where `last_completion_date < yesterday`).
3. ✅ **Admin cron defaults** — rebuilt to list only **real** `/api/cron/*` routes
   (dropped phantom `weekly-digest`, `expire-sessions`); `[id]/run` endpoint map
   re-indexed to match.
4. ℹ️ **`vercel.json` empty** — jobs run via external/pg_cron; the admin
   `cron_job` table + defaults are the source of truth. (v3 seed `017` still
   inserts a `send-reminders` row — irrelevant after v4 reset.)

---

## Phase 4 — Simplify Dashboard & Admin  `design`

| # | Item | Status |
|---|------|--------|
| 4.1 | App nav → ~7 items (Dashboard, Habits, Focus, Insights, Achievements, Social, Settings) | ✅ |
| 4.2 | Admin nav already grouped into 8 collapsible sections (Overview, Users, Content, Messaging, Support, Billing, System, Audit) with search + collapse/expand — **already satisfied**. Synced `AdminHeader` search to match (removed 5 phantom links, added blog/tags/broadcast/newsletter/tracking, renamed Engagement→Messaging, Moderation→Support) | ✅ |
| 4.3 | User dashboard is already a single clean overview (greeting + quick stats + streak + today's habits/tasks/events) — **already satisfied**. _Optional: `DashboardChart` (30-day trend) and `MonthlyTrackerSection` overlap a little — left as a design choice for you_ | ✅ |
| 4.4 | Removed empty leftover route folders (`(app)/{progress,streak,calendar,history,analytics,projects}`, `admin/{email-templates,habits,missions,reports,super-admin}`) + fixed all broken admin links (`/admin/docs`, `/admin/levels`, `/admin/reports-content`, `/admin/feedback`, `/admin/user-analytics`) in dashboard + header | ✅ |

---

## ✅ Done Log

- **2026-06-18** — 🗑️ **Removed the Calendar feature entirely** (incl. Google Calendar integration). Deleted the page (`(insights)/calendar`), the whole `components/features/calendar/` folder, `use-calendar` hook, `/api/calendar` (+ `day/[date]`), the `auth/calendar-callback` Google OAuth page, the dashboard `TodayEvents` Google-events widget, and `SocialService.getCalendarData`. Removed the Calendar tab from `InsightsTabs`, the `calendar` API-client section, `/calendar` from middleware (protected + feature-flag) and `feature-flag-service` sidebar routes. Fixed every dead `/calendar` link: dashboard `QuickActions`, `CommandPalette`, both analytics QuickLinks, marketing `Footer` + `MarketingHeader` (nav item + banner repointed to `/signup`). Dashboard "today" grid went 3→2 columns. Removed all now-unused `Calendar` icon imports. `npm run type-check` clean.

- **2026-06-18** — 📚 **Docs system rebuilt.** Removed the old sprawling `docs/` (~95 historical status/testing/process notes + the Obsidian vault) and authored a fresh, accurate set from the current codebase: `README` index, `01-getting-started`, `02-architecture`, `03-features`, `04-admin-panel`, `05-deployment`, plus `database/` (v4 design + migration checklist) and `maintenance/` (this tracker + project review). Preserved the 4 operational docs by relocating them. Also removed a leftover empty `api/cron/send-reminders/` folder (route was deleted in 2.8).

- **2026-06-18** — 🎉 **PHASE 4 COMPLETE.** (4.2) Admin nav was already grouped into 8 collapsible sections with search — synced `AdminHeader`'s search list to match the sidebar: removed 5 phantom links (`levels`, `reports-content`, `feedback`, `user-analytics`, `docs`), added the real `blog`/`tags`/`broadcast`/`newsletter`/`tracking`, and renamed categories Engagement→Messaging, Moderation→Support. (4.4) Deleted 11 empty leftover route folders from earlier deletions — `(app)/{progress,streak,calendar,history,analytics}` (now in the `(insights)` group), `(app)/projects`, and `admin/{email-templates,habits,missions,reports,super-admin}`. Fixed every broken admin link: removed the dead "Docs" header button + `/admin/docs`, `/admin/user-analytics` from the dashboard's Admin Sections grid, and repointed the dead `/admin/reports-content` + `/admin/feedback` "Needs Attention" alerts to the real `/admin/features`. Removed all now-unused icon imports. (4.3) The user dashboard is already a single clean overview (greeting + quick stats + streak + today's habits/tasks/events); flagged the minor Chart-vs-MonthlyTracker overlap as a design choice rather than removing a working feature. ⚠️ Confirmed `/api/admin/email-templates` is the **real backend** for `/admin/emails` — only the duplicate *page* folder was removed, not the API. `npm run type-check` passes clean.

- **2026-06-18** — 🎉 **PHASE 2 COMPLETE.** Phase 2.1: merged the 5 insight pages (`streak`, `progress`, `analytics`, `history`, `calendar`) into a unified **Insights** area. Used a Next.js **route group** `src/app/(app)/(insights)/` — moved all 5 page folders inside and added a shared `layout.tsx` + `InsightsTabs` (Progress · Streak · Calendar · History · Analytics). Route groups don't change the URL, so every existing internal link (dashboard cards, notifications deep-links, middleware, feature-flags) keeps working untouched, and each page keeps its own server-side data fetching + the analytics Pro/Premium gate. Collapsed the 5 separate nav entries into a single **Insights** entry (→ `/progress`) in both `Sidebar` and `Header`, and removed the now-unused icon imports. Also satisfies **Phase 4.1** (app nav reduced to ~7 top items). `npm run type-check` passes clean.

- **2026-06-18** — Phase 2.3: merged the two leaderboards into ONE tabbed `/leaderboard` page (**Global** | **Friends**). New `LeaderboardTabs` wraps `LeaderboardPageClient` (global top-50) and the extracted `SocialLeaderboardView` (rich friends: weekly winner, streak champion, compare modal). Active tab synced to URL (`?tab=friends`). `/social-leaderboard` now `redirect()`s to `/leaderboard?tab=friends`; removed the duplicate "Friends Board" entry from Sidebar + Header (and unused `Medal` import). Stripped the now-redundant Global/Friends toggle + duplicate header from `LeaderboardPageClient`/`LeaderboardFilters`. Kept both `/api/leaderboard` + `/api/social-leaderboard` (data sources). Diagnostics clean.

- **2026-06-18** — Phase 2.4: consolidated to ONE badge system. Removed dead `AchievementService` (only the 2 dead routes imported it), `GET /api/achievements`, `POST /api/achievements/check`, and the `achievements` section of the API client. `badgeService` (`/api/badges` read, `/api/badges/check` award) is now the single source. Reduces the historical badge-count-mismatch risk. Diagnostics clean.
- **2026-06-18** — Phase 2.9 resolved: blog **kept** (user decision — real SEO CMS); wallpapers removed earlier.

- **2026-06-18** — Phase 2.9 (partial): removed **wallpapers** entirely (`(public)/wallpapers/*` — orphaned, off-topic, 887 lines, zero nav links). **Blog kept** — it's a real SEO-wired CMS (admin editor + API + marketing + RSS/Atom feeds + `blog_*` tables); flagged as a product decision, not blind cleanup. 2.3 leaderboards deferred (two real complementary features, needs visual-verified UI merge).

- **2026-06-18** — Phase 2.8 cron fixes (⚠️ untested, user will verify): rewrote `reset-streaks` to use `habit_streak` (was querying non-existent `user_habit`); deleted broken `send-reminders` (superseded by `habit-reminders`); rebuilt admin `DEFAULT_CRON_JOBS` to 12 real endpoints + re-indexed `[id]/run` map. Diagnostics clean.

- **2026-06-18** — Phase 2.5: removed `projects` — it was an in-memory mock (no `project` table, no API, data lost on refresh). Kept real `tasks` (has table + RPCs + API). Cleaned page, MobileNav link, middleware (PROTECTED + FEATURE_FLAG lists), and `routes` constant. Diagnostics clean.

- **2026-06-18** — Phase 2.7: removed non-functional `admin/reports` mock (fake `setTimeout`+`alert`, no backend) + its sidebar/header nav entries. Real `admin/analytics` kept. Diagnostics clean.
- **2026-06-18** — Phase 2.8 cron audit: documented real bugs (broken `user_habit` refs in send-reminders/reset-streaks, phantom admin-default endpoints). Logged for a tested fix instead of blind edits. No code changed (untestable subsystem + concurrent frontend work).

_Append each completed change here with a one-line note._

- **2026-06-18** — 🎉 **PHASE 1 COMPLETE.** All cleanup + de-duplication done, build verified clean.
- **2026-06-18** — Phase 2.2: reorganized admin nav — `Engagement` → **Messaging** (announcements, push, broadcast, campaigns, newsletter, email templates); folded `Moderation` into **Support** (contacts, feature requests, banned). Found `/admin/email-templates` was a **mock stub** (hardcoded data) duplicating the real `/admin/emails` — deleted the mock, pointed nav at the real one. Removed unused import. Diagnostics clean.
- **2026-06-18** — Phase 2.6 resolved: `admin/feature-flags` (toggles) and `admin/features` (user feature requests) are **different features** — kept separate, not merged.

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
