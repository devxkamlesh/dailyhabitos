# 02 · Architecture

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | **Next.js 16** (App Router, Turbopack), **React 19** |
| Language | **TypeScript** |
| Styling | **Tailwind CSS v4**, `tailwind-merge`, `class-variance-authority` |
| UI / motion | `framer-motion`, `lucide-react`, Radix primitives, `recharts` |
| Backend | **Supabase** (Postgres, Auth, RLS) via `@supabase/ssr` + `@supabase/supabase-js` |
| State | React hooks |
| Email | **Resend** |
| Push | **web-push** (VAPID) |
| Auth extras | `otpauth` + `qrcode` for TOTP 2FA |
| Validation | `zod` |
| PWA | `public/sw.js`, `public/manifest.json`, `/offline` |

## Folder layout

```
src/
  app/
    (app)/            # Authenticated user app (shares the app shell layout)
      analytics/      # Insights: score, streaks, best days, focus, moods and badges on one page
      dashboard/      # Main overview
      habits/  focus/  journal/
      profile/  feedback/  settings/
    (admin)/admin/    # Admin panel (8 grouped sections)
    (auth)/  (public)/ # Auth screens + marketing/blog
    api/              # Route handlers (REST-style endpoints) incl. api/cron/*
  components/
    features/         # Feature-scoped UI (dashboard, insights, ...)
    layout/           # Sidebar, Header, MobileBottomNav, ...
    admin/            # AdminSidebar, AdminHeader
    shared/  ui/       # Reusable building blocks
  lib/
    habits/           # Habits: rules, storage, input checks, wording
    reminders/        # Reminders: times, sending, devices
    focus/            # Focus timer: storage and the sound at the end
    journal/          # Journal: storage, search, saving while somebody writes
    hooks/            # Data hooks (use-leaderboard, use-social-leaderboard, ...)
    middleware/       # rate-limit, auth, logging
    supabase/         # Server + client Supabase factories
    config/  api/     # constants, API client
  middleware.ts       # Route protection + feature flags
supabase/
  migrations-v4/      # Target performance-first schema (000 → 021)
docs/                 # This documentation
```

## Route groups

Next.js **route groups** (parenthesized folders) are used to share layouts
**without affecting the URL**:

- `(app)` — wraps all authenticated pages in the app shell (sidebar/header).
- `(admin)` — the admin panel shell.

## Data flow

- **Server Components** fetch data directly from Supabase (with the SSR cookie
  client for RLS, or the service-role client for cross-user reads like the global
  leaderboard) and pass it to **Client Components** as initial props.
- **Client Components** use hooks in `lib/hooks/*` that call REST endpoints under
  `src/app/api/*` for interactive updates.
- **Services** in `lib/services/*` hold the domain logic and are the single source of truth for
  business rules.

## Focus timer and journal

- **The timer runs in the database.** `focus_session.ends_at` says when it is over, and the browser only shows it. Whoever
  comes first after that moment ends it: an open page, the next page load, or `lib/jobs.ts`, which also sends the
  notification. One statement in `lib/focus/store.ts` ends the session and gives the habit its minutes or its tick, so it
  cannot count twice.
- **The journal saves while somebody writes.** `lib/journal/keeper.ts` holds each open day and tries again when a save
  fails. Every save says which version it was written on. If another device was faster, the person chooses.
- **Insights** are counted in `lib/habits/insights.ts`, from the rules in `lib/habits/rules.ts`. Nothing of it is stored.

## Phone

- **Without internet:** `public/sw.js` keeps the `/offline` page, its files and the icons, and shows that page when an app
  page cannot be loaded. App pages themselves are never kept, because they hold somebody's habits. In `npm run dev` it
  only handles reminders.
- **Ticks:** every tick is first written to the browser's own database (`lib/habits/device.ts`) and then sent in batches to
  `PUT /api/habits/ticks` (`lib/habits/send.ts`). It stays there until the server has answered, so none is lost. Sending one
  twice changes nothing. A late tick says how long ago it was made, and the newest change wins.
- **Reminders:** `reminder.next_at` holds the next moment, worked out by the SQL function `next_time` in the person's time
  zone. `lib/jobs.ts` runs inside the server, sleeps until the next one and calls `sendDueReminders`. That moves
  `next_at` on *before* sending, so two servers never send the same reminder twice.
- A device belongs to the login that turned reminders on. Logging out, or being logged out, stops them.

## Habits

- `lib/habits/rules.ts` works out streaks, scores and badges from the schedule and the ticks. Nothing of that is stored.
- `lib/habits/store.ts` is the only place that reads or writes the habit tables, always for one account.
- The app layout loads all habits once and gives them to `HabitsProvider`. Every screen reads them with `useHabits()`,
  so a tick changes all numbers at once. Ticks are shown first and sent afterwards, one after the other for each day.
- "Today" is `dayIn(user.timeZone)`, never the date of the server.

## Auth & protection

- Supabase Auth with optional **TOTP 2FA** (`otpauth`, secrets encrypted with
  `TWO_FACTOR_ENCRYPTION_KEY`).
- `src/middleware.ts` enforces `PROTECTED_ROUTES` and `FEATURE_FLAG_ROUTES`.
- Admin routes additionally honor an optional `ADMIN_IP_ALLOWLIST`.

## Cross-cutting middleware

- **Rate limiting** (`lib/middleware/rate-limit.ts`) — currently DB-backed
  (`rate_limit_bucket`) with an in-memory fallback; slated to move to the edge in
  v4 (see the cleanup tracker, item 3.6).
- **Logging** (`lib/middleware/logging.ts`) — structured security/audit events.
