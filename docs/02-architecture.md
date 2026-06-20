# 02 · Architecture

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | **Next.js 16** (App Router, Turbopack), **React 19** |
| Language | **TypeScript** |
| Styling | **Tailwind CSS v4**, `tailwind-merge`, `class-variance-authority` |
| UI / motion | `framer-motion`, `lucide-react`, Radix primitives, `recharts` |
| Backend | **Supabase** (Postgres, Auth, RLS) via `@supabase/ssr` + `@supabase/supabase-js` |
| State | `zustand`, React hooks |
| Payments | **Razorpay** |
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
      (insights)/     # Insights area — tabbed: progress, streak, history, analytics
      dashboard/      # Main overview
      habits/  focus/  journal/  tasks/
      achievements/  inventory/  shop/  leaderboard/  friends/
      profile/  subscription/  notifications/  feedback/  settings/
    (admin)/admin/    # Admin panel (8 grouped sections)
    (auth)/  (public)/ # Auth screens + marketing/blog
    api/              # Route handlers (REST-style endpoints) incl. api/cron/*
  components/
    features/         # Feature-scoped UI (dashboard, insights, leaderboard, ...)
    layout/           # Sidebar, Header, MobileBottomNav, ...
    admin/            # AdminSidebar, AdminHeader
    shared/  ui/  ads/ # Reusable building blocks
  lib/
    services/         # Domain logic (habit, streak, notification, auth, ...)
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
- **Services** in `lib/services/*` hold the domain logic (e.g. `streak-service`,
  `habit-service`, `notification-service`) and are the single source of truth for
  business rules.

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
