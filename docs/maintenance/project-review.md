# Daily Habit OS — Project Review

_Reviewed: June 2026 · Version 1.1.0_

## TL;DR

You've built something impressive and genuinely production-grade in its
engineering — clean service layer, atomic DB functions, RLS everywhere, real
payments, 2FA, push, cron jobs. The problem is **not quality, it's scope**.

This is sold as a habit tracker but it has grown into a full SaaS platform:
payments, coupons, newsletters, email campaigns, a blog CMS, a built-in
Postman clone, a browser-extension API, an ads network, wallpapers, PDF export,
and a ~40-page admin CRM. For a solo/small project that is **too much surface
area to maintain, test, and keep secure.**

My core recommendation: **cut the surface area by ~40%**, merge overlapping
features, and double down on the habit-tracking core that users actually open
the app for.

---

## 1. Scale snapshot

| Area | Count |
|------|-------|
| User-facing app pages | ~22 |
| Admin pages | ~40 |
| Marketing pages | ~21 |
| API route groups | 43 (150+ endpoints) |
| Cron jobs | 13 |
| Services | 19 |
| Hooks | 22 |
| Feature modules | 19 |
| DB domains | ~17 |

For comparison, a focused habit tracker typically ships with 6–10 app pages.
You have 22, plus an admin panel larger than many commercial products.

---

## 2. What's done well (keep doing this)

- **Service layer** (`src/lib/services/`) — clean separation, the right pattern.
- **API client** (`src/lib/api/client.ts`) — single typed gateway, components
  never touch Supabase directly. Excellent discipline.
- **Atomic DB functions** — `complete_habit`, `add_reward`,
  `update_habit_streak_atomic` use row locks. No race conditions.
- **Immutable ledgers** — reward/payment/shop transactions are append-only.
- **Security posture** — RLS on every table, middleware for admin/cron/rate-limit,
  2FA, IP allowlist, error sanitizer, circuit breaker.
- **Real billing** — Razorpay orders + webhook + idempotency.

The bones are strong. The issues below are about focus, not competence.

---

## 3. Redundancies — remove or merge (low risk, do first)

These are duplicates that add confusion and maintenance cost:

| Duplicate | Action |
|-----------|--------|
| `components/error/ErrorBoundary.tsx` + `components/shared/ErrorBoundary.tsx` | Keep one, delete the other |
| `components/layout/Footer.tsx` + `components/marketing/Footer.tsx` | Merge into one configurable Footer |
| `marketing/HeroSection.tsx` + `HeroSectionV2.tsx` | Delete the unused version |
| `components/shared/EmptyState.tsx` + `features/dashboard/EmptyState.tsx` | Consolidate to shared |
| `api/badges` + `api/achievements` + `api/user/badges` | One badge/achievement system, not three |
| `api/rewards` + `api/levels` + `features/gamification` | Fold levels into rewards |
| Onboarding (`use-onboarding`, `features/onboarding`, `api/onboarding`, `templates`) | Previously removed, reverted by a git reset — decide and delete for good |

**Admin email/messaging is the worst offender — 5 overlapping tools:**
`admin/emails`, `admin/email-templates`, `admin/newsletter`, `admin/campaigns`,
`admin/broadcast`. Collapse into **one** "Messaging" section with tabs
(templates / send / campaigns). This alone removes 4 pages + their APIs.

**Other admin overlaps:**
- `admin/feature-flags` + `admin/features` → one page.
- `admin/analytics` + `admin/reports` → one page.
- `admin/missions` → appears to have no backing API; likely dead. Remove.

---

## 4. Scope creep — features to cut or defer

These are real, working features that probably don't belong in a habit tracker
(yet). Each one is code you must secure, test, and maintain forever.

### Strong candidates to remove

- **API Playground** (`api/api-playground/*`, `admin` Postman clone, Monaco
  editor dep) — an entire in-app Postman. Enormous maintenance burden, near-zero
  user value for a habit app. **Remove.** This also drops `@monaco-editor/react`.
- **Browser extension API** (`api/extension/*`) — only worth it if the extension
  actually ships and has users. If not, remove.
