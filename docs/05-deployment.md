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

- `SUPABASE_SERVICE_ROLE_KEY`
- `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- `CRON_SECRET`
- `TWO_FACTOR_ENCRYPTION_KEY`
- `VAPID_PRIVATE_KEY`
- `RESEND_API_KEY`

Make sure `NEXT_PUBLIC_APP_URL` matches the deployed domain (used for redirects,
emails, and OAuth callbacks).

> ⚠️ Rotate any keys that were committed in earlier git history before going live.

## Database

Apply the Supabase migrations. For a clean/permanent reset use the **v4** schema in
`supabase/migrations-v4/` (run `000 → 021` in order). Deploy the matching app
changes from [database/v4-migration-checklist.md](./database/v4-migration-checklist.md)
**at the same time** — the v4 schema drops tables the current code still reads
(e.g. `rate_limit_bucket`, `system_setting`, `user_purchase`).

## Cron jobs

Scheduled endpoints live under `src/app/api/cron/*` and are protected by
`CRON_SECRET`. Trigger them from an external scheduler (e.g. cron service,
GitHub Actions, or Postgres `pg_cron`) with the secret in the request. The admin
**Cron Jobs** page (`/admin/cron-jobs`) is the source of truth for schedules.

Real endpoints:

| Endpoint | Purpose |
| --- | --- |
| `clean-logs` | Prune old log rows |
| `cleanup-orders` | Expire stale/pending orders |
| `daily-bonus` | Grant daily login bonus |
| `habit-reminders` | Send habit reminder notifications |
| `plan-expiry-notifications` | Warn users before plan expiry |
| `process-deletions` | Process scheduled account/data deletions |
| `process-notifications` | Flush queued notifications |
| `process-subscriptions` | Renew/downgrade subscriptions |
| `reset-streaks` | Zero streaks with no recent completion (uses `habit_streak`) |
| `streak-alerts` | Nudge users at risk of losing a streak |
| `weekly-stats` | Aggregate weekly stats |
| `weekly-summary` | Send weekly summary emails |

## PWA

`public/sw.js` plus the manifest and generated icons make the app installable.
Bump the service worker / cache version on releases that change cached assets.

## Post-deploy checks

1. Auth (sign-up, login, 2FA) works against the deployed Supabase project.
2. A Razorpay test payment + webhook reaches `/api/.../webhook`.
3. One cron endpoint returns 200 with the correct `CRON_SECRET` (401 without).
4. Push notifications deliver (valid VAPID keys + subject).
