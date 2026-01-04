# Website Architecture Overview

**Last Updated:** December 25, 2025  
**Status:** Production Architecture  
**Framework:** Next.js 14 (App Router)

## Overview

Daily Habit OS is a gamified habit tracking application built with Next.js 14 using the App Router pattern. The architecture follows a strict separation between frontend components and backend services, with all business logic executed server-side.

**Core Principle:** Frontend displays data, backend enforces rules.

## Technology Stack

### Frontend
- **Framework:** Next.js 14 (App Router)
- **UI Library:** React 18 with Server Components
- **Styling:** Tailwind CSS + shadcn/ui components
- **State Management:** React Query (TanStack Query)
- **Forms:** React Hook Form + Zod validation
- **Animations:** Framer Motion

### Backend
- **API Routes:** Next.js Route Handlers
- **Service Layer:** TypeScript services
- **Database:** PostgreSQL (Oracle Cloud hosted)
- **Auth:** Supabase Auth (external service)
- **Caching:** Redis (session, rate limiting)

### Infrastructure
- **Hosting:** Oracle Cloud VM.Standard.A1.Flex
- **Container:** Docker + Docker Compose
- **Reverse Proxy:** Nginx
- **SSL:** Let's Encrypt / Cloudflare

## Application Structure

### Directory Layout
```
src/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Auth pages (login, signup)
│   ├── (dashboard)/       # Protected dashboard pages
│   ├── api/               # API route handlers
│   └── layout.tsx         # Root layout
├── components/            # React components
│   ├── ui/               # shadcn/ui primitives
│   ├── habits/           # Habit-specific components
│   ├── focus/            # Focus timer components
│   ├── shop/             # Shop components
│   └── shared/           # Shared components
├── lib/                   # Core libraries
│   ├── services/         # Business logic services
│   ├── supabase/         # Supabase client config
│   ├── validation/       # Zod schemas
│   └── utils/            # Utility functions
├── hooks/                 # Custom React hooks
├── types/                 # TypeScript definitions
└── styles/               # Global styles
```

## Page Architecture

### Route Groups

#### (auth) - Authentication Pages
- `/login` - User login
- `/signup` - User registration
- `/forgot-password` - Password reset
- `/callback` - OAuth callback handler

#### (dashboard) - Protected Pages
- `/` - Main dashboard
- `/habits` - Habit management
- `/focus` - Focus timer
- `/analytics` - Statistics and charts
- `/shop` - Item shop
- `/billing` - Subscription management
- `/settings` - User settings
- `/admin` - Admin panel (admin only)

### Page Components Pattern

Each page follows consistent structure:
1. **Server Component** - Data fetching, auth check
2. **Client Component** - Interactive UI
3. **Loading State** - Skeleton/spinner
4. **Error Boundary** - Error handling

## Data Flow Architecture

### Read Operations
```
User Action
    ↓
React Query Hook
    ↓
API Route Handler
    ↓
Service Layer
    ↓
Database Query
    ↓
Response → Cache → UI Update
```

### Write Operations
```
User Action
    ↓
Form Submission
    ↓
Client Validation (Zod)
    ↓
API Route Handler
    ↓
Server Validation (Zod)
    ↓
Service Layer
    ↓
Database Transaction
    ↓
Response → Cache Invalidation → UI Update
```

## Authentication Flow

### Supabase Auth Integration
- **Provider:** Supabase Auth (external service)
- **Methods:** Email/password, Google OAuth, GitHub OAuth
- **Session:** JWT stored in HTTP-only cookies
- **Refresh:** Automatic token refresh

### Auth Middleware
- Protects all `/dashboard/*` routes
- Redirects unauthenticated users to `/login`
- Validates session on each request
- Handles token refresh automatically

### Session Management
- Server-side session validation
- Client-side session context
- Automatic logout on expiry
- Cross-tab session sync

## API Architecture

### Route Handler Pattern
All API routes follow consistent structure:
1. Auth validation
2. Input validation (Zod)
3. Service layer call
4. Response formatting
5. Error handling

### API Categories
- **Auth APIs** - 8 endpoints - [[../03-apis/auth|Details]]
- **Habits APIs** - 11 endpoints - [[../03-apis/habits|Details]]
- **Rewards APIs** - 6 endpoints - [[../03-apis/rewards|Details]]
- **Shop APIs** - 8 endpoints - [[../03-apis/shop|Details]]
- **Billing APIs** - 6 endpoints - [[../03-apis/billing|Details]]
- **Admin APIs** - 15+ endpoints - [[../03-apis/admin|Details]]
- **Social APIs** - 12+ endpoints - [[../03-apis/social|Details]]
- **Focus APIs** - 8 endpoints - [[../03-apis/focus|Details]]

