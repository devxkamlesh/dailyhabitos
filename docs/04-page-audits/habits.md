# Habits Page

## Overview

Route: `/habits` (Protected, CSR)  
File: `src/app/(app)/habits/page.tsx`  
Access: Authenticated users only

Primary habit management interface where users create, edit, complete, and organize their daily habits.

## Connected Files

- Architecture: [[../01-architecture/final-website#app-pages|Website Architecture]]
- Backend: [[../01-architecture/backend#habit-service|Backend Services]]
- Database: [[../01-architecture/database#habits-table|Database Schema]]
- APIs: [[../03-apis/api-map#habits|Habits API Map]]

## Data Flow

- Frontend (HabitCard) → POST [[../03-apis/habits#complete|/api/habits/[id]/complete]]
- API Route → habit-service.ts → complete()
- Service → habit_logs UPSERT + user_rewards UPDATE
- Service → [[../01-architecture/database#user-rewards|user_rewards]] (xp, coins, streak)

## APIs Used

- GET /api/habits — auth required (yes), idempotent (yes)
- POST /api/habits — auth required (yes), idempotent (no)
- PUT /api/habits/[id] — auth required (yes), idempotent (yes)
- DELETE /api/habits/[id] — auth required (yes), idempotent (yes)
- POST /api/habits/[id]/complete — auth required (yes), idempotent (no)
- POST /api/habits/[id]/undo — auth required (yes), idempotent (no)
- PUT /api/habits/reorder — auth required (yes), idempotent (yes)

See [[../03-apis/habits|Habits API]] for full details.

## Database Tables

- [[../01-architecture/database#habits|habits]] (read/write)
- [[../01-architecture/database#habit-logs|habit_logs]] (read/write)
- [[../01-architecture/database#user-rewards|user_rewards]] (write)
- [[../01-architecture/database#shop-items|shop_items]] (read - icon packs)

## Normal Issues

- [ ] No habit limit enforcement on client — user fills form then gets error
- [ ] Habit icon selector loads all 200+ icons at once — slow on mobile
- [ ] No confirmation for habit deletion — accidental deletions possible
- [ ] Habit reorder not persisted immediately — lost on navigation
- [ ] No search/filter for large habit lists — poor UX for 30+ habits
- [ ] Habit stats not cached — recalculated on every render

## Deep Issues

### Duplicate Habit Creation ✅ HANDLED

**Status:** Fixed  
**Fix:** Service catches unique constraint violation (error code `23505`) and returns user-friendly error

---

### Focus Habit Completion Bypass ✅ FIXED

**Status:** Fixed December 25, 2025  
**Fix:** Server validates unused focus session exists before allowing `source: 'focus_timer'`  
**Backup:** Database constraint `unique_focus_session_per_log` prevents session reuse

---

### Habit Completion XP Farming ✅ FIXED

**Status:** Fixed December 25, 2025  
**Fix:** Idempotency check in `complete()` returns early if already completed with XP  
**Backup:** Database constraint `habit_logs_habit_id_date_key` prevents duplicates

---

### Habit Undo Time Limit Not Enforced (LOW)

**Status:** Not implemented  
**Note:** The undo endpoint is documented but doesn't exist in code. Low priority.

---

### Habit Deletion Doesn't Clean Up Logs ✅ FIXED

**Status:** Fixed December 25, 2025  
**Fix:** `delete()` function now removes all habit_logs before soft deleting the habit

## Edge Cases

- **Page refresh:** Unsaved reorder lost
- **Multi-tab:** Concurrent completion awards double XP
- **Network failure:** Optimistic update not rolled back
- **Timezone:** Completion date calculated server-side (UTC), may mismatch user timezone

## Status

- **Priority:** P1 (Minor issues only)
- **Last reviewed:** December 25, 2025
- **Reviewed by:** Kiro
- **Security Status:** All P0 issues fixed
