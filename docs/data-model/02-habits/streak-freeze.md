# Streak Freeze Entity

**Domain:** Habits  
**Ownership:** User (purchased)  
**Mutability:** Partial (usage is immutable)

---

## Purpose

The `streak_freeze` entity represents purchased streak protection items from the [[data-model/06-shop/shop-item|shop]]. When used, they prevent [[data-model/02-habits/habit-streak|streak]] loss for a missed day. Can be purchased with [[data-model/03-rewards/reward-balance|coins or gems]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| habit_id | UUID | No | null | Specific habit (null = any) |
| purchased_at | Timestamp | Yes | NOW() | When acquired |
| used_at | Timestamp | No | null | When consumed |
| used_for_date | Date | No | null | Date it protected |
| expires_at | Timestamp | No | null | Expiration (if any) |
| source | Enum | Yes | - | How acquired |

---

## Source Types

| Value | Description |
|-------|-------------|
| shop_purchase | Bought with coins |
| gem_purchase | Bought with gems |
| reward | Earned via achievement |
| subscription | Included in plan |
| admin_grant | Given by admin |

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Owner |
| [[data-model/02-habits/habit\|habit]] | N:1 | Target habit (optional) |
| [[data-model/06-shop/shop-transaction\|shop_transaction]] | 1:1 | Purchase record |

---

## Lifecycle

### Acquisition
1. User purchases from [[data-model/06-shop/shop-item|shop]] OR
2. Earned via [[data-model/03-rewards/achievements|achievement]] OR
3. Included in [[data-model/08-billing/subscription-plan|subscription]] OR
4. Granted by [[data-model/09-admin/admin-roles|admin]]
5. Creates streak_freeze record
6. Creates [[data-model/06-shop/shop-transaction|shop_transaction]] if purchased

### Usage
1. User misses habit completion
2. System checks for available freeze
3. If available: marks used_at, used_for_date
4. Streak preserved instead of reset

### Expiration
- Some freezes have expires_at
- Expired freezes cannot be used
- Cron job cleans up expired unused freezes

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | Via shop | Own only | No | No |
| User (other) | No | No | No | No |
| Admin | Yes | All | No | No |
| System | Yes | All | Yes | Yes |

---

## Constraints

1. **Single use:** used_at can only be set once
2. **Valid habit:** If habit_id set, must belong to user
3. **Not expired:** Cannot use if expires_at < NOW()

---

## Usage Priority

When multiple freezes available:
1. Habit-specific freeze first
2. Oldest expiring freeze next
3. Oldest purchased freeze last

---

## Dashboard Usage

### User Dashboard
- Freeze count in inventory
- Option to apply freeze manually
- Auto-apply setting

### Admin Dashboard
- Freeze usage statistics
- Grant freeze to users

---

## Related Documentation

- [[data-model/02-habits/habit|Habit Entity]]
- [[data-model/02-habits/habit-streak|Habit Streak]]
- [[data-model/02-habits/habit-completion|Habit Completion]]
- [[data-model/06-shop/shop-item|Shop Item]]
- [[data-model/06-shop/shop-transaction|Shop Transaction]]
- [[data-model/06-shop/user-inventory|User Inventory]]
- [[data-model/03-rewards/reward-balance|Reward Balance]] - Purchase currency
- [[data-model/08-billing/subscription-plan|Subscription Plan]] - Plan includes freezes
