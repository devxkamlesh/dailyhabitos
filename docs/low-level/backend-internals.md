# Backend Internals

**Author:** Kiro (automated)  
**Date:** 2026-01-19  
**Purpose:** Low-level documentation of backend architecture, API routing, middleware execution, service layer, and internal flows

---

## Table of Contents

1. [API Routing Structure](#api-routing-structure)
2. [Middleware Execution Order](#middleware-execution-order)
3. [Authentication Middleware Internals](#authentication-middleware-internals)
4. [Service Layer Architecture](#service-layer-architecture)
5. [Error Handling Flow](#error-handling-flow)
6. [Rate Limiting Algorithm](#rate-limiting-algorithm)
7. [Webhook Handling Logic](#webhook-handling-logic)
8. [Cron Job Execution Flow](#cron-job-execution-flow)

---

## API Routing Structure

### Next.js App Router Convention

All API routes are located in `src/app/api/` using Next.js 13+ App Router conventions.

**Route Structure:**
```
src/app/api/
├── habits/
│   ├── route.ts              → GET /api/habits, POST /api/habits
│   ├── [id]/
│   │   ├── route.ts          → GET/PUT/DELETE /api/habits/:id
│   │   ├── complete/route.ts → POST /api/habits/:id/complete
│   │   └── toggle/route.ts   → POST /api/habits/:id/toggle
│   ├── analytics/route.ts    → GET /api/habits/analytics
│   └── streak/route.ts       → GET /api/habits/streak
├── auth/
│   ├── login/route.ts
│   ├── signup/route.ts
│   └── me/route.ts
├── billing/
│   ├── create-order/route.ts
│   ├── verify/route.ts
│   └── webhook/route.ts
└── ...
```

**Route Handler Pattern:**
```typescript
// src/app/api/habits/route.ts
export async function GET(request: NextRequest) {
  // 1. Middleware runs first (via middleware.ts)
  // 2. Extract user from request
  const user = await getUser(request)
  
  // 3. Call service layer
  const result = await habitService.getAll(user.id)
  
  // 4. Return formatted response
  return NextResponse.json(result)
}
```

### Dynamic Route Parameters

```typescript
// src/app/api/habits/[id]/route.ts
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const habitId = params.id  // Extracted from URL
  // ...
}
```

---

## Middleware Execution Order

### Global Middleware Chain

**File:** `src/middleware.ts`

**Execution Order:**
```
1. Next.js Request
   ↓
2. Supabase Middleware (updateSession)
   ↓
3. Route Matcher (public/protected)
   ↓
4. Auth Check (if protected)
   ↓
5. Ban Check
   ↓
6. Feature Flag Check
   ↓
7. Route Handler
```

**Code Flow:**
```typescript
// src/middleware.ts
export async function middleware(request: NextRequest) {
  // Step 1: Update Supabase session
  const { supabase, response } = createServerClient(request)
  await supabase.auth.getSession()
  
  // Step 2: Check if route is public
  if (isPublicRoute(pathname)) {
    return response
  }
  
  // Step 3: Verify authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.redirect('/login')
  }
  
  // Step 4: Check if user is banned
  const { data: userData } = await supabase
    .from('user')
    .select('is_banned')
    .eq('id', user.id)
    .single()
  
  if (userData?.is_banned) {
    return NextResponse.redirect('/banned')
  }
  
  // Step 5: Feature flag check (if applicable)
  // ...
  
  return response
}
```

### Per-Route Middleware

**File:** `src/lib/middleware/auth.ts`

Each API route can apply additional middleware:

```typescript
// src/app/api/habits/route.ts
import { withAuth } from '@/lib/middleware/auth'
import { withRateLimit } from '@/lib/middleware/rate-limit'
import { withLogging } from '@/lib/middleware/with-logging'

export const GET = withLogging(
  withRateLimit(
    withAuth(async (request, { user }) => {
      // Handler logic
    })
  )
)
```

**Execution Order:**
```
withLogging (outer)
  → withRateLimit
    → withAuth (inner)
      → Handler
```

---

## Authentication Middleware Internals

### Cookie-Based Auth Flow

**File:** `src/lib/middleware/auth.ts`

```typescript
export function withAuth(handler: AuthenticatedHandler) {
  return async (request: NextRequest) => {
    // 1. Create Supabase client with cookies
    const supabase = createServerClient(request)
    
    // 2. Get session from cookie
    const { data: { session }, error } = await supabase.auth.getSession()
    
    if (error || !session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }
    
    // 3. Verify JWT is valid
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      return NextResponse.json(
        { success: false, error: 'Invalid session' },
        { status: 401 }
      )
    }
    
    // 4. Pass user to handler
    return handler(request, { user, supabase })
  }
}
```

### Bearer Token Auth Flow

**Added in:** `src/lib/middleware/auth.ts` (enhancement)

```typescript
// 1. Check for Authorization header
const authHeader = request.headers.get('authorization')

if (authHeader?.startsWith('Bearer ')) {
  const token = authHeader.substring(7)
  
  // 2. Verify JWT using Supabase
  const { data: { user }, error } = await supabase.auth.getUser(token)
  
  if (!error && user) {
    // 3. Token is valid, proceed
    return handler(request, { user, supabase })
  }
}

// 4. Fall back to cookie-based auth
// ...
```

### JWT Validation

**Supabase handles JWT validation internally:**
- Verifies signature using project's JWT secret
- Checks expiration (`exp` claim)
- Validates issuer (`iss` claim)
- Returns user object if valid

**Token Structure:**
```json
{
  "sub": "eeae23fc-1e62-46d5-a8e9-cea6fc93e323",
  "email": "user@example.com",
  "role": "authenticated",
  "iat": 1737331463,
  "exp": 1768867463
}
```

---

## Service Layer Architecture

### Service Pattern

**Location:** `src/lib/services/`

**Purpose:** Encapsulate business logic, database operations, and cross-cutting concerns

**Pattern:**
```typescript
// src/lib/services/habit-service.ts
export const habitService = {
  async getAll(userId: string): Promise<ServiceResult<Habit[]>> {
    try {
      const supabase = getServiceClient()
      
      // 1. Query database
      const { data, error } = await supabase
        .from('habit')
        .select('*')
        .eq('user_id', userId)
        .eq('is_deleted', false)
        .order('sort_order')
      
      if (error) throw error
      
      // 2. Transform data
      const habits = data.map(transformHabit)
      
      // 3. Return result
      return { success: true, data: habits }
    } catch (error) {
      console.error('Error fetching habits:', error)
      return { success: false, error: 'Failed to fetch habits' }
    }
  },
  
  // ... other methods
}
```

### Service Result Pattern

**Type Definition:**
```typescript
type ServiceResult<T> = 
  | { success: true; data: T }
  | { success: false; error: string }
```

**Usage:**
```typescript
const result = await habitService.getAll(userId)

if (!result.success) {
  return NextResponse.json(
    { success: false, error: result.error },
    { status: 500 }
  )
}

return NextResponse.json({ success: true, data: result.data })
```

### Key Services

**1. habit-service.ts**
- `getAll(userId)` - Fetch all habits with today's completion status
- `getById(habitId, userId)` - Fetch single habit
- `create(userId, data)` - Create new habit
- `update(habitId, userId, data)` - Update habit
- `delete(habitId, userId)` - Soft delete habit
- `complete(habitId, userId, options)` - Complete habit (awards XP/coins)
- `toggle(habitId, userId)` - Toggle completion (complete/uncomplete)
- `getLogs(userId, startDate, endDate)` - Fetch completion logs
- `getStreak(userId)` - Calculate current/longest streak
- `getAnalytics(userId)` - Compute analytics (Pro+ only)

**2. billing-service.ts**
- `createOrder(userId, plan, duration, coupon)` - Create Razorpay order
- `verifyPayment(orderId, paymentId, signature)` - Verify webhook signature
- `activateSubscription(userId, plan, duration)` - Activate plan
- `cancelSubscription(userId)` - Cancel subscription
- `getPlan(userId)` - Get current plan

**3. reward-service.ts**
- Behavior inferred from implementation – not explicitly documented.
- Likely handles XP/coin transactions via database functions

**4. auth-service.ts**
- Behavior inferred from implementation – not explicitly documented.
- Likely wraps Supabase Auth SDK

---

## Error Handling Flow

### Error Propagation

```
Service Layer (throws)
  ↓
API Route Handler (catches)
  ↓
Error Sanitizer (sanitizes)
  ↓
JSON Response (returns)
```

### Service Layer Errors

```typescript
// src/lib/services/habit-service.ts
try {
  const { data, error } = await supabase.from('habit').select('*')
  if (error) throw error
  return { success: true, data }
} catch (error) {
  console.error('Error:', error)
  return { success: false, error: 'Failed to fetch habits' }
}
```

### API Route Error Handling

```typescript
// src/app/api/habits/route.ts
export async function GET(request: NextRequest) {
  try {
    const user = await getUser(request)
    const result = await habitService.getAll(user.id)
    
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      )
    }
    
    return NextResponse.json({ success: true, data: result.data })
  } catch (error) {
    console.error('Unhandled error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

### Error Sanitization

**File:** `src/lib/utils/error-sanitizer.ts`

```typescript
export function sanitizeError(error: unknown): string {
  if (error instanceof Error) {
    // Remove sensitive info (stack traces, DB details)
    return error.message.replace(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, '[IP]')
  }
  return 'An unexpected error occurred'
}
```

---

## Rate Limiting Algorithm

### Implementation

**File:** `src/lib/middleware/rate-limit.ts`

**Algorithm:** Sliding Window Counter (database-backed)

**Database Table:** `rate_limit_bucket`
```sql
CREATE TABLE rate_limit_bucket (
  key TEXT PRIMARY KEY,
  count INTEGER,
  window_start BIGINT,
  window_ms BIGINT,
  updated_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ
);
```

**Function:** `check_rate_limit(key, window_ms, max_requests, now)`

**Logic:**
```typescript
export function withRateLimit(
  handler: Handler,
  options: { maxRequests: number; windowMs: number }
) {
  return async (request: NextRequest) => {
    const userId = await getUserId(request)
    const key = `rate_limit:${userId}:${request.nextUrl.pathname}`
    const now = Date.now()
    
    // Call database function
    const { data } = await supabase.rpc('check_rate_limit', {
      p_key: key,
      p_window_ms: options.windowMs,
      p_max_requests: options.maxRequests,
      p_now: now
    })
    
    if (!data.allowed) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Rate limit exceeded',
          retryAfter: Math.ceil((data.reset_time - now) / 1000)
        },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': String(options.maxRequests),
            'X-RateLimit-Remaining': String(data.remaining),
            'X-RateLimit-Reset': String(data.reset_time),
            'Retry-After': String(Math.ceil((data.reset_time - now) / 1000))
          }
        }
      )
    }
    
    return handler(request)
  }
}
```

**Database Function Logic:**
```sql
-- Pseudocode
IF bucket not found THEN
  INSERT new bucket with count=1
ELSIF current_time > reset_time THEN
  RESET bucket, count=1
ELSE
  INCREMENT count
END IF

RETURN (count <= max_requests, remaining, reset_time)
```

---

## Webhook Handling Logic

### Razorpay Payment Webhook

**File:** `src/app/api/billing/webhook/route.ts`

**Flow:**
```
1. Receive POST request
   ↓
2. Verify signature
   ↓
3. Check idempotency
   ↓
4. Process payment
   ↓
5. Activate subscription
   ↓
6. Award badge (if applicable)
   ↓
7. Return 200 OK
```

**Implementation:**
```typescript
export async function POST(request: NextRequest) {
  // 1. Get raw body and signature
  const body = await request.text()
  const signature = request.headers.get('x-razorpay-signature')
  
  // 2. Verify signature
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!)
    .update(body)
    .digest('hex')
  
  if (signature !== expectedSignature) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }
  
  // 3. Parse event
  const event = JSON.parse(body)
  
  // 4. Check idempotency (prevent duplicate processing)
  const { data: existing } = await supabase
    .from('payment_transaction')
    .select('id')
    .eq('provider_payment_id', event.payload.payment.entity.id)
    .single()
  
  if (existing) {
    return NextResponse.json({ received: true })
  }
  
  // 5. Process based on event type
  if (event.event === 'payment.captured') {
    // 5a. Get order
    const { data: order } = await supabase
      .from('payment_order')
      .select('*')
      .eq('provider_order_id', event.payload.payment.entity.order_id)
      .single()
    
    // 5b. Create transaction record
    await supabase.from('payment_transaction').insert({
      user_id: order.user_id,
      order_id: order.id,
      provider_payment_id: event.payload.payment.entity.id,
      provider_signature: signature,
      amount: event.payload.payment.entity.amount,
      status: 'captured'
    })
    
    // 5c. Update order status
    await supabase
      .from('payment_order')
      .update({ status: 'paid' })
      .eq('id', order.id)
    
    // 5d. Activate subscription
    await billingService.activateSubscription(
      order.user_id,
      order.plan_key,
      order.billing_cycle
    )
    
    // 5e. Award plan badge
    const badgeKey = `plan_${order.plan_key}`
    await supabase.rpc('award_achievement', {
      p_user_id: order.user_id,
      p_achievement_key: badgeKey
    })
  }
  
  // 6. Return success
  return NextResponse.json({ received: true })
}
```

**Idempotency Strategy:**
- Check if `provider_payment_id` already exists in `payment_transaction`
- If exists, return success without processing
- Prevents duplicate subscription activations

---

## Cron Job Execution Flow

### Cron Endpoint

**File:** `src/app/api/cron/[job]/route.ts`

**Authentication:** CRON_SECRET header

```typescript
export async function POST(
  request: NextRequest,
  { params }: { params: { job: string } }
) {
  // 1. Verify cron secret
  const secret = request.headers.get('x-cron-secret')
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  
  // 2. Route to job handler
  switch (params.job) {
    case 'expire-subscriptions':
      await expireSubscriptions()
      break
    case 'send-reminders':
      await sendReminders()
      break
    case 'cleanup-rate-limits':
      await cleanupRateLimits()
      break
    default:
      return NextResponse.json({ error: 'Unknown job' }, { status: 404 })
  }
  
  return NextResponse.json({ success: true })
}
```

### Job: Expire Subscriptions

```typescript
async function expireSubscriptions() {
  const supabase = getServiceClient()
  
  // 1. Find expired subscriptions
  const { data: expired } = await supabase
    .from('user_subscription')
    .select('*')
    .eq('status', 'active')
    .lt('expires_at', new Date().toISOString())
  
  // 2. Update status
  for (const sub of expired || []) {
    await supabase
      .from('user_subscription')
      .update({ status: 'expired' })
      .eq('id', sub.id)
    
    // 3. Log history
    await supabase.from('subscription_history').insert({
      user_id: sub.user_id,
      subscription_id: sub.id,
      action: 'expired',
      from_plan: sub.plan_key,
      to_plan: 'free'
    })
  }
}
```

### Vercel Cron Configuration

**File:** `vercel.json`
```json
{
  "crons": [
    {
      "path": "/api/cron/expire-subscriptions",
      "schedule": "0 0 * * *"
    },
    {
      "path": "/api/cron/send-reminders",
      "schedule": "0 8 * * *"
    }
  ]
}
```

---

## Summary

This document covers the internal workings of the backend:
- API routing follows Next.js App Router conventions
- Middleware executes in a specific order (global → per-route)
- Authentication supports both cookie and Bearer token flows
- Service layer encapsulates business logic with ServiceResult pattern
- Errors are caught, sanitized, and returned as JSON
- Rate limiting uses sliding window algorithm with database backing
- Webhooks verify signatures and use idempotency checks
- Cron jobs are authenticated via secret header

For frontend internals, see `frontend-internals.md`.
For database internals, see `database-internals.md`.
