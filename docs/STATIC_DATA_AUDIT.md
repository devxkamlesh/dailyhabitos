# Static Data & Code Issues Audit Report
**Generated:** January 18, 2026  
**Project:** Daily Habit OS

## Executive Summary

This audit identifies all static/hardcoded data, duplicate data definitions, and potential issues in the codebase. The project has significant static data that should ideally be moved to the database for better maintainability.

---

## 1. STATIC DATA FOUND

### 1.1 Plan Pricing & Limits (CRITICAL - DUPLICATE DATA)

**Location:** Multiple files define the same pricing data

#### Files with Plan Pricing:
1. **`src/lib/services/plan-service.ts`** (Lines 48-52)
   ```typescript
   export const PLAN_PRICING = {
     free: { monthly: 0, yearly: 0, currency: 'INR' },
     pro: { monthly: 49, yearly: 399, currency: 'INR', savings: '32%' },
     premium: { monthly: 89, yearly: 719, currency: 'INR', savings: '33%' },
   }
   ```

2. **`src/app/api/plans/route.ts`** (Lines 9-10)
   - Comments mention: `Pro: ₹49/mo` and `Premium: ₹89/mo`

3. **`src/app/layout.tsx`** (Lines 142-170)
   - Hardcoded in structured data for SEO:
   ```typescript
   lowPrice: '0',
   highPrice: '89',
   offers: [
     { name: 'Free Plan', price: '0' },
     { name: 'Pro Plan', price: '49' },
     { name: 'Premium Plan', price: '89' }
   ]
   ```

4. **`src/app/api/admin/analytics/route.ts`** (Lines 86-88)
   ```typescript
   const proPrice = 49
   const premiumPrice = 89
   ```

**Issue:** Pricing is duplicated in 4+ locations. If pricing changes, all locations must be updated manually.

**Recommendation:** 
- Keep `PLAN_PRICING` in `plan-service.ts` as single source of truth
- Import from there in all other files
- Consider moving to database `subscription_plan` table

---

### 1.2 Plan Limits (DUPLICATE DATA)

**Location:** `src/lib/services/plan-service.ts` (Lines 55-186)

```typescript
const DEFAULT_PLAN_LIMITS: Record<PlanType, PlanLimits> = {
  free: {
    max_habits: -1,
    max_focus_sessions_daily: -1,
    max_friends: -1,
    xp_multiplier: 1.0,
    coin_multiplier: 1.0,
    has_ads: true,
    has_analytics_weekly: false,
    // ... 20+ more properties
  },
  pro: { /* similar structure */ },
  premium: { /* similar structure */ }
}
```

**Also in:** `src/app/api/plans/route.ts` (Lines 12-78) - EXACT DUPLICATE

**Issue:** 
- 200+ lines of duplicate plan limit definitions
- Two sources of truth for the same data
- Database has `plan_limits` table but code uses hardcoded fallback

**Recommendation:**
- Remove duplicate from `api/plans/route.ts`
- Populate `plan_limits` table in database
- Use database as primary source, fallback to constants only if DB unavailable

---

### 1.3 Streak Milestones

**Location:** `src/app/(app)/streak/page.tsx` (Lines 26-31)

```typescript
const STREAK_MILESTONES = [
  { days: 7, reward: 'Week Warrior', xp: 50, coins: 25 },
  { days: 14, reward: 'Fortnight Fighter', xp: 100, coins: 50 },
  { days: 30, reward: 'Monthly Master', xp: 200, coins: 100 },
  { days: 60, reward: 'Discipline Warrior', xp: 400, coins: 200 },
  { days: 100, reward: 'Century Champion', xp: 750, coins: 400 },
  { days: 365, reward: 'Year Legend', xp: 2000, coins: 1000 },
]
```

**Issue:** 
- Hardcoded milestone rewards
- Cannot be changed without code deployment
- No admin interface to modify

**Recommendation:**
- Create `streak_milestone` table in database
- Add admin interface to manage milestones
- Keep constant as fallback only

---

### 1.4 XP & Coin Constants

**Location:** `src/lib/config/constants.ts` (Lines 11-13)

```typescript
export const XP_PER_HABIT = 10;
export const XP_PER_LEVEL = 100;
export const COINS_PER_HABIT = 5;
```

