# Rewards API

User rewards, XP, coins, levels, and progression system.

## Overview

Rewards endpoints manage user XP, coins, levels, and streaks. Most endpoints require authentication.

**Backend Service:** `src/lib/services/reward-service.ts`  
**Database Table:** [[../01-architecture/database#user-rewards|user_rewards]]

---

## Endpoints

### GET /api/rewards {#get}

Fetch user rewards (XP, coins, level, streaks).

**Auth:** Required (JWT)  
**Idempotent:** Yes  
**Rate Limit:** 60/min

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "uuid",
    "xp": 1250,
    "coins": 450,
    "gems": 0,
    "level": 12,
    "nextLevelXp": 1500,
    "progress": 83.3,
    "currentStreak": 7,
    "longestStreak": 14,
    "perfectDays": 3,
    "currentTheme": "default",
    "currentAvatar": "adventurer"
  }
}
```

**Used By:**
- [[../04-page-audits/dashboard#apis-used|Dashboard Page]]

---

### POST /api/rewards/add-coins {#add-coins}

Add coins to user account (ADMIN ONLY).

**Auth:** Required (JWT) + Admin  
**Idempotent:** No  
**Rate Limit:** 10/min (sensitive)

**Body:**
```json
{
  "amount": 100,
  "reason": "Compensation for bug",
  "targetUserId": "uuid"
}
```

**Parameters:**
- `amount` (required) - Positive integer, max 10,000
- `reason` (required) - String, 1-200 chars
- `targetUserId` (optional) - Admin can add to other users

**Response:**
```json
{
  "success": true,
  "data": {
    "newBalance": 550,
    "amountAdded": 100
  }
}
```

**Security Status:** ✅ FIXED
- Admin check implemented: `profile.is_admin = true`
- Rate limited to 10/min
- Audit logged with admin ID and reason

**Previous Issue (RESOLVED):**
- ~~Any authenticated user could mint coins~~
- ~~No admin check existed~~
- See [[../05-security/vulnerabilities#unrestricted-coin-minting|Security - Coin Minting]] for historical context

---

### POST /api/rewards/add-xp {#add-xp}

Add XP to user account (ADMIN ONLY).

**Auth:** Required (JWT) + Admin  
**Idempotent:** No  
**Rate Limit:** 10/min (sensitive)

**Body:**
```json
{
  "amount": 500,
  "targetUserId": "uuid",
  "reason": "Event reward"
}
```

**Parameters:**
- `amount` (required) - Positive integer, max 10,000
- `targetUserId` (optional) - Admin can add to other users
- `reason` (optional) - String, 1-200 chars

**Response:**
```json
{
  "success": true,
  "data": {
    "newXp": 1750,
    "newLevel": 13,
    "leveledUp": true,
    "amountAdded": 500
  }
}
```

**Security Status:** ✅ FIXED
- Admin check implemented: `profile.is_admin = true`
- Rate limited to 10/min
- Audit logged with admin ID

**Previous Issue (RESOLVED):**
- ~~Any authenticated user could mint XP~~
- ~~No admin check existed~~
- See [[../05-security/vulnerabilities#unrestricted-xp-minting|Security - XP Minting]] for historical context

---

### POST /api/rewards/spend-coins

Spend coins (internal use by shop/billing).

**Auth:** Required (JWT)  
**Idempotent:** No  
**Rate Limit:** 60/min

**Body:**
```json
{
  "amount": 100,
  "reason": "Shop purchase",
  "expectedVersion": 42
}
```

**Parameters:**
- `amount` (required) - Positive integer
- `reason` (required) - Transaction reason
- `expectedVersion` (required) - Optimistic locking version

**Response:**
```json
{
  "success": true,
  "data": {
    "newBalance": 350,
    "newVersion": 43
  }
}
```

**Features:**
- ✅ Optimistic locking prevents race conditions
- ✅ Version mismatch returns error
- ✅ Prevents negative balance

**Used By:**
- Shop purchase flow
- Streak freeze purchase

---

### GET /api/rewards/badges

Get user's earned badges.

**Auth:** Required (JWT)  
**Idempotent:** Yes  
**Rate Limit:** 60/min

**Response:**
```json
{
  "success": true,
  "badges": [
    {
      "id": "uuid",
      "name": "Week Warrior",
      "icon": "flame",
      "rarity": "rare",
      "acquired_at": "2025-12-20T10:00:00Z"
    }
  ]
}
```

---

### POST /api/rewards/badges/set-primary

Set primary badge for profile display.

**Auth:** Required (JWT)  
**Idempotent:** Yes  
**Rate Limit:** 60/min

**Body:**
```json
{
  "badgeId": "uuid"
}
```

---

## Data Flow

### Coin Award Flow
```
Habit Completion → habit-service.complete()
  ↓
