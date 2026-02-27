---
title: Development Setup Guide
description: Complete step-by-step guide for setting up Daily Habit OS development environment with all required tools and configurations
document_type: setup_guide
version: 2.0.0
last_updated: 2026-01-20
audience:
  - New Developers
  - Contributors
  - DevOps Engineers
estimated_time: 15-30 minutes
difficulty: beginner
prerequisites:
  - Node.js 20.x or higher
  - npm 10.x or higher
  - Git
  - Supabase account
  - Code editor (VS Code recommended)
required_accounts:
  - Supabase (database + auth)
  - Razorpay (payments - optional for dev)
  - Vercel (deployment - optional for dev)
  - Sentry (monitoring - optional for dev)
environment_variables:
  required:
    - NEXT_PUBLIC_SUPABASE_URL
    - NEXT_PUBLIC_SUPABASE_ANON_KEY
    - SUPABASE_SERVICE_ROLE_KEY
  optional:
    - RAZORPAY_KEY_ID
    - RAZORPAY_KEY_SECRET
    - RAZORPAY_WEBHOOK_SECRET
    - TWO_FACTOR_ENCRYPTION_KEY
    - SENTRY_DSN
development_tools:
  - Next.js Dev Server
  - Supabase CLI
  - Postman (API testing)
  - VS Code Extensions (ESLint, Prettier, Tailwind)
related_docs:
  - docs/architecture.md
  - docs/api-reference.md
  - docs/POSTMAN_TESTING_GUIDE.md
  - docs/ENCRYPTION_KEY_SETUP.md
tags:
  - setup
  - development
  - environment
  - configuration
  - getting-started
---

# Development Setup Guide

**Version:** 2.0.0  
**Last Updated:** 2026-01-20  
**Estimated Time:** 15-30 minutes  
**Difficulty:** Beginner

---

## Prerequisites

| Requirement | Version | Purpose |
|-------------|---------|---------|
| Node.js | 20.x or higher | Runtime environment |
| npm | 10.x or higher | Package manager |
| Git | Latest | Version control |
| Supabase Account | - | Database and authentication |
| Code Editor | VS Code recommended | Development |

---

## Quick Start (5 minutes)

### 1. Clone Repository

```bash
git clone https://github.com/devxkamlesh/dailyhabitos.git
cd dailyhabitos
```

### 2. Install Dependencies

```bash
npm install
```

Expected install time: 2-3 minutes on standard connection.

