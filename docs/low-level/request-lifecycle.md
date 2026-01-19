# Request Lifecycle

**Author:** Kiro (automated)  
**Date:** 2026-01-19  
**Purpose:** End-to-end trace of HTTP request flow through middleware, authentication, rate limiting, validation, service layer, database, response formatting, and logging

---

## Complete Request Flow

```
HTTP Request
  ↓
Next.js Server
  ↓
Global Middleware (middleware.ts)
  ↓
Route Handler (app/api/*/route.ts)
  ↓
Per-Route Middleware (withAuth, withRateLimit, withLogging)
  ↓
Request Validation
  ↓
Service Layer
  ↓
Database (Supabase)
  ↓
Response Formatting
  ↓
Logging
  ↓
HTTP Response
```

---

## Example: Complete Habit Request

### Request
```http
POST /api/habits/abc-123/complete HTTP/1.1
Host: localhost:3000
Cookie: sb-access-token=eyJhbGc...
Content-Type: application/json

{
  "value": 5,
  "notes": "Completed 5 reps"
}
```

### Execution Trace

```
T=0ms    Request received by Next.js

T=1ms    Global Middleware (src/middleware.ts)
         ├─ createServerClient(request)
         ├─ supabase.auth.getSession()
         ├─ Read cookie: sb-access-token
         ├─ Validate JWT signature ✓
         ├─ Check expiration ✓
         └─ session = { user: { id: 'user-123', email: '...' } }

T=5ms    Route matcher
         ├─ pathname = '/api/habits/abc-123/complete'
         ├─ isPublicRoute? NO
         └─ Proceed to auth check

T=6ms    Auth check
         ├─ session exists? YES
         ├─ SELECT * FROM "user" WHERE id = 'user-123'
         ├─ is_banned? NO
         └─ Proceed to route handler

T=10ms   Route Handler (src/app/api/habits/[id]/complete/route.ts)
         └─ export const POST = withLogging(withRateLimit(withAuth(...)))

T=11ms   withLogging (outer middleware)
         ├─ Start timer
         ├─ Log: "POST /api/habits/abc-123/complete - START"
         └─ Call next middleware

T=12ms   withRateLimit
         ├─ Extract userId = 'user-123'
         ├─ key = 'rate_limit:user-123:/api/habits/abc-123/complete'
         ├─ now = 1737331463000
         ├─ CALL check_rate_limit(key, 60000, 10, now)
         │  ├─ SELECT rate_limit_bucket WHERE key = '...' FOR UPDATE
         │  ├─ count = 3
         │  ├─ allowed = true (3 <= 10)
         │  ├─ remaining = 7
         │  └─ RETURN (true, 7, 1737331523000)
         └─ Rate limit OK, proceed

T=15ms   withAuth
         ├─ supabase.auth.getUser()
         ├─ user = { id: 'user-123', email: '...' }
         └─ Call handler with { user, supabase }

T=16ms   Handler Logic
         ├─ Extract habitId = 'abc-123' from params
         ├─ Parse body = { value: 5, notes: '...' }
         └─ Validate body

T=17ms   Request Validation
         ├─ habitId is UUID? YES
         ├─ value is number? YES
         ├─ value > 0? YES
         ├─ notes length < 500? YES
         └─ Validation passed

T=18ms   Service Layer Call
         └─ habitService.complete('abc-123', 'user-123', { value: 5, notes: '...' })

T=19ms   Service Layer (src/lib/services/habit-service.ts)
         ├─ getServiceClient()
         ├─ SELECT * FROM habit WHERE id = 'abc-123' AND user_id = 'user-123'
         │  ├─ RLS policy: habit_own (user_id = auth.uid())
         │  ├─ Index: idx_habit_user_id
         │  └─ Result: { id: 'abc-123', name: 'Push-ups', xp_reward: 10, ... }
         └─ Habit found and owned ✓

T=22ms   Check if already completed today
         ├─ today = '2026-01-19'
         ├─ SELECT * FROM habit_completion 
         │    WHERE habit_id = 'abc-123' 
         │    AND user_id = 'user-123' 
         │    AND completion_date = '2026-01-19'
         │  ├─ RLS policy: completion_own
         │  ├─ Index: idx_habit_completion_habit_date
         │  └─ Result: NULL (not completed today)
         └─ Can complete ✓

T=25ms   Database Function Call
         └─ CALL complete_habit('user-123', 'abc-123', '2026-01-19', 5, '...', 'manual', NULL)

T=26ms   complete_habit() Function
         ├─ BEGIN TRANSACTION
         ├─ SELECT xp_reward FROM habit WHERE id = 'abc-123'
         │  └─ xp_reward = 10
         ├─ CALL update_habit_streak('abc-123', '2026-01-19')
         │  ├─ SELECT * FROM habit_streak WHERE habit_id = 'abc-123' FOR UPDATE
         │  │  └─ { current_streak: 6, longest_streak: 10, last_completion_date: '2026-01-18' }
         │  ├─ Calculate: completion_date - last_date = 1 day
         │  ├─ current_streak = 6 + 1 = 7
         │  ├─ longest_streak = MAX(10, 7) = 10
         │  ├─ streak_bonus = (7 / 7) * 5 = 5 XP
         │  ├─ UPSERT habit_streak
         │  └─ RETURN (7, 10, 5)
         ├─ xp_earned = 10 + 5 = 15
         ├─ coins_earned = 1 (7-day streak)
         ├─ INSERT habit_completion
         │  ├─ Constraint: unique_habit_completion_per_day
         │  └─ completion_id = 'comp-456'
         ├─ CALL add_reward('user-123', 'xp', 15, 'habit_completion', 'comp-456', NULL)
         │  ├─ SELECT * FROM reward_balance WHERE user_id = 'user-123' FOR UPDATE
         │  │  └─ { xp: 1000, total_xp: 5000, coins: 50, level: 8 }
         │  ├─ new_xp = 1000 + 15 = 1015
         │  ├─ new_total_xp = 5000 + 15 = 5015
         │  ├─ UPDATE reward_balance SET xp = 1015, total_xp = 5015
         │  │  └─ Trigger: update_user_level() → level = calculate_level(5015) = 8
         │  ├─ INSERT reward_transaction
         │  └─ RETURN (1015, 'txn-789')
         ├─ CALL add_reward('user-123', 'coins', 1, 'habit_completion', 'comp-456', NULL)
         │  ├─ SELECT * FROM reward_balance WHERE user_id = 'user-123' FOR UPDATE
         │  ├─ new_coins = 50 + 1 = 51
         │  ├─ UPDATE reward_balance SET coins = 51
         │  ├─ INSERT reward_transaction
         │  └─ RETURN (51, 'txn-790')
         ├─ COMMIT TRANSACTION
         └─ RETURN ('comp-456', 15, 1, 5, 7, 10)

T=45ms   Service Layer Return
         └─ { success: true, data: { completion_id: 'comp-456', xp_earned: 15, ... } }

T=46ms   Handler Return
         └─ NextResponse.json({ success: true, data: { ... } })

T=47ms   withAuth (cleanup)
         └─ No cleanup needed

T=48ms   withRateLimit (cleanup)
         └─ Add rate limit headers to response

T=49ms   withLogging (cleanup)
         ├─ End timer: duration = 49ms
         ├─ Log: "POST /api/habits/abc-123/complete - 200 - 49ms"
         └─ INSERT api_log (if enabled)

T=50ms   Response Formatting
         ├─ Status: 200
         ├─ Headers:
         │  ├─ Content-Type: application/json
         │  ├─ X-RateLimit-Limit: 10
         │  ├─ X-RateLimit-Remaining: 6
         │  └─ X-RateLimit-Reset: 1737331523
         └─ Body: { "success": true, "data": { ... } }

T=51ms   HTTP Response sent to client
```

