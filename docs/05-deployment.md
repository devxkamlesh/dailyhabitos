# 05 · Deployment

## Build

```bash
npm run build      # Next.js production build
npm run start      # Serve the build
```

Before deploying, run the quality gates:

```bash
npm run type-check   # tsc --noEmit
npm run lint         # eslint-config-next
```

## Environment

Set every variable from `.env.local.example` in your host's environment. Critical
server-only secrets (never expose to the browser):

- `DATABASE_URL`
- `SESSION_SECRET`
- `GOOGLE_CLIENT_SECRET`
- `CRON_SECRET`
- `TWO_FACTOR_ENCRYPTION_KEY`
- `VAPID_PRIVATE_KEY`
- `RESEND_API_KEY`

Make sure `NEXT_PUBLIC_APP_URL` matches the deployed domain (used for redirects,
emails, and OAuth callbacks).

> ⚠️ Rotate any keys that were committed in earlier git history before going live.

## Database

Run `npm run db:setup` with the new database's `DATABASE_URL`. It only applies files that were not applied before, so it
is safe to run on every release.

## Cron jobs

Scheduled endpoints live under `src/app/api/cron/*` and are protected by
`CRON_SECRET`. Trigger them from an external scheduler (e.g. cron service,
GitHub Actions, or Postgres `pg_cron`) with `Authorization: Bearer <CRON_SECRET>`.

`accounts` works on the new database. The others still read the old tables until their phase of the
[rebuild plan](./06-rebuild-plan.md).

| Endpoint | Purpose |
| --- | --- |
| `clean-logs` | Prune old log rows |
| `habit-reminders` | Send habit reminder notifications |
| `accounts` | **Every hour.** Deletes accounts whose 7 days are over, and clears expired logins and links |
| `process-notifications` | Flush queued notifications |
| `reset-streaks` | Zero streaks with no recent completion (uses `habit_streak`) |
| `streak-alerts` | Nudge users at risk of losing a streak |
| `weekly-stats` | Aggregate weekly stats |
| `weekly-summary` | Send weekly summary emails |

## PWA

`public/sw.js` plus the manifest and generated icons make the app installable.
Bump the service worker / cache version on releases that change cached assets.

## Post-deploy checks

1. Sign up, open the link in the email, reset the password, and turn on two-step login.
2. `/api/cron/accounts` returns 200 with the correct `CRON_SECRET` (401 without).
3. Push notifications deliver (valid VAPID keys + subject).