### 3. Environment Configuration

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your credentials (see [Environment Variables](#environment-variables) section).

### 4. Database Setup

1. Create Supabase project at https://supabase.com/dashboard
2. Run migrations in SQL Editor (see [Database Migrations](#database-migrations))
3. Update `.env.local` with Supabase credentials

### 5. Start Development Server

```bash
npm run dev
```

Server starts at http://localhost:3000

---

## Environment Variables

### Required Variables

Copy from `.env.local.example` and update with your values:

#### Supabase (Database & Auth)
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

**Where to find:**
- Dashboard → Project Settings → API
- ⚠️ **CRITICAL:** Service role key has full database access - never commit to git

#### Application URL
```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Change to production URL when deploying.

### Optional Variables

#### Razorpay (Payments)
```env
RAZORPAY_KEY_ID=rzp_test_xxxxx
RAZORPAY_KEY_SECRET=your_secret_here
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxxxx
RAZORPAY_WEBHOOK_SECRET=whsec_xxxxx
```

**Setup:**
1. Create account at https://dashboard.razorpay.com
2. Get keys from Dashboard → Settings → API Keys
3. Use test keys for development

#### Cron Jobs
```env
CRON_SECRET=generate_random_32_char_string
```

**Generate:** `openssl rand -hex 32`

#### Push Notifications (VAPID)
```env
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your_public_key
VAPID_PRIVATE_KEY=your_private_key
VAPID_SUBJECT=mailto:your-email@example.com
```

**Generate:** https://vapidkeys.com/

#### Email (Resend)
```env
RESEND_API_KEY=re_xxxxx
RESEND_FROM_EMAIL=noreply@yourdomain.com
```

**Setup:** https://resend.com/api-keys

#### Google Calendar Integration
```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
NEXT_PUBLIC_GOOGLE_API_KEY=your_api_key
```

**Setup:** Google Cloud Console → APIs & Services → Credentials

#### Analytics
```env
NEXT_PUBLIC_TRACKING_ENABLED=true
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

---

## Database Migrations

### Running Migrations

1. Open Supabase Dashboard → SQL Editor
2. Run migrations in order from `supabase/migrations-v3/`:

```sql
-- Run each file in sequence:
-- 001_extensions.sql
-- 002_identity.sql
-- 003_rewards.sql
-- ... (continue through 019_blog.sql)
```

### Migration Files

| File | Purpose |
|------|---------|
| `000_drop_all.sql` | ⚠️ Drops all tables (use only for fresh start) |
| `001_extensions.sql` | PostgreSQL extensions (uuid, pgcrypto) |
| `002_identity.sql` | User profiles and authentication |
| `003_rewards.sql` | XP, coins, gems, levels |
| `004_habits.sql` | Habit tracking and completions |
| `005_focus.sql` | Focus timer sessions |
| `006_journal.sql` | Daily journal entries |
| `007_shop.sql` | Shop items and purchases |
| `008_social.sql` | Friends and social features |
| `009_billing.sql` | Subscriptions and payments |
| `010_notifications.sql` | Push and email notifications |
| `011_admin.sql` | Admin roles and permissions |
| `012_audit.sql` | Audit logs and API logs |
| `013_marketing.sql` | Campaigns and newsletters |
| `014_support.sql` | Contact forms and feedback |
| `015_api_keys.sql` | API key management |
| `016_functions.sql` | Database functions |
| `017_seed_data.sql` | Initial data (achievements, shop items) |
| `018_tasks.sql` | Task management |
| `019_blog.sql` | Blog posts and categories |

### Verification

After running migrations, verify tables exist:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
```

Expected: 40+ tables

---

## Development Workflow

### Available Scripts

```bash
# Development
npm run dev              # Start dev server with Turbopack
npm run build            # Production build
npm run start            # Start production server

# Code Quality
npm run lint             # Run ESLint
npm run type-check       # TypeScript type checking

# Testing
npm run test:e2e         # Run Playwright E2E tests
npm run test:e2e:ui      # Run tests with UI
npm run test:e2e:headed  # Run tests in headed mode
```

### Port Configuration

Default ports:
- **Development:** 3000
- **Production:** 3000 (or Vercel-assigned)

If port 3000 is in use, Next.js will automatically use 3001.

### Hot Reload

Turbopack provides instant hot module replacement (HMR):
- Changes to `.tsx` files reload instantly
- Changes to `.ts` files reload instantly
- Changes to `.css` files reload instantly
- Changes to `.env.local` require server restart

---

## Project Structure

```
dailyhabitos/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (marketing)/        # Public pages (SSR)
│   │   ├── (auth)/             # Auth pages (SSR)
│   │   ├── (app)/              # Protected app (CSR)
│   │   ├── (admin)/            # Admin panel (CSR)
│   │   └── api/                # API routes
│   │
│   ├── components/
│   │   ├── ui/                 # Base UI components
│   │   ├── features/           # Feature-specific components
│   │   ├── layout/             # Layout components
│   │   ├── shared/             # Shared components
│   │   └── providers/          # Context providers
│   │
│   ├── lib/
│   │   ├── services/           # Business logic
│   │   ├── middleware/         # API middleware
│   │   ├── hooks/              # React hooks
│   │   ├── utils/              # Utility functions
│   │   └── supabase/           # Supabase clients
│   │
│   └── types/                  # TypeScript types
│
├── supabase/
│   └── migrations-v3/          # Database migrations
│
├── docs/                       # Documentation
├── scripts/                    # Utility scripts
└── public/                     # Static assets
```

---

## Common Issues

### Port Already in Use

**Error:** `Port 3000 is already in use`

**Solution:**
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:3000 | xargs kill -9
```

### Supabase Connection Failed

**Error:** `Failed to connect to Supabase`

**Checklist:**
1. Verify `NEXT_PUBLIC_SUPABASE_URL` is correct
2. Verify `NEXT_PUBLIC_SUPABASE_ANON_KEY` is correct
3. Check Supabase project is not paused
4. Verify network connection

### TypeScript Errors

**Error:** Type errors in IDE

**Solution:**
```bash
# Restart TypeScript server in VS Code
Cmd/Ctrl + Shift + P → "TypeScript: Restart TS Server"

# Or run type check
npm run type-check
```

### Module Not Found

**Error:** `Cannot find module 'xyz'`

**Solution:**
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## IDE Configuration

### VS Code (Recommended)

Install extensions:
- ESLint
- Prettier
- Tailwind CSS IntelliSense
- TypeScript and JavaScript Language Features

Workspace settings (`.vscode/settings.json`):
```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.tsdk": "node_modules/typescript/lib"
}
```

---

## Next Steps

1. **Read Architecture:** See `docs/architecture.md`
2. **Review Database Schema:** See `supabase/migrations-v3/DATABASE_SCHEMA_V3.md`
3. **API Documentation:** See `docs/api-reference.md`
4. **Security Guidelines:** See `docs/security.md`

---

## Support

For setup issues:
1. Check this guide's [Common Issues](#common-issues) section
2. Review error logs in terminal
3. Contact: support@dailyhabitos.online