**Issue:** 
- Game economy values are hardcoded
- Cannot A/B test different reward values
- No way to adjust without deployment

**Recommendation:**
- Move to database configuration table
- Allow admin to adjust values
- Keep constants as fallback

---

### 1.5 Badge/Achievement Rewards

**Location:** `src/app/api/badges/sync-plan/route.ts` (Lines 188-189)

```typescript
const xpReward = badge?.xp_reward || (plan === 'premium' ? 100 : 50)
const coinReward = badge?.coin_reward || (plan === 'premium' ? 50 : 25)
```

**Issue:** Fallback rewards are hardcoded

**Recommendation:** Always use badge data from database, no fallbacks

---

### 1.6 Routes Configuration

**Location:** `src/lib/config/constants.ts` (Lines 15-25)

```typescript
export const ROUTES = {
  home: '/',
  login: '/login',
  signup: '/signup',
  dashboard: '/dashboard',
  habits: '/habits',
  projects: '/projects',
  analytics: '/analytics',
  settings: '/settings',
  admin: '/admin',
} as const;
```

**Status:** ✅ This is GOOD - Routes should be constants

---

## 2. DUPLICATE DATA ISSUES

### 2.1 Plan Pricing (HIGH PRIORITY)
- **Duplicated in:** 4 files
- **Impact:** High - pricing changes require multiple file updates
- **Risk:** Inconsistent pricing if one location is missed

### 2.2 Plan Limits (HIGH PRIORITY)
- **Duplicated in:** 2 files (200+ lines each)
- **Impact:** High - feature changes require duplicate updates
- **Risk:** Feature availability inconsistency

### 2.3 Database Schema Mapping Comments
- Many services have V1/V2 table mapping comments
- **Example:** `user_rewards → reward_balance`
- **Status:** ✅ GOOD - These are documentation, not code duplication

---

## 3. POTENTIAL ISSUES FOUND

### 3.1 Version Mismatch Between Code and Database

**Files with V2 Schema Fallbacks:**
- `src/lib/services/plan-service.ts`
- `src/lib/services/badge-service.ts`
- `src/lib/services/achievement-service.ts`
- `src/lib/services/reward-service.ts`

**Issue:** Code tries V2 tables first, falls back to V1 tables

**Example from `badge-service.ts` (Lines 130-145):**
```typescript
try {
  const { data, error } = await supabase
    .from('user_achievement')  // V2 table
    .select('*, badge:achievement_definition(*)')
    // ...
  if (error) {
    // Fallback to V1 table
    const { data: fallbackData } = await supabase
      .from('user_badges')  // V1 table
      .select('*, badge:badges(*)')
  }
}
```

**Recommendation:**
- Decide on single schema version (V2)
- Remove all V1 fallback code
- Migrate all data to V2 tables
- Clean up codebase

---

### 3.2 Recursion Protection in Achievement Service

**Location:** `src/lib/services/achievement-service.ts` (Lines 27-30)

```typescript
const activeAchievementChecks = new Set<string>()
const MAX_RECURSION_DEPTH = 3
const achievementCheckDepth = new Map<string, number>()
```

**Issue:** Indicates there was a recursion bug that needed protection

**Status:** ✅ FIXED - Protection is in place, but indicates past architectural issue

---

### 3.3 Optimistic Locking with Retry Logic

**Location:** `src/lib/services/reward-service.ts` (Lines 147-151)

```typescript
async addCoins(
  userId: string,
  amount: number,
  reason: string,
  retryCount: number = 0
): Promise<ServiceResult<{ coins: number; version: number }>> {
  const MAX_RETRIES = 3
  // ...
}
```

**Status:** ✅ GOOD - Proper concurrency handling

---

### 3.4 Hardcoded Minimum Order Amount

**Location:** `src/app/api/billing/create-order/route.ts` (Lines 111-113)

```typescript
amount = Math.max(1, amount - discountAmount) // Minimum ₹1
```

**Issue:** Minimum order amount (₹1) is hardcoded

**Recommendation:** Move to configuration

---

### 3.5 Coupon Validation Message

**Location:** `src/app/api/coupons/validate/route.ts` (Line 78)