See [[../03-apis/api-map|API Endpoint Map]] for complete inventory.

## Service Layer

### Core Services
- **Habit Service** - Habit CRUD, completion, streaks
- **Reward Service** - XP, coins, badges, levels
- **Billing Service** - Plans, payments, feature gating
- **Shop Service** - Items, purchases, inventory
- **Focus Service** - Timer sessions, XP awards
- **Social Service** - Friends, leaderboards, profiles

### Service Principles
- All business logic in services
- Services use service role client (bypasses RLS)
- Services enforce authorization rules
- Services handle transactions atomically

See [[backend|Backend Architecture]] for service details.

## Database Architecture

### PostgreSQL Schema
- **Core Tables:** users, profiles, habits, habit_logs
- **Gamification:** rewards, badges, achievements
- **Commerce:** shop_items, inventory, orders
- **Social:** friends, leaderboard_entries

### Key Patterns
- Soft deletes with `deleted_at` column
- Optimistic locking with `version` column
- Audit trails with `created_at`, `updated_at`
- UUID primary keys

See [[database|Database Schema]] for full schema.

## State Management

### Server State (React Query)
- Automatic caching and invalidation
- Background refetching
- Optimistic updates
- Error retry logic

### Client State (React Context)
- Theme preferences
- UI state (modals, sidebars)
- Form state (React Hook Form)

### Persistent State
- User preferences in database
- Session in HTTP-only cookies
- Theme in localStorage

## Component Architecture

### Component Categories

#### UI Primitives (shadcn/ui)
- Button, Input, Select, Dialog
- Card, Badge, Avatar
- Toast, Tooltip, Popover

#### Feature Components
- HabitCard, HabitList, HabitForm
- FocusTimer, FocusStats
- ShopItem, ShopGrid, CartDrawer
- LeaderboardTable, AchievementCard

#### Layout Components
- DashboardLayout, Sidebar, Header
- PageContainer, Section
- LoadingSpinner, ErrorBoundary

### Component Patterns
- Server Components for data fetching
- Client Components for interactivity
- Composition over inheritance
- Props drilling minimized with context

## Performance Optimizations

### Server-Side
- Server Components reduce client bundle
- Streaming with Suspense boundaries
- Database query optimization
- Redis caching for hot data

### Client-Side
- Code splitting per route
- Image optimization (next/image)
- Font optimization (next/font)
- Lazy loading for heavy components

### Caching Strategy
- React Query cache (5 min stale time)
- Redis cache (session, rate limits)
- CDN caching for static assets
- Browser caching with proper headers

## Security Architecture

### Authentication Security
- HTTP-only cookies for tokens
- CSRF protection
- Secure session management
- OAuth state validation

### API Security
- Input validation on all endpoints
- Rate limiting (Redis-based)
- CORS configuration
- Security headers (Helmet)

### Data Security
- Row Level Security (RLS) on database
- Service layer authorization
- Encrypted sensitive data
- Audit logging

See [[../05-security/checklist|Security Checklist]] for details.

## Error Handling

### Client-Side
- Error boundaries for component errors
- Toast notifications for user feedback
- Form validation errors inline
- Network error retry logic

### Server-Side
- Structured error responses
- Error logging with context
- Graceful degradation
- Health check endpoints

## Monitoring and Observability

### Application Monitoring
- Health check endpoints
- Performance metrics
- Error tracking
- User analytics

### Infrastructure Monitoring
- VM resource monitoring
- Database performance
- Container health
- Network metrics

See [[../02-infrastructure/monitoring|Monitoring Setup]] for details.

## Deployment Architecture

### Container Setup
- Next.js app container
- PostgreSQL container
- Redis container
- Nginx reverse proxy

### Deployment Flow
```
Git Push → GitHub Actions → Build → Test → Deploy → Health Check
```

See [[../02-infrastructure/docker-compose|Docker Compose]] for configuration.

## Scalability Considerations

### Current Architecture (Single VM)
- Suitable for 0-10,000 users
- All services on single Oracle VM
- Vertical scaling available

### Future Scaling Options
- Horizontal scaling with load balancer
- Database read replicas
- Redis cluster
- CDN for global distribution

## Related Documentation

- [[backend|Backend Architecture]]
- [[database|Database Schema]]
- [[../02-infrastructure/oracle-cloud|Oracle Cloud Setup]]
- [[../02-infrastructure/docker-compose|Docker Configuration]]
- [[../03-apis/api-map|API Endpoint Map]]
- [[../05-security/checklist|Security Checklist]]
- [[../06-launch/checklist|Launch Checklist]]

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025
