# Backend Architecture

**Last Updated:** December 25, 2025  
**Status:** Documented

## Overview

Backend follows service layer pattern with strict separation between API routes and business logic. All database operations go through service layer - frontend NEVER calls Supabase directly.

**Architecture Pattern:** API Routes → Service Layer → Supabase

## Service Layer

### Core Services

#### 1. Habit Service
**File:** `src/lib/services/habit-service.ts`

**Responsibilities:**
- All habit CRUD operations
- Streak calculations (current, longest)
- Habit completion logic with focus timer enforcement
- Analytics aggregation
- Idempotency for completion operations

**Key Operations:**
- `getAll()` - Get all habits for user
- `getActive()` - Get active habits only
- `getWithTodayStatus()` - Optimized single query with left join
- `create()` - Create new habit with profile validation
- `update()` - Update habit with auto-focus detection
- `delete()` - Soft delete habit + cascade delete logs
- `complete()` - Complete habit with XP/coin rewards
- `toggle()` - Toggle completion (blocks focus habits)
- `getLogs()` - Get habit logs for date range
- `getStreak()` - Calculate streak from logs
- `getAnalytics()` - Comprehensive analytics
- `reorder()` - Update sort order

**Security Features:**
- Focus habits can ONLY be completed via focus timer
- Focus session validation prevents XP farming
- Each focus session can only claim ONE habit
- Idempotency prevents double XP on retries
- Profile auto-creation for OAuth users

**Data Flow:**
```
Frontend → POST /api/habits/[id]/complete
         → habitService.complete()
         → Validate focus session (if required)
         → Check idempotency (existing log)
         → Upsert habit_log
         → Update habit stats
         → Award XP/coins via RPC
         → Update global streak
```

See [[../03-apis/habits|Habits API]] for endpoint details.

---

#### 2. Reward Service
**File:** `src/lib/services/reward-service.ts`

**Responsibilities:**
- XP, coins, gems management
- Level calculations
- Badge operations
- Optimistic locking for high-contention data
- Theme/avatar management

**Key Operations:**
- `getRewards()` - Get user rewards with version
- `addCoins()` - Add coins with retry logic (max 3 retries)
- `spendCoins()` - Spend coins with version check
- `addXP()` - Add XP and handle level ups
- `updateStreak()` - Update streak with version check
- `getAllBadges()` - Get all available badges
- `getUserBadges()` - Get user's earned badges
- `awardBadge()` - Award badge atomically (prevents duplicates)
- `setPrimaryBadge()` - Set primary badge display
- `updateTheme()` - Change current theme
- `unlockTheme()` - Purchase theme with coins

**Optimistic Locking:**
- All write operations use `version` field
- Prevents race conditions on concurrent updates
- Returns `VERSION_MISMATCH` error on conflict
- Client must refresh and retry

**Level System:**
- Base XP: 100 per level
- Multiplier: 1.5x per level
- Formula: `XP_PER_LEVEL * (1.5 ^ (level - 1))`

**Transaction Logging:**
- All coin operations logged to `coin_transactions`
- Audit trail for debugging and support

See [[../03-apis/rewards|Rewards API]] for endpoint details.

---

#### 3. Billing Service
**File:** `src/lib/services/billing-service.ts`

**Responsibilities:**
- Plan management (free, pro, premium)
- Feature gating (server-side enforcement)
- Usage metering (habit/project limits)
- Payment processing (Razorpay/Stripe)
- Subscription management

**Key Operations:**
- `getUserPlan()` - Get current plan with expiry check
- `getPlanLimits()` - Get limits for user's plan
- `canAccessFeature()` - Check feature access
- `checkHabitLimit()` - Verify habit count vs limit
- `checkProjectLimit()` - Verify project count vs limit
- `upgradeToPlan()` - Upgrade user plan
- `downgradeToPlan()` - Downgrade to free
- `cancelSubscription()` - Cancel subscription
- `createOrder()` - Create payment order
- `verifyPayment()` - Verify and complete payment
- `shouldShowAd()` - Check if free user needs ad
- `recordAdImpression()` - Log ad impression

**Plan Limits:**
```
Free:     12 habits, 1 project, basic analytics, ads
Pro:      50 habits, 10 projects, advanced analytics, no ads
Premium:  Unlimited, full analytics, API access, priority support
```

**Feature Gating:**
- All enforcement is server-side
- Frontend NEVER makes plan decisions
- Features mapped to required plans
- Returns `upgradeRequired: true` when blocked

**Payment Flow:**
```
Frontend → POST /api/billing/create-order
         → billingService.createOrder()
         → Generate order_id
         → Return to frontend for payment
         → Payment gateway processes
         → Webhook → POST /api/billing/verify
         → billingService.verifyPayment()
         → Verify signature
         → Update order status
         → Upgrade user plan
```

---

#### 4. Shop Service
**File:** `src/lib/services/shop-service.ts`

**Responsibilities:**
- Shop item management
- Purchase operations with idempotency
- Inventory management
- Boost activation
- Consumable item usage

**Key Operations:**
- `getItems()` - Get shop items with filters
- `getItemById()` - Get single item
- `getFeaturedItems()` - Get featured items
- `getLimitedItems()` - Get limited time items
- `purchaseItem()` - Purchase with idempotency key
- `getInventory()` - Get user's inventory
- `getEquippedItems()` - Get equipped items
- `toggleEquip()` - Equip/unequip item
- `getActiveBoosts()` - Get active boosts
- `activateBoost()` - Activate boost
- `useConsumable()` - Use consumable item
- `ownsItem()` - Check ownership