- **Blog CMS** (`api/blog`, `admin/blog`, `feed.xml`, `atom.xml`,
  `react-markdown`, `rehype-*`, `remark-gfm`) — a full CMS. Use a hosted blog
  (or none) instead of maintaining one inside the app.
- **Ads system** (`components/ads/*`) — unless you're actually serving ads today,
  this is dead weight and hurts UX/trust.
- **Wallpapers** (`(public)/wallpapers`) — unrelated to habits. Spin off or drop.
- **PDF export** (`jspdf`, `@react-pdf/renderer`, `html2canvas`) — two PDF
  libraries + a canvas lib. Heavy. Keep only if export is a real, used feature.

### Consolidate (overlapping user features)

- **Data-view sprawl:** `streak`, `progress`, `analytics`, `history`, `calendar`
  are five different "look at your past data" pages. Merge into **one Insights
  page** with tabs. Users don't want five menu items for the same thing.
- **`projects` + `tasks`** — this is a to-do app bolted onto a habit app.
  Decide if you're a habit tracker or a productivity suite. If habits, cut these.
- **`leaderboard` + `social-leaderboard`** — two leaderboard systems. Pick one.
- **`shop` + `inventory`** — fine to keep, but the icon-pack economy is a lot of
  surface for cosmetic value. Validate users actually buy.

---

## 5. Concrete improvements (core product)

1. **Tighten the main navigation.** Target ~7 items: Dashboard, Habits, Focus,
   Insights (merged), Achievements, Social, Settings. Everything else is a tab
   or a sub-page.
2. **Database fixes** (from the earlier schema review, still open):
   - `rarity = 'mythic'` violates the `achievement_definition` CHECK constraint —
     **this will throw at runtime.** Fix the constraint or the seed value.
   - Merge `system_config` vs `system_setting` (duplicate config tables).
   - Drop `user_purchase` (duplicates `user_inventory` + `shop_transaction`).
   - `campaign.created_by` references `auth.users` instead of `"user"` —
     inconsistent.
   - Move rate limiting out of Postgres (`rate_limit_bucket`) to Redis/edge to
     avoid write contention at scale.
3. **Testing.** With this much surface, you have only a handful of tests
   (`tests/e2e`, one integration test). Either add coverage for the money paths
   (billing webhook, habit completion, rewards) or cut scope so the untested
   surface shrinks. Right now the risk/coverage ratio is bad.
4. **Cron sprawl** — 13 cron endpoints. Consolidate related ones
   (`send-reminders` + `habit-reminders` + `streak-alerts` look mergeable).
5. **Environment secrets** — `.env.local.example` contains what look like real
   keys (Supabase, Razorpay live, Resend, Google). Rotate them and replace with
   placeholders before this is ever shared.

---

## 6. Prioritized action plan

**Phase 1 — Cleanup (1–2 days, low risk)**
- Delete duplicate components (Section 3).
- Remove dead features: API Playground, ads (if unused), `admin/missions`.
- Fix the `mythic` rarity DB bug.
- Replace secrets in `.env.local.example`.

**Phase 2 — Consolidate (3–5 days)**
- Merge 5 data-view pages → one Insights page.
- Merge 5 admin messaging tools → one Messaging section.
- Pick one leaderboard, one badge system.
- Decide on projects/tasks (keep or cut).

**Phase 3 — Focus (ongoing)**
- Cut blog CMS and wallpapers to separate concerns.
- Add tests for billing + habit completion + rewards.
- Reassess extension API and PDF export against real usage.

---

## 7. The one question to answer

**"What is this app?"**

If the answer is *"the best habit tracker"*, then ~40% of what's built is a
distraction from that and should be cut or deferred. If the answer is
*"a productivity/gamification SaaS platform"*, then the scope is justified — but
then you need a team and a test suite to match, not a solo maintainer.

My honest recommendation: **be a focused habit tracker.** Cut hard, ship a tight
core, and add back only what users ask for. The engineering quality is already
there; the discipline now needs to be about saying no to features.
