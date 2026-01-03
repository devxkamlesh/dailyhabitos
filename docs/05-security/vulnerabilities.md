# Known Vulnerabilities

Critical security issues requiring immediate attention.

## Critical Issues

### Coin Minting Security Assessment ✅ SECURE

**Location:** `src/app/api/rewards/add-coins/route.ts`  
**Status:** VULNERABILITY DOES NOT EXIST  
**Assessment Date:** December 25, 2025

**Code Reality:** Admin checks ARE properly implemented

**Current Security Implementation:**
- ✅ JWT authentication required
- ✅ Admin role verification (`profile.is_admin = true`)
- ✅ Rate limiting (sensitive tier - 10/min)
- ✅ Input validation (max 10,000 coins)
- ✅ Audit logging with admin ID and reason
- ✅ Target user validation

**Code Evidence:**
```typescript
// Lines 58-65 in add-coins/route.ts
const { data: profile } = await supabase
  .from('profiles')
  .select('is_admin')
  .eq('id', userId)
  .single()

if (!profile?.is_admin) {
  return NextResponse.json(
    { success: false, error: 'Unauthorized - Admin access required' },
    { status: 403 }
  )
}
```

**Previous Assessment Error:** Documentation incorrectly claimed this was vulnerable  
**Related:** [[../03-apis/rewards#add-coins|Rewards API]]

---

### XP Minting Security Assessment ✅ SECURE

**Location:** `src/app/api/rewards/add-xp/route.ts`  
**Status:** VULNERABILITY DOES NOT EXIST  
**Assessment Date:** December 25, 2025

**Code Reality:** Admin checks ARE properly implemented

**Current Security Implementation:**
- ✅ JWT authentication required
- ✅ Admin role verification (`profile.is_admin = true`)
- ✅ Rate limiting (sensitive tier - 10/min)
- ✅ Input validation (max 10,000 XP)
- ✅ Optimistic locking (version check)
- ✅ Target user validation
- ✅ Audit logging with admin ID

**Code Evidence:**
```typescript
// Lines 58-65 in add-xp/route.ts
const { data: profile } = await supabase
  .from('profiles')
  .select('is_admin')
  .eq('id', userId)
  .single()

if (!profile?.is_admin) {
  return NextResponse.json(
    { success: false, error: 'Unauthorized - Admin access required' },
    { status: 403 }
  )
}
```

**Previous Assessment Error:** Documentation incorrectly claimed this was vulnerable  
**Related:** [[../03-apis/rewards#add-xp|Rewards API]]

---

### Payment Verification Race Condition

**Location:** `src/app/api/billing/verify/route.ts`  
**Severity:** CRITICAL (P0)

Non-atomic order status check allows double verification.

```typescript
// Check if already processed
if (order.status === 'paid') {
  return NextResponse.json({ success: false })
}
// GAP: Another request can pass this check before update
await supabase.from('orders').update({ status: 'paid' })
```

**Impact:** Double plan activation, revenue loss  
**Related:** [[../04-page-audits/billing#payment-verification-race-condition|Billing Page]]

---

### In-Memory Rate Limiting

**Location:** `src/lib/middleware/rate-limit.ts`  
**Severity:** CRITICAL (P0)

Rate limiting uses `Map` which is per-instance, doesn't work across serverless functions.

```typescript
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()
```

**Impact:** Rate limiting bypassed, DoS vulnerability  
**Related:** [[../02-infrastructure/rate-limiting|Rate Limiting]]

---

## Missing Constraints

### Negative Balance Prevention

**Location:** `supabase/migrations/003_rewards.sql`  
**Severity:** HIGH (P1)

No `CHECK (coins >= 0)` or `CHECK (xp >= 0)` constraints.

**Impact:** Race conditions can cause negative balances  
**Related:** [[../01-architecture/database#user-rewards|Database - user_rewards]]

---

### Missing is_banned Column

**Location:** `supabase/migrations/002_profiles.sql`  
**Severity:** HIGH (P1)

Code checks `profile.is_banned` but column doesn't exist in schema.

```typescript
if (profile?.is_banned) { // Column doesn't exist!
```

**Impact:** Ban check always fails silently  
**Related:** [[../01-architecture/database#profiles|Database - profiles]]

---

## Reward Exploits

### XP Farming

**Location:** `src/lib/services/habit-service.ts:complete()`  
**Severity:** CRITICAL (P0)

No check if habit was already completed today before awarding XP.

**Impact:** Unlimited XP generation  
**Related:** [[../04-page-audits/habits#habit-completion-xp-farming-critical|Habits Page]]

---

### Focus Timer Bypass

**Location:** `src/app/api/habits/[id]/complete/route.ts`  
**Severity:** CRITICAL (P0)

Client can send `source: 'focus_timer'` without actually using timer.

**Impact:** 2x XP + 3 coins without focusing  
**Related:** [[../04-page-audits/habits#focus-habit-completion-bypass-critical|Habits Page]]

---

## Race Conditions

### Duplicate Habit Creation

**Location:** `src/app/api/habits/route.ts:POST`  
**Severity:** HIGH (P1)

Race condition between duplicate name check and insert.

**Impact:** Multiple habits with same name  
**Related:** [[../04-page-audits/habits#duplicate-habit-creation-critical|Habits Page]]

---

### Concurrent Habit Completion

**Location:** `src/lib/services/habit-service.ts:complete()`  
**Severity:** CRITICAL (P0)

Multiple concurrent completions award XP multiple times.

**Impact:** Double XP for single completion  
**Related:** [[../04-page-audits/dashboard#habit-completion-race-condition-critical|Dashboard Page]]

---

## Timezone Issues

### Streak Calculation

**Location:** `src/lib/services/streak-service.ts`  
**Severity:** HIGH (P1)

Streak calculation uses server time (UTC) instead of user timezone.

**Impact:** Streaks break incorrectly near midnight  
**Related:** [[../04-page-audits/dashboard#streak-calculation-timezone-bug-high|Dashboard Page]]

---

## Priority Summary

| Priority | Count | Category |
|----------|-------|----------|
| P0 (Critical) | 4 | Must fix before launch |
| P1 (High) | 3 | Fix within first week |
| P2 (Medium) | 0 | Fix within first month |
| **SECURE** | 2 | Coin/XP minting (never vulnerable) |

**Total Critical Vulnerabilities:** 5 (4 active, 0 fixed, 1 high)  
**Secure Endpoints:** 2 (coin/XP minting - never vulnerable)

See [[../06-launch/readiness#critical-fixes|Launch Readiness]] for fix timeline.
