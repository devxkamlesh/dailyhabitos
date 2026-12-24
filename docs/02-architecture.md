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
| PWA | `public/sw.js` + manifest + generated icons |

## Folder layout

```
src/
  app/
    (app)/            # Authenticated user app (shares the app shell layout)
      (insights)/     # Insights area — tabbed: analytics, streak, history
      dashboard/      # Main overview
      habits/  focus/  journal/
      achievements/
      profile/  notifications/  feedback/  settings/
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
    services/         # Domain logic still on the old tables (focus, journal, notification)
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
- `(insights)` — wraps `progress`, `streak`, `history`, `analytics`
  in one tabbed "Insights" shell. URLs stay `/progress`, `/streak`, etc., so
  existing links keep working while the pages feel like one unified area.

## Data flow

- **Server Components** fetch data directly from Supabase (with the SSR cookie
  client for RLS, or the service-role client for cross-user reads like the global
  leaderboard) and pass it to **Client Components** as initial props.
- **Client Components** use hooks in `lib/hooks/*` that call REST endpoints under
  `src/app/api/*` for interactive updates.
- **Services** in `lib/services/*` hold the domain logic (e.g. `notification-service`) and are the single source of truth for
  business rules.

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
