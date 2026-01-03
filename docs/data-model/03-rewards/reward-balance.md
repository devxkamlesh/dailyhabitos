# Reward Balance Entity

**Domain:** Rewards  
**Ownership:** System  
**Mutability:** System-controlled only

---

## Purpose

The `reward_balance` entity stores the current state of a user's gamification currencies and [[data-model/03-rewards/level-system|level]]. This is a denormalized cache derived from [[data-model/03-rewards/reward-transaction|reward_transaction]] records. Balance is spent in the [[data-model/06-shop/shop-item|shop]] and displayed on [[data-model/07-social/leaderboard|leaderboards]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| xp | Integer | Yes | 0 | Current XP (resets on level up) |
| total_xp | Integer | Yes | 0 | Lifetime XP earned |
| coins | Integer | Yes | 0 | Spendable currency |
| gems | Integer | Yes | 0 | Premium currency |
| level | Integer | Yes | 1 | Current level |
| created_at | Timestamp | Yes | NOW() | Record creation |
| updated_at | Timestamp | Yes | NOW() | Last modification |

---

## Currency Types

| Currency | Earn Method | Spend Method | Premium |
|----------|-------------|--------------|---------|
| XP | [[data-model/02-habits/habit|Habits]], [[data-model/04-focus/focus-session|focus]], [[data-model/03-rewards/achievements|achievements]] | Cannot spend | No |
| Coins | [[data-model/02-habits/habit|Habits]], [[data-model/04-focus/focus-session|focus]], [[data-model/03-rewards/achievements|achievements]] | [[data-model/06-shop/shop-item|Shop items]] | No |
| Gems | [[data-model/08-billing/payment|Purchase]], rare [[data-model/03-rewards/achievements|achievements]] | Premium [[data-model/06-shop/shop-item|items]] | Yes |

---

## Level System

Level is calculated from `total_xp` using this formula:

```
XP_BASE = 500
XP_MULTIPLIER = 0.1

xp_for_level(n) = XP_BASE * n * (1 + n * XP_MULTIPLIER)

Level 1: 0 XP
Level 2: 550 XP (500 * 1 * 1.1)
Level 3: 1,650 XP (500 * 2 * 1.2 + 550)
Level 4: 3,450 XP (500 * 3 * 1.3 + 1650)
...
```

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | 1:1 | Owner |
| [[data-model/03-rewards/reward-transaction\|reward_transaction]] | 1:N | Balance changes |

---

## Lifecycle

### Creation
- Auto-created when user record is created
- Initial values: xp=0, total_xp=0, coins=0, gems=0, level=1

### Updates
- ONLY via reward_transaction creation
- Never directly modified
- Recalculated from transactions if needed

### Deletion
- Cascade deleted with user

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | No | Own only | No | No |
| User (other) | No | Leaderboard only | No | No |
| Admin | No | All | No | No |
| System | Yes | All | Yes | Yes |

**Critical:** Users can NEVER directly modify balances.

---

## Constraints

1. **One per user:** user_id is unique
2. **Non-negative:** All currency values >= 0
3. **Level minimum:** level >= 1
4. **XP consistency:** total_xp >= xp

---

## Abuse Prevention

- All balance changes require reward_transaction
- Transactions are immutable
- Server validates all reward sources
- Rate limiting on reward-granting actions
- Database constraint: coins >= 0, gems >= 0

---

## Dashboard Usage

### User Dashboard
- XP bar and level display
- Coin/gem counters
- Level-up animations

### Admin Dashboard
- User reward lookup
- Aggregate statistics
- Manual reward grants (creates transaction)

---

## Related Documentation

- [[data-model/03-rewards/reward-transaction|Reward Transaction]]
- [[data-model/03-rewards/level-system|Level System]]
- [[data-model/03-rewards/achievements|Achievements]]
- [[data-model/06-shop/shop-transaction|Shop Transaction]]
- [[data-model/02-habits/habit-completion|Habit Completion]] - XP/coin source
- [[data-model/04-focus/focus-session|Focus Session]] - XP/coin source
- [[data-model/07-social/leaderboard|Leaderboard]] - Uses total_xp for ranking
- [[data-model/99-reference/data-ownership|Data Ownership]]
