# Data Ownership Map

**Last Updated:** December 25, 2025  
**Status:** Authority Reference  
**Purpose:** Define who owns what data to prevent logic duplication

## Overview

Every piece of data has ONE owner. This prevents silent duplication of business logic and clarifies responsibility.

---

## Ownership Matrix

### User Domain

| Table | Write | Read | Aggregate | Override (Admin) |
|-------|-------|------|-----------|------------------|
| `profiles` | User (own) | User (own), Public (if public) | Admin | Admin (ban) |
| `user_settings` | User (own) | User (own) | None | None |
| `user_rewards` | Backend only | User (own), Leaderboard (if opted-in) | Admin | Admin (add coins/XP) |
| `user_plans` | Backend only | User (own) | Admin | Admin (upgrade) |

### Habit Domain

| Table | Write | Read | Aggregate | Override (Admin) |
|-------|-------|------|-----------|------------------|
| `habits` | User (own) | User (own) | Analytics | None |
| `habit_logs` | Backend only | User (own) | Analytics, Calendar | None |

### Focus Domain

| Table | Write | Read | Aggregate | Override (Admin) |
|-------|-------|------|-----------|------------------|
| `focus_sessions` | Backend only | User (own) | Stats | None |

### Social Domain

| Table | Write | Read | Aggregate | Override (Admin) |
|-------|-------|------|-----------|------------------|
| `friends` | User (own) | User (own) | Friend count | Admin (remove) |
| `friend_requests` | User (own) | User (own) | None | None |
| `blocked_users` | User (own) | User (own) | None | None |

### Commerce Domain

| Table | Write | Read | Aggregate | Override (Admin) |
|-------|-------|------|-----------|------------------|
| `shop_items` | Admin only | All users | None | Admin |
| `user_inventory` | Backend only | User (own) | None | Admin (grant) |
| `orders` | Backend only | User (own) | Admin | None |

### Gamification Domain

| Table | Write | Read | Aggregate | Override (Admin) |
|-------|-------|------|-----------|------------------|
| `badges` | Admin only | All users | None | Admin |
| `user_badges` | Backend only | User (own), Public profile | Badge stats | Admin (grant) |
| `achievements` | Admin only | All users | None | Admin |
| `user_achievements` | Backend only | User (own) | None | None |

### System Domain

| Table | Write | Read | Aggregate | Override (Admin) |
|-------|-------|------|-----------|------------------|
| `admins` | Super admin | Admin check | None | Super admin |
| `feature_flags` | Admin only | All (cached) | None | Admin |
| `rate_limits` | Backend only | Backend only | Monitoring | None |

---

## Service Ownership

### habitService
**Owns:** `habits`, `habit_logs`  
**Reads:** `user_rewards` (for streak), `focus_sessions` (for validation)  
**Calls:** `rewardService.addRewards()`

### rewardService
**Owns:** `user_rewards`, `user_badges`  
**Reads:** `badges`, `profiles`  
**Called by:** habitService, shopService, billingService

### focusService
**Owns:** `focus_sessions`  
**Reads:** `user_settings` (focus settings)  
**Called by:** habitService (validation)

### billingService
**Owns:** `orders`, `user_plans`  
**Reads:** `profiles` (plan), `feature_flags`  
**Calls:** `rewardService` (badge awards)

### shopService
**Owns:** `user_inventory`  
**Reads:** `shop_items`, `user_rewards` (balance)  
**Calls:** `rewardService.spendCoins()`

### socialService
**Owns:** `friends`, `friend_requests`, `blocked_users`  
**Reads:** `profiles` (public info)

---

## Write Authority Rules

### User Can Write (Own Data)
- Profile info (name, bio, avatar)
- Settings (theme, notifications)
- Habits (create, update, delete)
- Friend requests (send, accept, decline)
- Block list (add, remove)

### Backend Only Writes
- XP, coins, gems (via RPC)
- Habit logs (via complete endpoint)
- Focus sessions (via start/complete)
- Orders (via payment flow)
- Plans (via payment verification)
- Inventory (via purchase)
- Badges (via award logic)

### Admin Only Writes
- Shop items
- Feature flags
- Badges/achievements definitions
- User bans
- Manual coin/XP adjustments

---

## Read Authority Rules

### Public Data (Anyone)
- Shop items
- Badges/achievements definitions
- Feature flags
- Leaderboard (opted-in users only)
- Public profiles

### Own Data Only
- Settings
- Habit logs
- Focus sessions
- Orders
- Inventory
- Private profile fields

### Admin Data
- All user data (read-only by default)
- System metrics
- Audit logs

---

## Aggregation Rules

### User Can Aggregate (Own)
- Own habit analytics
- Own focus stats
- Own streak history

### System Aggregates
- Leaderboard (opted-in users)
- Global stats (anonymized)
- Admin dashboards

### Never Aggregate
- Other users' private data
- Payment details
- Blocked user lists

---

## Override Rules (Admin)

### Admin CAN Override
- Add coins/XP (with audit)
- Grant badges (with audit)
- Ban users (with audit)
- Upgrade plans (with audit)
- Remove friends (abuse cases)

### Admin CANNOT Override
- Delete audit logs
- Bypass payment verification
- Access without authentication
- Modify own admin status

---

## Data Flow Ownership

### Habit Completion Flow
```
User triggers → habitService OWNS → 
  validates → creates log → 
  calls rewardService → awards XP/coins
```
**Owner:** habitService (orchestrates)

### Payment Flow
```
User initiates → billingService OWNS →
  creates order → payment gateway →
  verifies → activates plan
```
**Owner:** billingService (orchestrates)

### Focus Flow
```
User starts → focusService OWNS →
  creates session → user completes →
  validates time → marks complete
```
**Owner:** focusService (session lifecycle)

---

## Conflict Resolution

If two services need to write the same data:
1. Identify the TRUE owner
2. Other service calls owner's method
3. Never duplicate write logic

**Example:**
- habitService needs to add XP
- rewardService OWNS XP
- habitService calls `rewardService.addRewards()`

---

## Related Documentation

- [[system-boundaries|System Boundaries]]
- [[backend|Backend Architecture]]
- [[database|Database Schema]]
- [[../03-apis/api-map|API Endpoint Map]]

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025