**Purchase Flow:**
```
Frontend → POST /api/shop/purchase
         → shopService.purchaseItem()
         → Call RPC purchase_shop_item()
         → Atomic: Check balance, deduct coins, add to inventory
         → Return new balance + inventory_id
```

**Idempotency:**
- Supports `idempotency_key` parameter
- Prevents double purchases on retries
- Database function handles atomicity

**Item Types:**
- `theme` - Visual themes
- `icon_pack` - Habit icons
- `frame` - Profile frames
- `avatar_pack` - Avatar images
- `boost` - Temporary XP/coin multipliers
- `consumable` - Streak freeze, etc.

---

## Database Client

### Service Role Client
**Pattern:** Each service creates its own Supabase client

```typescript
function getServiceClient() {
  return createClient(
    env.SUPABASE_URL, 
    env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}
```

**Why Service Role:**
- Bypasses RLS for server-side operations
- Required for admin operations
- Enables cross-user queries (leaderboards)
- Service layer enforces authorization

**Security:**
- Service key NEVER exposed to frontend
- All authorization logic in service layer
- RLS still protects direct database access

---

## Data Flow Patterns

### Read Operations
```
Frontend → GET /api/habits
         → habitService.getAll(userId)
         → Supabase query with RLS bypass
         → Return data
```

### Write Operations
```
Frontend → POST /api/habits
         → Validate input with Zod schema
         → habitService.create(userId, data)
         → Supabase insert
         → Return created habit
```

### Complex Operations (Completion)
```
Frontend → POST /api/habits/[id]/complete
         → habitService.complete(habitId, userId, data)
         → Validate focus session (if required)
         → Check idempotency
         → Upsert habit_log
         → Update habit stats
         → Award rewards via RPC
         → Update global streak
         → Return result
```

---

## Validation Layer

### Input Validation
**File:** `src/lib/validation.ts`

**Schemas:**
- `createHabitSchema` - Validate habit creation
- `updateHabitSchema` - Validate habit updates
- `completeHabitSchema` - Validate completion data

**Pattern:**
```typescript
const validation = validate(createHabitSchema, input)
if (!validation.success) {
  return { success: false, error: validation.errors.join(', ') }
}
```

**Benefits:**
- Type-safe validation with Zod
- Consistent error messages
- Prevents invalid data from reaching database

---

## Error Handling

### Service Result Pattern
```typescript
interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
  errorCode?: string
}
```

**Error Codes:**
- `VERSION_MISMATCH` - Optimistic locking conflict
- `INSUFFICIENT_BALANCE` - Not enough coins
- `MAX_RETRIES_EXCEEDED` - Too many concurrent updates

**Usage:**
```typescript
const result = await habitService.create(userId, data)
if (!result.success) {
  return NextResponse.json({ error: result.error }, { status: 400 })
}
return NextResponse.json(result.data)
```

---

## Database Functions (RPCs)

### add_user_rewards
**Purpose:** Atomically add XP and coins to user

**Parameters:**
- `p_user_id` - User ID
- `p_xp` - XP to add
- `p_coins` - Coins to add

**Used By:** Habit completion, badge awards

---

### purchase_shop_item
**Purpose:** Atomically purchase shop item

**Parameters:**
- `p_user_id` - User ID
- `p_item_id` - Item ID
- `p_quantity` - Quantity to purchase
- `p_idempotency_key` - Optional idempotency key

**Returns:**
```typescript
{
  success: boolean
  error?: string
  inventory_id?: string
  coins_spent?: number
  new_balance?: number
}
```

---

### get_active_boosts
**Purpose:** Get user's active boosts

**Parameters:**
- `p_user_id` - User ID

**Returns:** Array of active boosts with expiry times

---

### activate_boost
**Purpose:** Activate a boost

**Parameters:**
- `p_user_id` - User ID
- `p_boost_type` - Type of boost
- `p_duration_hours` - Duration in hours
- `p_item_id` - Optional item ID

**Returns:**
```typescript
{
  boost_id: string
  expires_at: string
}
```

---

## Performance Optimizations

### Single Query Patterns
**Example:** `getWithTodayStatus()` uses left join instead of 2 queries

```typescript
// BEFORE: 2 queries
const habits = await supabase.from('habits').select('*')
const logs = await supabase.from('habit_logs').select('*')

// AFTER: 1 query with left join
const habits = await supabase
  .from('habits')
  .select('*, habit_logs!left(*)')
  .eq('habit_logs.date', today)
```

**Benefit:** 50% reduction in database round trips

---

### Optimistic Locking
**Purpose:** Prevent race conditions on high-contention data

**Pattern:**
1. Read current data with version
2. Update with version check
3. If version mismatch, retry or return error

**Used For:**
- Coin operations
- XP operations
- Streak updates

---

## Security Considerations

### Service Layer Authorization
- All services verify `userId` matches authenticated user
- No cross-user data access (except admin operations)
- Service role key enables RLS bypass but service enforces rules

### Focus Timer Enforcement
- Focus habits can ONLY be completed via focus timer
- Focus session validation prevents manual completion
- Each session can only claim ONE habit

### Idempotency
- Habit completion checks existing logs
- Prevents double XP on retries
- Badge awards use unique constraint

### Admin Operations
- Admin checks implemented in API routes
- Service layer does NOT enforce admin checks
- See [[../03-apis/rewards#add-coins|Rewards API]] for admin implementation

---

## Related Documentation

- [[database|Database Schema]]
- [[../03-apis/habits|Habits API]]
- [[../03-apis/rewards|Rewards API]]
- [[../03-apis/api-map|API Endpoint Map]]
- [[../04-page-audits/dashboard|Dashboard Page]]
- [[../04-page-audits/habits|Habits Page]]

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025
