# Daily Habit OS

Habit tracking, focus sessions, journalling and a rewards economy, built with
Next.js 16 and PostgreSQL 17. Runs on a self-hosted VPS.

- Production: <https://dailyhabitos.online>
- Database browser: <https://studio.dailyhabitos.online>

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, React 19), TypeScript |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL 17, self-hosted on the VPS |
| Data access | `src/lib/db/postgrest.ts` — a PostgREST-shaped query builder over `pg` |
| Auth | Own implementation: opaque sessions, scrypt hashing, Google OAuth (PKCE) |
| Payments | Razorpay |
| Email | Resend |
| Hosting | Docker on a VPS, behind nginx and Cloudflare |

There is no Supabase. Auth, data access and the database are all self-hosted;
`@supabase/*` is not installed. The one remaining reference is
`SUPABASE_SERVICE_ROLE_KEY`, which is still the input to the key that decrypts
existing admin 2FA secrets — see [the caveat below](#the-2fa-key-caveat).

## Running locally

Requires Node 22 or newer and access to the database.

```bash
npm ci
cp .env.local.example .env.local   # then fill in DATABASE_URL and SESSION_SECRET
npm run dev
```

`.env.local.example` documents every variable, including which ones are optional
and what breaks when they are missing. The two that are genuinely required are
`DATABASE_URL` and `SESSION_SECRET`; without the latter the middleware fails
closed and every request redirects to `/login`.

If the database's public port is closed, tunnel to it instead and point
`DATABASE_URL` at `127.0.0.1:5433`:

```bash
ssh -N -L 5433:127.0.0.1:5433 vps-1
```

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development server with Turbopack |
| `npm run build` | Production build (standalone output, for Docker) |
| `npm run type-check` | `tsc --noEmit` |
| `npm run lint` | ESLint. Errors are held at zero; warnings are known debt |
| `npm run test:unit` | Unit tests, no database needed |
| `npm run test:integration` | Integration tests — **connects to the real database** |
| `npm run test:e2e` | Playwright |

## Layout

```
src/
  app/                  routes, grouped by (app) (admin) (auth) (marketing)
  components/           UI, grouped by feature
  lib/
    auth/               sessions, password hashing, Google OAuth
    db/                 postgrest.ts adapter + server.ts client factory
    services/           business logic, one module per domain
    middleware/         shared route middleware
  types/
supabase/migrations-v4/ the schema, 000 -> 027, applied in order
deploy/
  app/                  Docker Compose + nginx for the app
  self-hosted-db/       Docker Compose + pg_hba + nginx for Postgres and Studio
docs/                   architecture, features, admin panel, database
tests/                  unit, integration, e2e
```

## Deployment

The app runs as a Docker container on the VPS, published to `127.0.0.1:3020` and
proxied by nginx. It is not deployed to Vercel; `@vercel/*` packages and
`vercel.json` were removed with the move.

Deploys are triggered by hand from the Actions tab (**Deploy to VPS**), not on
every merge, because the image is built on the server and that CPU is shared with
other projects on the same box.

What the workflow does, and why each part is there:

1. Checks out an exact commit on the server, detached — not a branch, so the
   deployed tree is the reviewed tree.
2. Rebuilds and restarts the container with `APP_VERSION` set to the commit SHA,
   which `/api/health` then reports.
3. Polls `/api/health` for up to 150 seconds. That endpoint checks the database
   connection, so a container that starts but cannot reach Postgres counts as a
   failure.
4. On failure, checks out the previous commit and rebuilds, then exits non-zero.

### First-time server setup

Needs to happen once, before the first deploy:

```bash
# 1. Runtime secrets, deliberately outside the git checkout so `git clean`
#    cannot delete them and `git add` cannot publish them.
mkdir -p /home/ubuntu/dailyhabitos-app
cp deploy/app/.env.example /home/ubuntu/dailyhabitos-app/.env
chmod 600 /home/ubuntu/dailyhabitos-app/.env
# fill it in

# 2. The nginx site. Always test before reloading: a reload applies to every
#    site on this shared host, so a syntax error here takes the others down.
sudo install -m644 deploy/app/nginx-dailyhabitos.conf /etc/nginx/sites-available/dailyhabitos
sudo ln -sfn /etc/nginx/sites-available/dailyhabitos /etc/nginx/sites-enabled/dailyhabitos
sudo nginx -t && sudo systemctl reload nginx

# 3. First build
docker compose -f deploy/app/docker-compose.yml \
  --env-file /home/ubuntu/dailyhabitos-app/.env up -d --build
```

Repository secrets the deploy workflow expects: `VPS_HOST`, `VPS_USER`,
`VPS_SSH_KEY`, `VPS_HOST_KEY`.

### Database migrations

Applied by hand with `psql`, never by the deploy workflow — an automatic
migration on a shared database is how a bad afternoon starts. Order matters:
`supabase/migrations-v4/000` through `027`. See
`deploy/self-hosted-db/README.md`.

## Notes worth reading before changing things

### The 2FA key caveat

`src/lib/services/two-factor-service.ts` derives its AES key from
`sha256(SUPABASE_SERVICE_ROLE_KEY)`. Removing that variable without first setting
`TWO_FACTOR_ENCRYPTION_KEY` **and re-encrypting the stored secrets** locks every
admin out of the panel.

### The query adapter rejects some queries deliberately

`src/lib/db/postgrest.ts` reimplements the PostgREST query surface so the
existing `.from().select()` call sites kept working without a rewrite. It refuses
three things rather than guessing: embedded resource selects (`table(col)`),
nested `.or()`, and an `UPDATE`/`DELETE` with no filter. A silently wrong `OR` is
a data leak, and an unfiltered `DELETE` is worse, so these throw instead.

A number of routes still use embedded selects and currently return empty data as
a result. They are tracked in `docs/migration/`.

### Row-level security is not enforced

All 82 policies exist, and none of them do anything: the app connects as
`dhos_app`, which has `BYPASSRLS`. This is not a regression from Supabase — the
app used the service-role key, which also bypassed RLS. Authorisation is
application-level, in the `.eq('user_id', ...)` on each query.

## Documentation

| Where | What |
|---|---|
| `docs/01-getting-started.md` | Setup |
| `docs/02-architecture.md` | How the pieces fit |
| `docs/03-features.md` | Feature reference |
| `docs/04-admin-panel.md` | Admin panel |
| `docs/05-deployment.md` | Deployment |
| `docs/database/` | Schema and migration notes |
| `deploy/self-hosted-db/README.md` | The database host, Studio, ports, firewall |
