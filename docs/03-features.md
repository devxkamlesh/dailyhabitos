# 03 · Features

The product is a **focused habit tracker** with light gamification and social
features. Routes below are the authenticated app (`(app)` group).

## Core

| Feature | Route | Notes |
| --- | --- | --- |
| **Dashboard** | `/dashboard` | Single overview: greeting, quick stats (completed, completion %, streak, focus), 30-day chart, monthly tracker, today's habits/tasks/events |
| **Habits** | `/habits`, `/habits/new`, `/habits/[id]` | Create/edit habits (boolean or numeric targets), categories, reminders, focus requirement |
| **Focus Timer** | `/focus` | Pomodoro-style focus sessions tied to habits |
| **Journal** | `/journal` | Daily journal entries |
| **Tasks** | `/tasks` | Lightweight to-dos (real, table-backed) |

## Insights (unified tabbed area)

All under one **Insights** nav entry; URLs unchanged:

| Tab | Route | Notes |
| --- | --- | --- |
| Progress | `/progress` | Level/XP, rewards, milestones, badges summary |
| Streak | `/streak` | Current/longest streak, milestone rewards |
| History | `/history` | Last 7 days of completions + focus sessions |
| Analytics | `/analytics` | Advanced analytics — **Pro/Premium only** (free users redirected) |

## Gamification

| Feature | Route | Notes |
| --- | --- | --- |
| **Badges/Achievements** | `/achievements` | Single badge system (`badgeService` → `/api/badges`) |
| **Shop** | `/shop` | Spend coins on items |
| **Inventory** | `/inventory` | Owned items |
| **Leaderboard** | `/leaderboard` | Tabbed: **Global** (top-50 by XP) and **Friends**. `/social-leaderboard` redirects to `?tab=friends` |

## Social

| Feature | Route | Notes |
| --- | --- | --- |
| **Friends** | `/friends` | Add/manage friends; powers the Friends leaderboard tab |

## Account & billing

| Feature | Route | Notes |
| --- | --- | --- |
| **Profile** | `/profile` | Display name, avatar, leaderboard visibility |
| **Subscription** | `/subscription` | Free / Pro / Premium via Razorpay |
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
