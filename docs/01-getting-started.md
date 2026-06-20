# 01 · Getting Started

## Prerequisites

- **Node.js** 20+ (Next.js 16 requires a modern runtime)
- **npm** (the repo ships a `package-lock.json`)
- A **Supabase** project (Postgres + Auth)
- Optional integrations: **Razorpay** (payments), **Resend** (email),
  **VAPID** keys (web push)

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
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase client (browser) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side full DB access — **keep secret** |
| `NEXT_PUBLIC_APP_URL` | Must match your deployment URL |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` | Payments |
| `CRON_SECRET` | Protects `/api/cron/*` endpoints (`openssl rand -hex 32`) |
| `TWO_FACTOR_ENCRYPTION_KEY` | AES-256-GCM key for 2FA secrets (`openssl rand -base64 32`) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Web push notifications |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | Transactional + marketing email |

> ⚠️ The keys that were committed in earlier history must be **rotated** —
> the example file now only holds placeholders.

## 3. Set up the database

Apply the Supabase migrations in order. For a fresh/permanent reset, use the
clean **v4** schema:

```
supabase/migrations-v4/   # 000 → 021 (+ README) — target performance-first schema
```

See [database/v4-design.md](./database/v4-design.md) for the design and
[database/v4-migration-checklist.md](./database/v4-migration-checklist.md) for the
app changes that ship with the reset.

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
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run verify:security` | Run the security verification script |

> Rate limiting is **skipped in development** (`NODE_ENV=development`), so local
> API calls won't be throttled.
