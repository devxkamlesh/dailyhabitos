# 03 · Features

The product is a **focused habit tracker**. Everything in it is free. Routes below are the authenticated app (`(app)` group).

## Core

| Feature | Route | Notes |
| --- | --- | --- |
| **Dashboard** | `/dashboard` | Single overview: greeting, quick stats (completed, completion %, streak, focus), 30-day chart, monthly tracker, today's habits |
| **Habits** | `/habits`, `/habits/new`, `/habits/[id]` | Create/edit habits (boolean or numeric targets), categories, reminders, focus requirement |
| **Focus Timer** | `/focus` | 15, 25, 45 or 60 minutes. Goes on when the app is closed. Adds its minutes to a habit in minutes, or ticks a yes-or-no habit |
| **Journal** | `/journal` | One entry a day: mood, reflection, gratitude, wins, challenges. Saves while you write, search, any past day can be changed |

## Insights

One page at `/analytics`, for 30 days, 12 weeks or 12 months: consistency score, streak, weekdays, groups, each habit, focus
minutes, moods and the six badges. `/progress`, `/streak`, `/history` and `/achievements` lead there.

## Account

| Feature | Route | Notes |
| --- | --- | --- |
| **Profile** | `/profile` | Display name, avatar |
| **Settings** | `/settings` | Profile, phone and reminders, appearance, security, data |
| **Feedback** | A pop-up in `/settings` | Also in the search. An idea, something broken, or a question. The answer comes by email |

## Public / marketing

- The website, and a **blog** with feeds and a sitemap. Posts are written in the [admin area](./04-admin-panel.md).
- A **newsletter list** that asks for a yes by email first.
- **Phone**: goes on the home screen, opens and ticks without internet, reminders with quiet hours.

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
