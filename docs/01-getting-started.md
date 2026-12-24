# 01 · Getting Started

## Prerequisites

- **Node.js** 20+ (Next.js 16 requires a modern runtime)
- **npm** (the repo ships a `package-lock.json`)
- An empty Postgres database, such as [Neon](https://neon.tech). Or use the local one below.
- Optional integrations: **Resend** (email),
  a **VAPID** key (reminders on phones), made with one command

## 1. Install

```bash
npm install
```

## 2. Configure environment

Copy the example and fill in real values:

```bash
cp .env.local.example .env.local
```

Key variables (see `.env.local.example` for the full list and rotation notes):

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | The Postgres address |
| `SESSION_SECRET` | Signs the login cookie, at least 32 characters |
| `NEXT_PUBLIC_APP_URL` | Must match the address you open: used in emails and by Google login |
| `TWO_FACTOR_ENCRYPTION_KEY` | Encrypts two-step login secrets (32 bytes, base64) |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | Email. Without a key, `npm run dev` prints each email in the terminal |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google login. Without them the button is hidden |
| `CRON_SECRET` | Protects `/api/cron/*` |
| `VAPID_PRIVATE_KEY` | Reminders on phones and computers |

> ⚠️ The keys that were committed in earlier history must be **rotated** —
> the example file now only holds placeholders.

## 3. Set up the database

```bash
npm run db:setup    # builds every table in the empty database from DATABASE_URL
npm run db:status   # shows which files in db/migrations have been applied
```

To work without an online database, run `npm run db:local` in a second terminal and use the address it prints.

## 4. Run locally

```bash
npm run dev        # Next.js dev server (Turbopack) on http://localhost:3000
```

## Useful scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (`eslint-config-next`) |
| `npm run type-check` | `tsc --noEmit` — type safety, no emit |
| `npm run test:unit` | Jest unit tests |
| `npm run test:e2e` | Browser tests of the built app (run `npm run build` first). Uses a temporary database, sends nothing |
| `npm run verify:security` | Run the security verification script |

> Rate limiting is **skipped in development** (`NODE_ENV=development`), so local
> API calls won't be throttled.