reward-service.addCoins()
  ↓
user_rewards UPDATE (coins, version)
  ↓
Optimistic locking check (version)
```

### XP Award Flow
```
Habit Completion → habit-service.complete()
  ↓
reward-service.addXP()
  ↓
user_rewards UPDATE (xp, total_xp)
  ↓
Calculate new level
  ↓
user_rewards UPDATE (level, title)
```

**Service:** [[../01-architecture/backend#reward-service|reward-service.ts]]

---

## Level Calculation

**Formula:**
```
Level = floor(sqrt(total_xp / 100)) + 1
```

**XP Requirements:**
- Level 1: 0 XP
- Level 5: 400 XP
- Level 10: 1,600 XP
- Level 25: 10,000 XP
- Level 50: 40,000 XP
- Level 100: 160,000 XP

**Titles:**
- Level 1-10: Beginner
- Level 11-25: Apprentice
- Level 26-50: Practitioner
- Level 51-75: Master
- Level 76-100: Grandmaster

---

## Security Notes

### Admin Endpoints

Both `add-coins` and `add-xp` are properly secured:

✅ **Authentication:** JWT required  
✅ **Authorization:** `is_admin = true` check  
✅ **Rate Limiting:** 10/min (sensitive tier)  
✅ **Validation:** Zod schema validation  
✅ **Audit Logging:** Admin ID + reason logged  
✅ **Max Limits:** 10,000 coins/XP per operation

**Admin Check Code:**
```typescript
const { data: profile } = await supabase
  .from('profiles')
  .select('is_admin')
  .eq('id', userId)
  .single()

if (!profile?.is_admin) {
  return NextResponse.json(
    { error: 'Unauthorized - Admin access required' },
    { status: 403 }
  )
}
```

### Optimistic Locking

The `spend-coins` endpoint uses optimistic locking to prevent race conditions:

```typescript
UPDATE user_rewards 
SET coins = coins - amount, 
    version = version + 1
WHERE user_id = ? 
  AND version = expectedVersion
```

If version mismatch, transaction fails and client must retry with new version.

---

## Historical Issues (RESOLVED)

### Issue 1: Unrestricted Coin Minting ✅ FIXED
**Status:** RESOLVED  
**Fix Date:** December 2025  
**Fix:** Added admin check to `/api/rewards/add-coins`

**Previous State:**
- Any authenticated user could call endpoint
- No admin verification
- Economy destruction risk

**Current State:**
- Admin-only access enforced
- Rate limited to 10/min
- Audit logged

See [[../05-security/vulnerabilities#unrestricted-coin-minting|Security Vulnerabilities]] for details.

---

### Issue 2: Unrestricted XP Minting ✅ FIXED
**Status:** RESOLVED  
**Fix Date:** December 2025  
**Fix:** Added admin check to `/api/rewards/add-xp`

**Previous State:**
- Any authenticated user could mint XP
- Leaderboard manipulation possible
- Level inflation risk

**Current State:**
- Admin-only access enforced
- Rate limited to 10/min
- Audit logged

See [[../05-security/vulnerabilities#unrestricted-xp-minting|Security Vulnerabilities]] for details.

---

## Related Documentation

- **Page Audits:** [[../04-page-audits/dashboard|Dashboard Page]]
- **Database:** [[../01-architecture/database#user-rewards|user_rewards table]]
- **Backend:** [[../01-architecture/backend#reward-service|reward-service.ts]]
- **Security:** [[../05-security/vulnerabilities|Security Vulnerabilities]]
- **APIs:** [[habits#complete|Habits API - Complete]] (awards XP/coins)
