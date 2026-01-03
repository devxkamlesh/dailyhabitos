# Habits API

Complete documentation for habit management endpoints.

## Overview

All habit endpoints require authentication. Rate limited to 60 requests/minute per user.

**Backend Service:** `src/lib/services/habit-service.ts`  
**Database Tables:** [[../01-architecture/database#habits|habits]], [[../01-architecture/database#habit-logs|habit_logs]]

---

## Endpoints

### GET /api/habits

Fetch all habits for authenticated user with today's completion status.

**Auth:** Required (JWT)  
**Idempotent:** Yes  
**Rate Limit:** 60/min

**Response:**
```json
{
  "success": true,
  "habits": [
    {
      "id": "uuid",
      "name": "Morning Meditation",
      "category": "morning",
      "type": "boolean",
      "current_streak": 7,
      "completed_today": false,
      "current_value": null
    }
  ]
}
```

**Used By:**
- [[../04-page-audits/dashboard#apis-used|Dashboard Page]]
- [[../04-page-audits/habits#apis-used|Habits Page]]

---

### POST /api/habits

Create new habit.

**Auth:** Required (JWT)  
**Idempotent:** No  
**Rate Limit:** 60/min

**Body:**
```json
{
  "name": "Morning Meditation",
  "category": "morning",
  "type": "boolean",
  "target_value": null,
  "xp_reward": 10
}
```

**Issues:**
- ⚠️ Race condition allows duplicate names
- See [[../04-page-audits/habits#duplicate-habit-creation-critical|Habits Page - Duplicate Creation]]

**Response:**
```json
{
  "success": true,
  "habit": { "id": "uuid", ... }
}
```

---

### GET /api/habits/[id]

Fetch single habit details.

**Auth:** Required (JWT)  
**Idempotent:** Yes  
**Rate Limit:** 60/min

---

### PUT /api/habits/[id]

Update habit details.

**Auth:** Required (JWT)  
**Idempotent:** Yes  
**Rate Limit:** 60/min

**Body:** Partial habit object

---

### DELETE /api/habits/[id]

Soft delete habit.

**Auth:** Required (JWT)  
**Idempotent:** Yes  
**Rate Limit:** 60/min

**Issues:**
- ✅ FIXED: Now deletes habit_logs before soft delete
- Habit removed from graphs and analytics

---

### POST /api/habits/[id]/complete {#complete}

Complete habit for today. Awards XP and updates streaks.

**Auth:** Required (JWT)  
**Idempotent:** Yes ✅ (fixed)  
**Rate Limit:** 60/min

**Body:**
```json
{
  "value": 8,
  "notes": "Felt great today",
  "mood": "happy",
  "source": "manual"
}
```

**Parameters:**
- `value` (optional) - For numeric habits, value achieved
- `notes` (optional) - Completion notes
- `mood` (optional) - `happy` | `neutral` | `sad` | `stressed`
- `source` (optional) - `manual` | `focus_timer` | `auto` | `api`

**Response:**
```json
{
  "success": true,
  "completed": true,
  "xp_earned": 10,
  "coins_earned": 0,
  "streak_bonus": 2,
  "new_streak": 8,
  "log_id": "uuid"
}
```

**Focus Habits:**
- If `requires_focus = true`, can ONLY be completed with `source: 'focus_timer'`
- Awards 20 XP (2x) + 3 coins
- Must have valid `focus_session_id`

**Critical Issues:**

1. **XP Farming** ✅ FIXED
   - Idempotency check prevents multiple XP awards
   - Returns `already_completed: true` if already completed today with XP

2. **Focus Timer Bypass** ✅ FIXED
   - Server validates unused focus session exists
   - Links `focus_session_id` to habit_log to prevent reuse
   - Database constraint `unique_focus_session_per_log` as backup

3. **Race Condition** ✅ FIXED
   - Database constraint `habit_logs_habit_id_date_key` prevents duplicates
   - `complete_habit_atomic` function with row locking
   - Application-level conflict check

**Used By:**
- [[../04-page-audits/dashboard#apis-used|Dashboard Page]]
- [[../04-page-audits/habits#apis-used|Habits Page]]

---

### POST /api/habits/[id]/undo

Undo today's completion (5-minute time limit).

**Auth:** Required (JWT)  
**Idempotent:** No  
**Rate Limit:** 60/min

**Response:**
```json
{
  "success": true,
  "xp_deducted": 10
}
```

**Issues:**
- ⚠️ Time limit checked client-side only
- Server doesn't enforce 5-minute limit
- See [[../04-page-audits/habits#habit-undo-time-limit-not-enforced-high|Habits Page - Undo Time Limit]]

---

### PUT /api/habits/reorder

Update habit sort order.

**Auth:** Required (JWT)  
**Idempotent:** Yes  
**Rate Limit:** 60/min

**Body:**
```json
{
  "habitIds": ["uuid1", "uuid2", "uuid3"]
}
```

---

### GET /api/habits/analytics

Get habit completion analytics.

**Auth:** Required (JWT)  
**Idempotent:** Yes  
**Rate Limit:** 60/min

---

### GET /api/habits/stats

Get habit statistics summary.

**Auth:** Required (JWT)  
**Idempotent:** Yes  
**Rate Limit:** 60/min

---

### GET /api/habits/streak

Get streak information.

**Auth:** Required (JWT)  
**Idempotent:** Yes  
**Rate Limit:** 60/min

---

## Data Flow

```
Client → POST /api/habits/[id]/complete
  ↓
validateAuth() → Check JWT
  ↓
habitService.complete()
  ↓
├─→ habit_logs UPSERT (date, completed, value)
├─→ user_rewards UPDATE (xp, coins, streak)
└─→ habits UPDATE (current_streak, last_completed_date)
```

**Service:** [[../01-architecture/backend#habit-service|habit-service.ts]]

---

## Security Issues

### Critical (P0) - ALL FIXED ✅

1. **Unrestricted XP Farming** ✅ FIXED
   - Location: `complete()` function
   - Fix: Idempotency check returns early if already completed with XP
   - Backup: Database constraint `habit_logs_habit_id_date_key`

2. **Focus Timer Bypass** ✅ FIXED
   - Location: `complete()` function
   - Fix: Validates unused focus session exists before allowing `source: 'focus_timer'`
   - Backup: Database constraint `unique_focus_session_per_log`

3. **Duplicate Habit Creation** ✅ HANDLED
   - Location: `POST /api/habits`
   - Fix: Catches unique constraint violation error code `23505`
   - Returns user-friendly error message

### High (P1)

4. **Undo Time Limit Not Enforced**
   - Location: `POST /api/habits/[id]/undo`
   - Status: Endpoint not implemented (documented only)
   - Impact: Low - feature doesn't exist

### Medium (P2) - FIXED ✅

5. **Deletion Doesn't Clean Logs** ✅ FIXED
   - Location: `DELETE /api/habits/[id]`
   - Fix: `delete()` now removes habit_logs before soft delete

See [[../05-security/vulnerabilities|Security Vulnerabilities]] for full details.

---

## Related Documentation

- **Page Audits:** [[../04-page-audits/habits|Habits Page]], [[../04-page-audits/dashboard|Dashboard Page]]
- **Database:** [[../01-architecture/database#habits|habits table]], [[../01-architecture/database#habit-logs|habit_logs table]]
- **Backend:** [[../01-architecture/backend#habit-service|habit-service.ts]]
- **Security:** [[../05-security/vulnerabilities#reward-exploits|Reward Exploits]]