### Response
```http
HTTP/1.1 200 OK
Content-Type: application/json
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 6
X-RateLimit-Reset: 1737331523

{
  "success": true,
  "data": {
    "completion_id": "comp-456",
    "xp_earned": 15,
    "coins_earned": 1,
    "streak_bonus": 5,
    "current_streak": 7,
    "longest_streak": 10
  }
}
```

---

## Error Scenarios

### Scenario 1: Unauthenticated

```
T=0ms    Request without cookie
T=1ms    Global Middleware
         ├─ supabase.auth.getSession()
         └─ session = null
T=2ms    Redirect to /login
T=3ms    Response: 302 Found, Location: /login
```

### Scenario 2: Rate Limited

```
T=0ms    Request (11th request in 1 minute)
T=12ms   withRateLimit
         ├─ CALL check_rate_limit(...)
         │  ├─ count = 11
         │  ├─ allowed = false (11 > 10)
         │  └─ RETURN (false, 0, 1737331523000)
         └─ Rate limit exceeded
T=13ms   Response: 429 Too Many Requests
         └─ { "error": "Rate limit exceeded", "retryAfter": 60 }
```

### Scenario 3: Validation Error

```
T=17ms   Request Validation
         ├─ value is number? NO (value = "abc")
         └─ Validation failed
T=18ms   Response: 400 Bad Request
         └─ { "error": "Invalid value" }
```

### Scenario 4: Database Error

```
T=26ms   complete_habit() Function
         ├─ BEGIN TRANSACTION
         ├─ INSERT habit_completion
         │  └─ ERROR: duplicate key value violates constraint "unique_habit_completion_per_day"
         ├─ ROLLBACK TRANSACTION
         └─ RAISE EXCEPTION
T=27ms   Service Layer catches error
         └─ { success: false, error: 'Habit already completed today' }
T=28ms   Response: 400 Bad Request
         └─ { "error": "Habit already completed today" }
```

---

## Summary

Request lifecycle flows through:
1. Global middleware (auth, ban check)
2. Per-route middleware (rate limit, logging)
3. Request validation
4. Service layer (business logic)
5. Database (atomic transactions)
6. Response formatting
7. Logging

Total time: ~50ms for successful habit completion with database writes.

For middleware details, see `backend-internals.md`.
For database transaction details, see `database-internals.md`.
