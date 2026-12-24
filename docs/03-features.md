# 03 · Features

The product is a **focused habit tracker**. Everything in it is free. Routes below are the authenticated app (`(app)` group).

## Core

| Feature | Route | Notes |
| --- | --- | --- |
| **Dashboard** | `/dashboard` | Single overview: greeting, quick stats (completed, completion %, streak, focus), 30-day chart, monthly tracker, today's habits |
| **Habits** | `/habits`, `/habits/new`, `/habits/[id]` | Create/edit habits (boolean or numeric targets), categories, reminders, focus requirement |
| **Focus Timer** | `/focus` | Pomodoro-style focus sessions tied to habits |
| **Journal** | `/journal` | Daily journal entries |

## Insights (unified tabbed area)

All under one **Insights** nav entry; URLs unchanged:

| Tab | Route | Notes |
| --- | --- | --- |
| Streak | `/streak` | Current/longest streak, the six badges |
| History | `/history` | Last 7 days of completions + focus sessions |
| Analytics | `/analytics` | Advanced analytics. `/progress` redirects here |

## Badges

| Feature | Route | Notes |
| --- | --- | --- |
| **Badges/Achievements** | `/achievements` | Six streak badges, worked out from the longest streak (`src/lib/badges.ts`) |

## Account

| Feature | Route | Notes |
| --- | --- | --- |
| **Profile** | `/profile` | Display name, avatar |
| **Notifications** | `/notifications` | In-app + push (VAPID) |
| **Settings** | `/settings`, `/settings/security` | Preferences, 2FA management |
| **Feedback** | `/feedback` | Submit feedback / feature requests |

## Public / marketing

- Marketing site + **Blog CMS** (real, SEO-wired: admin editor, RSS/Atom feeds,
  `blog_*` tables). Kept intentionally.
- **PWA**: installable, service worker, offline shell, app icons.

## Removed during cleanup

These were dead mocks or off-topic and were removed (see the cleanup tracker):
API Playground, onboarding + habit templates, in-memory `projects`,
`admin/reports` & `admin/missions` mocks, wallpapers, duplicate badge service,
duplicate footer/error-boundary/hero components.

## Removed in the rebuild (phase 1)

Shop, coins, inventory, levels and XP, daily bonus, adverts, coupons,
leaderboards, friends, tasks, paid plans, My Roadmap and public profiles. The
full old version is at the git tag `before-rebuild`. See
[06-rebuild-plan.md](./06-rebuild-plan.md).
