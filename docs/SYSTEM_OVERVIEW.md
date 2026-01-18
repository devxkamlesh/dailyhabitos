# System Overview - Daily Habitos

**Version:** 1.0.0  
**Last Updated:** January 19, 2026  
**Status:** Production Ready

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Tech Stack](#tech-stack)
3. [High-Level Architecture](#high-level-architecture)
4. [Core Features](#core-features)
5. [Data Flow](#data-flow)
6. [Authentication Flow](#authentication-flow)
7. [Deployment Model](#deployment-model)
8. [System Boundaries](#system-boundaries)

---

## Executive Summary

**Daily Habitos** is a full-stack habit tracking and gamification platform built with Next.js 16, React 19, and Supabase. The system enables users to:

- Track daily habits with streaks and analytics
- Earn XP, coins, and achievements through gamification
- Access premium features via subscription plans (Razorpay)
- Receive push notifications and email reminders
- Compete on leaderboards and connect with friends
- Journal daily reflections and mood tracking
- Use Pomodoro-style focus sessions

### Key Metrics

| Metric | Value |
|--------|-------|
| **Database Tables** | 73 tables (V3 schema) |
| **API Endpoints** | 100+ REST endpoints |
| **Frontend Routes** | 50+ pages |
| **Authentication** | Supabase Auth (JWT) |
| **Payment Gateway** | Razorpay (India-focused) |
| **Deployment** | Vercel (Edge Functions) |
| **Database** | PostgreSQL 15+ (Supabase) |

---

## Tech Stack

### Frontend

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND STACK                        │
├─────────────────────────────────────────────────────────┤
│ Framework:      Next.js 16 (App Router)                 │
│ UI Library:     React 19                                │
│ Language:       TypeScript 5.7                          │
│ Styling:        Tailwind CSS 4.1                        │
│ State:          Zustand 5.0                             │
│ Forms:          Zod 3.25 (validation)                   │
│ Charts:         Recharts 3.6                            │
│ Animations:     Framer Motion 12.23                     │
│ Icons:          Lucide React 0.561                      │
│ UI Components:  Radix UI (headless)                     │
└─────────────────────────────────────────────────────────┘
```

### Backend

```
┌─────────────────────────────────────────────────────────┐
│                    BACKEND STACK                         │
├─────────────────────────────────────────────────────────┤
│ Runtime:        Node.js 22 (Vercel Edge)                │
│ Framework:      Next.js API Routes                      │
│ Database:       PostgreSQL 15+ (Supabase)               │
│ ORM:            Supabase Client (direct SQL)            │
│ Auth:           Supabase Auth (JWT)                     │
│ Storage:        Supabase Storage                        │
│ Email:          Resend API                              │
│ Push:           Web Push API (VAPID)                    │
│ Payments:       Razorpay SDK 2.9                        │
│ Validation:     Zod 3.25                                │
└─────────────────────────────────────────────────────────┘
```

### Infrastructure

```
┌─────────────────────────────────────────────────────────┐
│                  INFRASTRUCTURE                          │
├─────────────────────────────────────────────────────────┤
│ Hosting:        Vercel (Edge Network)                   │
│ Database:       Supabase (managed PostgreSQL)           │
│ CDN:            Vercel Edge Network                     │
│ DNS:            Vercel DNS                              │
│ SSL:            Auto (Let's Encrypt)                    │
│ Monitoring:     Vercel Analytics                        │
│ Logs:           Vercel Logs + Supabase Logs            │
│ Cron Jobs:      Vercel Cron                             │
└─────────────────────────────────────────────────────────┘
```

### External Services

| Service | Purpose | Status |
|---------|---------|--------|
| **Supabase** | Database, Auth, Storage | ✅ Active |
| **Razorpay** | Payment processing | ⚠️ Not configured |
| **Resend** | Transactional emails | ⚠️ Optional |
| **Web Push** | Browser notifications | ⚠️ Optional |
| **Google Analytics** | User analytics | ⚠️ Optional |

---

## High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                         USER DEVICES                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │ Desktop  │  │  Mobile  │  │  Tablet  │  │   PWA    │        │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘        │
└───────┼─────────────┼─────────────┼─────────────┼───────────────┘
        │             │             │             │
        └─────────────┴─────────────┴─────────────┘
                      │
                      ▼
┌──────────────────────────────────────────────────────────────────┐
│                      VERCEL EDGE NETWORK                          │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                    Next.js Application                      │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │ │
│  │  │   Frontend   │  │  API Routes  │  │  Middleware  │    │ │
│  │  │  (React 19)  │  │  (REST API)  │  │   (Auth)     │    │ │
│  │  └──────────────┘  └──────────────┘  └──────────────┘    │ │
│  └────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
                      │
                      ▼
┌──────────────────────────────────────────────────────────────────┐
│                      SUPABASE PLATFORM                            │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐    │
│  │   PostgreSQL   │  │  Supabase Auth │  │    Storage     │    │
│  │   (Database)   │  │     (JWT)      │  │   (Files)      │    │
│  └────────────────┘  └────────────────┘  └────────────────┘    │
└──────────────────────────────────────────────────────────────────┘
                      │
                      ▼
┌──────────────────────────────────────────────────────────────────┐
│                    EXTERNAL SERVICES                              │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌──────────┐  │
│  │  Razorpay  │  │   Resend   │  │  Web Push  │  │ Analytics│  │
│  │ (Payments) │  │  (Email)   │  │  (Notif)   │  │   (GA)   │  │
│  └────────────┘  └────────────┘  └────────────┘  └──────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

### Architecture Layers

| Layer | Technology | Responsibility |
|-------|------------|----------------|
| **Presentation** | React 19 + Tailwind | UI rendering, user interactions |
| **Application** | Next.js App Router | Routing, SSR, API endpoints |
| **Business Logic** | TypeScript Services | Core business rules, validation |
| **Data Access** | Supabase Client | Database queries, RLS policies |
| **Persistence** | PostgreSQL | Data storage, transactions |
| **Authentication** | Supabase Auth | User auth, JWT tokens |
| **Authorization** | RLS Policies | Row-level security |

---

## Core Features

### 1. Habit Tracking System

```
┌─────────────────────────────────────────────────────────┐
│                   HABIT TRACKING                         │
├─────────────────────────────────────────────────────────┤
│ • Create/Edit/Delete habits                             │
│ • Boolean & Numeric habit types                         │
│ • Custom scheduling (daily, weekdays, custom days)      │
│ • Time windows (start/end time)                         │
│ • Reminders (push + email)                              │
│ • Categories & tags                                     │
│ • Streak tracking (current & longest)                   │
│ • Completion history                                    │
│ • Analytics & insights                                  │
└─────────────────────────────────────────────────────────┘
```

### 2. Gamification System

```
┌─────────────────────────────────────────────────────────┐
│                   GAMIFICATION                           │
├─────────────────────────────────────────────────────────┤
│ • XP & Leveling (1-100+)                                │
│ • Coins & Gems (virtual currency)                       │
│ • Achievements (28 definitions)                         │
│ • Badges (plan-based + earned)                          │
│ • Streak milestones                                     │
│ • Leaderboards (XP, streak, level)                      │
│ • Virtual shop (themes, avatars, power-ups)            │
│ • Daily rewards                                         │
└─────────────────────────────────────────────────────────┘
```

### 3. Subscription System

```
┌─────────────────────────────────────────────────────────┐
│                   SUBSCRIPTIONS                          │
├─────────────────────────────────────────────────────────┤
│ Plans:                                                  │
│   • Free: 5 habits, basic features                      │
│   • Pro: 20 habits, advanced analytics                  │
│   • Premium: Unlimited, all features                    │
│                                                         │
│ Payment:                                                │
│   • Razorpay integration                                │
│   • Monthly & yearly billing                            │
│   • Coupon support                                      │
│   • Webhook verification                                │
│   • Auto-renewal                                        │
└─────────────────────────────────────────────────────────┘
```

### 4. Social Features

```
┌─────────────────────────────────────────────────────────┐
│                   SOCIAL FEATURES                        │
├─────────────────────────────────────────────────────────┤
│ • Friend system (add, accept, block)                    │
│ • Public profiles (username-based)                      │
│ • Leaderboards (global & friends)                       │
│ • Privacy controls (public/friends/private)             │
│ • Profile sharing                                       │
│ • Activity heatmap                                      │
└─────────────────────────────────────────────────────────┘
```

### 5. Additional Features

- **Focus Sessions**: Pomodoro timer with habit linking
- **Journal**: Daily reflections with mood tracking
- **Analytics**: Charts, trends, completion rates
- **Notifications**: Push + email reminders
- **Admin Panel**: User management, analytics, feature flags
- **Blog System**: CMS with categories, comments, SEO
- **Status Page**: Service health monitoring

---

## Data Flow

### Habit Completion Flow

```
┌──────────┐
│  User    │
│  Action  │
└────┬─────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│ 1. Frontend: Complete Habit Button Click                 │
│    POST /api/habits/[id]/complete                        │
└────┬─────────────────────────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│ 2. Middleware: Auth Check                                │
│    - Verify JWT token                                    │
│    - Check user ban status                               │
│    - Check feature flags                                 │
└────┬─────────────────────────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│ 3. API Route: /api/habits/[id]/complete                  │
│    - Validate request (Zod)                              │
│    - Check habit ownership                               │
│    - Check if already completed today                    │
└────┬─────────────────────────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│ 4. Database Transaction (Atomic)                         │
│    BEGIN;                                                │
│    - INSERT habit_completion                             │
│    - UPDATE habit_streak (current_streak++)              │
│    - INSERT reward_transaction (XP)                      │
│    - UPDATE reward_balance (xp += earned)                │
│    - CHECK level up                                      │
│    - CHECK achievements                                  │
│    COMMIT;                                               │
└────┬─────────────────────────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│ 5. Response to Frontend                                  │
│    {                                                     │
│      success: true,                                      │
│      xp_earned: 10,                                      │
│      coins_earned: 5,                                    │
│      streak_bonus: 2,                                    │
│      new_streak: 7                                       │
│    }                                                     │
└────┬─────────────────────────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│ 6. Frontend: Update UI                                   │
│    - Show success animation                              │
│    - Update habit card                                   │
│    - Update XP bar                                       │
│    - Show level up modal (if applicable)                 │
└──────────────────────────────────────────────────────────┘
```

### Payment Flow

```
┌──────────┐
│  User    │
│  Clicks  │
│ Upgrade  │
└────┬─────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│ 1. Frontend: Select Plan                                 │
│    POST /api/billing/create-order                        │
│    { plan: "pro", duration: 12 }                         │
└────┬─────────────────────────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│ 2. API: Create Razorpay Order                            │
│    - Calculate amount (with coupon if any)               │
│    - Create order in Razorpay                            │
│    - Store order in payment_order table                  │
│    - Return order_id to frontend                         │
└────┬─────────────────────────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│ 3. Frontend: Open Razorpay Checkout                      │
│    - Show payment modal                                  │
│    - User enters card details                            │
│    - Razorpay processes payment                          │
└────┬─────────────────────────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│ 4. Razorpay: Payment Success Callback                    │
│    - Returns payment_id, order_id, signature             │
│    - Frontend calls /api/billing/verify                  │
└────┬─────────────────────────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│ 5. API: Verify Payment                                   │
│    - Verify Razorpay signature (HMAC SHA256)             │
│    - Update payment_order status                         │
│    - Create payment_transaction record                   │
│    - Create/update user_subscription                     │
│    - Send confirmation email                             │
└────┬─────────────────────────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────────────────────────┐
│ 6. Webhook: Razorpay Confirmation (Backup)               │
│    POST /api/billing/webhook                             │
│    - Verify webhook signature                            │
│    - Idempotency check (prevent double processing)       │
│    - Update subscription if not already done             │
└──────────────────────────────────────────────────────────┘
```

---

## Authentication Flow

### Sign Up Flow

```
1. User submits email + password
   ↓
2. POST /api/auth/signup
   ↓
3. Supabase Auth creates user
   ↓
4. Trigger: create_user_profile()
   - Creates user record
   - Creates user_profile
   - Creates user_setting
   - Creates reward_balance
   ↓
5. Send verification email
   ↓
6. User clicks verification link
   ↓
7. Redirect to /dashboard
```

### Login Flow

```
1. User submits email + password
   ↓
2. POST /api/auth/login
   ↓
3. Supabase Auth validates credentials
   ↓
4. Returns JWT access token + refresh token
   ↓
5. Store tokens in httpOnly cookies
   ↓
6. Middleware validates token on each request
   ↓
7. RLS policies enforce data access
```

### Session Management

```
┌─────────────────────────────────────────────────────────┐
│                   SESSION LIFECYCLE                      │
├─────────────────────────────────────────────────────────┤
│ 1. Login: JWT token issued (1 hour expiry)             │
│ 2. Middleware: Validates token on each request         │
│ 3. Auto-refresh: Token refreshed before expiry         │
│ 4. Logout: Token invalidated, cookies cleared          │
│ 5. Ban check: Middleware checks is_banned flag         │
└─────────────────────────────────────────────────────────┘
```

### Authorization Layers

| Layer | Mechanism | Purpose |
|-------|-----------|---------|
| **Middleware** | JWT validation | Protect routes, check ban status |
| **RLS Policies** | PostgreSQL policies | Row-level data access control |
| **API Guards** | Service role checks | Admin-only operations |
| **Feature Flags** | Database flags | Plan-based feature access |

---

## Deployment Model

### Vercel Deployment

```
┌──────────────────────────────────────────────────────────┐
│                   VERCEL DEPLOYMENT                       │
├──────────────────────────────────────────────────────────┤
│ Trigger:     Git push to main branch                     │
│ Build:       npm run build (Next.js)                     │
│ Deploy:      Vercel Edge Network (global CDN)            │
│ Env Vars:    Stored in Vercel dashboard                  │
│ Domains:     dailyhabitos.online (custom)                │
│ SSL:         Auto-provisioned (Let's Encrypt)            │
│ Cron:        Vercel Cron (blog publishing)               │
└──────────────────────────────────────────────────────────┘
```

### Build Process

```bash
# 1. Install dependencies
npm install

# 2. Type check
tsc --noEmit

# 3. Build Next.js
next build
  - Static pages pre-rendered
  - API routes bundled
  - Assets optimized

# 4. Deploy to Vercel
  - Upload build artifacts
  - Configure edge functions
  - Update DNS
  - Invalidate CDN cache
```

### Environment Variables

**Required:**
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_KEY`

**Optional:**
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`
- `RESEND_API_KEY`
- `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`
- `CRON_SECRET`

See `/docs/ENV_VARS.md` for complete list.

---

## System Boundaries

### What the System Does

✅ **In Scope:**
- Habit tracking with streaks
- Gamification (XP, levels, achievements)
- Subscription management (Razorpay)
- Social features (friends, leaderboards)
- Focus sessions (Pomodoro)
- Journal entries
- Push notifications
- Email notifications
- Admin panel
- Blog CMS
- Status page

### What the System Does NOT Do

❌ **Out of Scope:**
- Mobile native apps (iOS/Android)
- Offline-first functionality
- Real-time collaboration
- Video/audio content
- AI-powered insights (not yet implemented)
- Third-party integrations (Google Calendar, etc.)
- SMS notifications
- Multi-language support (English only)

### Performance Targets

| Metric | Target | Current |
|--------|--------|---------|
| **Page Load** | < 2s | ✅ ~1.5s |
| **API Response** | < 500ms | ✅ ~200ms |
| **Database Query** | < 100ms | ✅ ~50ms |
| **Uptime** | 99.9% | ⚠️ TBD |

### Scalability Limits

| Resource | Limit | Notes |
|----------|-------|-------|
| **Users** | 100K+ | Supabase free tier: 500MB DB |
| **Habits/User** | Plan-based | Free: 5, Pro: 20, Premium: ∞ |
| **API Calls** | Rate limited | 100 req/min per user |
| **Storage** | 1GB | Supabase free tier |

---

## Next Steps

1. **Read Architecture Documentation**: `/docs/ARCHITECTURE.md`
2. **Setup Development Environment**: `/docs/SETUP.md`
3. **Review API Reference**: `/docs/API_REFERENCE.md`
4. **Understand Database Schema**: `/docs/DATABASE.md`
5. **Check Security Guidelines**: `/docs/SECURITY.md`

---

**Document Version:** 1.0.0  
**Last Updated:** January 19, 2026  
**Maintained By:** Development Team
