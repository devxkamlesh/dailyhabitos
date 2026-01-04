# Reward Transaction Entity

**Domain:** Rewards  
**Ownership:** System  
**Mutability:** Immutable (append-only)

---

## Purpose

The `reward_transaction` entity is an immutable ledger of all [[data-model/03-rewards/reward-balance|balance]] changes. Every XP, coin, or gem change creates a transaction record, providing full auditability for [[data-model/11-audit/audit-log|compliance]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| currency | Enum | Yes | - | 'xp', 'coins', or 'gems' |
| amount | Integer | Yes | - | Change amount (+ or -) |
| balance_after | Integer | Yes | - | Balance after transaction |
| source_type | String(50) | Yes | - | What triggered this |
| source_id | UUID | No | null | Related entity ID |
| description | Text | No | null | Human-readable note |
| created_at | Timestamp | Yes | NOW() | Transaction time |

---

## Immutability

This table is **append-only**:
- No UPDATE operations allowed
- No DELETE operations allowed
- Corrections made via compensating transactions

---

## Source Types

| source_type | Description | source_id |
|-------------|-------------|-----------|
| habit_completion | [[data-model/02-habits/habit|Habit]] completed | [[data-model/02-habits/habit-completion|habit_completion]].id |
| focus_session | [[data-model/04-focus/focus-session|Focus session]] completed | focus_session.id |
| achievement | [[data-model/03-rewards/achievements|Achievement]] earned | user_achievement.id |
| shop_purchase | [[data-model/06-shop/shop-item|Item]] bought (negative) | [[data-model/06-shop/shop-transaction|shop_transaction]].id |
| level_up | [[data-model/03-rewards/level-system|Level]] bonus | null |
| streak_bonus | [[data-model/02-habits/habit-streak|Streak]] milestone | habit_streak.id |
| admin_grant | Manual [[data-model/09-admin/admin-roles|admin]] grant | null |
| subscription | [[data-model/08-billing/subscription-plan|Plan]] benefit | [[data-model/08-billing/user-subscription|user_subscription]].id |
| refund | Purchase refund | [[data-model/06-shop/shop-transaction|shop_transaction]].id |
| gem_purchase | Real money [[data-model/08-billing/payment|purchase]] | payment_transaction.id |

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Owner |
| [[data-model/03-rewards/reward-balance\|reward_balance]] | N:1 | Updated balance |

---

## Lifecycle

### Creation
1. Action triggers reward (habit, focus, etc.)
2. Server calculates amount
3. Server reads current balance
4. Creates transaction with balance_after
5. Updates reward_balance atomically

### No Updates
- Transactions are permanent
- Mistakes corrected via new transaction

### No Deletion
- Records preserved indefinitely
- GDPR deletion anonymizes user_id

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | No | Own only | No | No |
| User (other) | No | No | No | No |
| Admin | Yes* | All | No | No |
| System | Yes | All | No | No |

*Admin grants create transactions

---

## Constraints

1. **Valid currency:** Must be 'xp', 'coins', or 'gems'
2. **Balance consistency:** balance_after must match actual balance
3. **Non-negative result:** balance_after >= 0 for coins/gems

---

## Transaction Atomicity

Balance updates use database transactions:

```
BEGIN;
  SELECT balance FROM reward_balance WHERE user_id = ? FOR UPDATE;
  -- Validate new balance >= 0
  INSERT INTO reward_transaction (...);
  UPDATE reward_balance SET balance = new_balance;
COMMIT;
```

---

## Performance Considerations

- High-volume table
- Index on (user_id, created_at DESC)
- Index on (source_type, source_id)
- Consider partitioning by month

---

## Dashboard Usage

### User Dashboard
- Transaction history view
- Filtered by currency type
- Recent activity feed

### Admin Dashboard
- User transaction lookup
- System-wide transaction volume
- Fraud detection queries

---

## Related Documentation

- [[data-model/03-rewards/reward-balance|Reward Balance]]
- [[data-model/03-rewards/level-system|Level System]]
- [[data-model/03-rewards/achievements|Achievements]]
- [[data-model/02-habits/habit-completion|Habit Completion]]
- [[data-model/02-habits/habit-streak|Habit Streak]] - Streak bonuses
- [[data-model/04-focus/focus-session|Focus Session]]
- [[data-model/06-shop/shop-transaction|Shop Transaction]]
- [[data-model/08-billing/payment|Payment]] - Gem purchases
- [[data-model/11-audit/audit-log|Audit Log]]
