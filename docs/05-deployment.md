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

## Backups

`npm run db:backup` reads the database in `DATABASE_URL` once and saves every table in one file in `habitos-backups` in
your home folder, outside the project. It then reads the file back and shows how many rows each table has. The file
holds personal data: keep it as safe as the database, and never in git.

To restore, put the address of a new, **empty** database in `RESTORE_DATABASE_URL` and run
`npm run db:restore -- <file>`. It refuses a database that has tables, and a file that is damaged or cut off. If anything
fails, nothing is changed. Nothing runs this by itself yet.

## Security headers

They are in `next.config.mjs`. The Content-Security-Policy names every outside address a page may load from, so a new
outside service has to be added there first. `tests/e2e/security.spec.ts` fails when a page needs something it forbids.

## Jobs

The server itself sends reminders on time, and every hour deletes accounts whose 7 days are over (`src/lib/jobs.ts`).
Nothing has to be set up, as long as the server keeps running, as it does with Docker.

On a host that stops the server between visits, such as Vercel, this is off (or turn it off with `RUN_JOBS=off`). There, let
a scheduler call these with `Authorization: Bearer <CRON_SECRET>`:

| Endpoint | How often |
| --- | --- |
| `/api/cron/reminders` | Every minute |
| `/api/cron/accounts` | Every hour |

`/api/cron/accounts` also deletes newsletter addresses that never confirmed.

## Phone

- Reminders, the home screen and ticking without internet need **https**. Only `localhost` works without.
- Make `VAPID_PRIVATE_KEY` once and keep it. Changing it stops reminders on every device.
- Every build gets its own name, so phones pick up a new version by themselves. Set `HABITOS_BUILD` to choose it.

## Post-deploy checks

1. Sign up, open the link in the email, reset the password, and turn on two-step login.
2. Run `npm run db:setup`, make yourself owner with `npm run admin:add`, and look at System health in the admin area.
3. `/api/cron/accounts` returns 200 with the correct `CRON_SECRET` (401 without).
4. On a phone: put it on the home screen, turn on reminders, and send the test one from Settings.
5. Airplane mode on, tick, airplane mode off: the tick is there on another device.