```typescript
return NextResponse.json({ 
  success: false, 
  error: `Minimum order amount is ₹${coupon.min_order_amount}` 
}, { status: 400 })
```

**Issue:** Currency symbol (₹) is hardcoded

**Recommendation:** Use currency from plan configuration

---

### 3.6 Blog Posts in RSS Feed

**Location:** `src/app/atom.xml/route.ts` & `src/app/feed.xml/route.ts`

**Issue:** Blog posts are hardcoded in the route files instead of coming from database/CMS

**Recommendation:** Move blog posts to database or CMS

---

## 4. DATA THAT SHOULD BE IN DATABASE

### 4.1 Currently Hardcoded, Should Be in DB:

1. **Streak Milestones** → Create `streak_milestone` table
2. **XP/Coin Rewards** → Create `game_config` table
3. **Plan Pricing** → Already have `subscription_plan` table, use it
4. **Plan Limits** → Already have `plan_limits` table, use it
5. **Blog Posts** → Create `blog_post` table or use CMS

### 4.2 Correctly Kept as Constants:

1. ✅ Routes (`ROUTES` in constants.ts)
2. ✅ App Name (`APP_NAME`)
3. ✅ Table names in migration files

---

## 5. RECOMMENDATIONS

### Priority 1 (HIGH - Do First):
1. **Consolidate Plan Pricing**
   - Remove duplicates from `layout.tsx`, `admin/analytics/route.ts`
   - Use `PLAN_PRICING` from `plan-service.ts` everywhere
   - Or better: populate `subscription_plan` table and use DB

2. **Remove Duplicate Plan Limits**
   - Delete duplicate from `api/plans/route.ts`
   - Populate `plan_limits` table in database
   - Use DB as primary source

3. **Remove V1/V2 Schema Fallbacks**
   - Commit to V2 schema
   - Remove all V1 table fallback code
   - Clean up 500+ lines of fallback logic

### Priority 2 (MEDIUM):
4. **Move Streak Milestones to Database**
   - Create `streak_milestone` table
   - Add admin interface
   - Keep constant as fallback

5. **Move Game Economy to Database**
   - Create `game_config` table
   - Store XP_PER_HABIT, COINS_PER_HABIT, etc.
   - Allow admin configuration

### Priority 3 (LOW):
6. **Move Blog Posts to Database/CMS**
7. **Extract Currency Symbol to Configuration**
8. **Add Admin Interface for All Configurable Values**

---

## 6. FILES REQUIRING CHANGES

### High Priority Files:
1. `src/lib/services/plan-service.ts` - Keep as single source
2. `src/app/api/plans/route.ts` - Remove duplicate limits
3. `src/app/layout.tsx` - Import pricing instead of hardcode
4. `src/app/api/admin/analytics/route.ts` - Import pricing
5. `src/app/(app)/streak/page.tsx` - Move milestones to DB

### Medium Priority Files:
6. All service files with V1/V2 fallbacks (5+ files)
7. `src/lib/config/constants.ts` - Move some to DB

---

## 7. ESTIMATED IMPACT

### Code Reduction:
- Remove ~500 lines of V1 fallback code
- Remove ~200 lines of duplicate plan limits
- Total: ~700 lines of code can be removed

### Maintainability:
- Single source of truth for pricing
- Single source of truth for plan limits
- Easier to modify game economy
- Reduced deployment frequency for config changes

### Risk Reduction:
- No more pricing inconsistencies
- No more feature availability bugs
- Cleaner codebase

---

## 8. CONCLUSION

The codebase has significant static data that should be moved to the database. The most critical issues are:

1. **Duplicate plan pricing** in 4 locations
2. **Duplicate plan limits** in 2 locations (200+ lines each)
3. **V1/V2 schema fallbacks** throughout services (500+ lines)
4. **Hardcoded game economy values** that should be configurable

**Recommended Action Plan:**
1. Week 1: Consolidate pricing and limits
2. Week 2: Remove V1 schema fallbacks
3. Week 3: Move game economy to database
4. Week 4: Add admin interfaces for configuration

This will result in a cleaner, more maintainable codebase with ~700 fewer lines of code and significantly reduced risk of inconsistencies.
