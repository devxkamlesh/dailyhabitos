# System Boundaries

**Last Updated:** December 25, 2025  
**Status:** Stability Anchor  
**Purpose:** Define hard boundaries to prevent complexity explosion

## Overview

This document defines what each layer CAN and CANNOT do. These are non-negotiable rules that maintain system integrity.

---

## Frontend Boundaries

### Frontend CAN
- Display data from API responses
- Manage UI state (modals, forms, animations)
- Cache API responses (React Query)
- Validate input format before submission
- Show optimistic updates (with rollback)

### Frontend CANNOT (NEVER)
- Make plan/feature decisions
- Calculate XP, coins, or rewards
- Determine streak values
- Access other users' private data
- Bypass rate limits
- Call Supabase directly (except auth)
- Store sensitive tokens in localStorage
- Trust client-side timestamps for rewards

**Violation Response:** Any frontend code making business decisions is a bug.

---

## Backend Boundaries

### Backend ALWAYS Owns
- All business logic execution
- XP/coin/gem calculations
- Streak calculations
- Plan enforcement and feature gating
- Rate limiting decisions
- Input validation (Zod schemas)
- Authorization checks
- Audit logging

### Backend Delegates To Database
- Data persistence
- Referential integrity
- Unique constraints
- Check constraints (coins >= 0)
- Row Level Security (RLS)
- Atomic transactions

### Backend CANNOT
- Trust frontend-provided calculations
- Skip authentication checks
- Bypass rate limiting for any user
- Allow negative balances
- Process payments without signature verification

---

## Database Boundaries

### Database Enforces (Hard Rules)
- `CHECK (coins >= 0)` - No negative balances
- `CHECK (xp >= 0)` - No negative XP
- `CHECK (gems >= 0)` - No negative gems
- `UNIQUE (habit_id, date)` - One completion per day
- `UNIQUE (focus_session_id)` - One habit per focus session
- `FOREIGN KEY` - Referential integrity
- `RLS` - Row-level access control

### Database Does NOT Enforce
- Business logic (streak calculations)
- Complex validation (focus timer duration)
- Rate limiting (handled by backend + rate_limits table)
- Feature flags (handled by backend)

### Database Trusts
- Service role key for admin operations
- Backend-calculated values (XP, streaks)
- Timestamps from backend (not frontend)

---

## Admin Boundaries

### Admin CAN
- View any user's data
- Add coins/XP to users (with audit log)
- Ban/unban users
- Manage shop items
- View system metrics
- Access admin panel

### Admin CANNOT
- Bypass payment verification
- Delete audit logs
- Access without authentication
- Modify their own admin status
- Bypass rate limits (same as users)
- Access production database directly

### Admin Actions Always Logged
- Coin/XP additions
- User bans
- Shop item changes
- Feature flag changes

---

## Service Layer Boundaries

### Each Service Owns
| Service | Owns | Does NOT Own |
|---------|------|--------------|
| habitService | Habits, logs, streaks | User rewards |
| rewardService | XP, coins, badges, levels | Habit completion |
| billingService | Plans, payments, limits | User data |
| shopService | Items, inventory, purchases | User balance |
| focusService | Sessions, timers | Habit completion |
| socialService | Friends, blocks, privacy | User profiles |

### Cross-Service Communication
- Services call each other via defined interfaces
- No direct database access across domains
- Rewards awarded via `add_user_rewards` RPC

---

## API Route Boundaries

### Every Route MUST
1. Validate authentication
2. Check rate limits
3. Validate input (Zod)
4. Call service layer
5. Return consistent response format

### Every Route MUST NOT
- Contain business logic
- Make direct database calls
- Skip any validation step
- Return raw database errors

---

## Data Flow Rules

### Read Flow
```
Frontend → API Route → Service → Database → Response
```

### Write Flow
```
Frontend → API Route → Validate → Service → Database → Audit → Response
```

### Payment Flow
```
Frontend → Create Order → Payment Gateway → Webhook → Verify Signature → Update Plan
```

---

## Trust Boundaries

### Trusted
- Backend service layer
- Database constraints
- Signed payment webhooks
- Service role operations

### Untrusted
- All frontend input
- User-provided timestamps
- Client-calculated values
- Unsigned webhooks

---

## Boundary Violations = Bugs

If you find code that:
- Frontend calculates XP → **BUG**
- Backend skips auth → **BUG**
- Database allows negative coins → **BUG**
- Admin bypasses audit → **BUG**

Report and fix immediately.

---

## Related Documentation

- [[backend|Backend Architecture]]
- [[database|Database Schema]]
- [[../03-apis/api-map|API Endpoint Map]]
- [[../05-security/checklist|Security Checklist]]
- [[data-ownership|Data Ownership Map]]

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025
