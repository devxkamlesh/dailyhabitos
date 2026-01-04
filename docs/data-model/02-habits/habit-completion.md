# Habit Completion Entity

**Domain:** Habits  
**Ownership:** System (user-triggered)  
**Mutability:** Immutable (append-only)

---

## Purpose

The `habit_completion` entity records each instance of a user completing a [[data-model/02-habits/habit|habit]]. This is an immutable audit trail that drives [[data-model/02-habits/habit-streak|streak]] calculations and [[data-model/03-rewards/reward-transaction|reward]] grants.

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| habit_id | UUID | Yes | - | FK to habit.id |
| user_id | UUID | Yes | - | FK to user.id (denormalized) |
| completion_date | Date | Yes | - | Date of completion |
| completed_at | Timestamp | Yes | NOW() | Exact completion time |
| xp_earned | Integer | No | 0 | XP granted for this completion |
| coins_earned | Integer | No | 0 | Coins granted |
| notes | Text | No | null | Optional completion notes |

---

## Immutability

This table is **append-only**:
- No UPDATE operations allowed
- No DELETE operations allowed
- Corrections made via compensating entries (rare)

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/02-habits/habit\|habit]] | N:1 | Parent habit |
| [[data-model/01-user-core/user\|user]] | N:1 | Owner (denormalized) |
| [[data-model/03-rewards/reward-transaction\|reward_transaction]] | 1:1 | Associated reward |

---

## Lifecycle

### Creation
1. User marks habit complete
2. Server validates:
   - Habit exists and belongs to user
   - Not already completed today
   - User not rate-limited (see [[data-model/09-admin/system-config|system_config]])
3. Creates completion record
4. Creates [[data-model/03-rewards/reward-transaction|reward_transaction]] for XP/coins
5. Updates [[data-model/02-habits/habit-streak|habit_streak]] cache
6. Checks [[data-model/03-rewards/achievements|achievement]] triggers
7. May trigger [[data-model/10-notifications/notification|notifications]] for milestones

### No Updates
- Completions cannot be modified
- "Undo" creates a negative reward_transaction

### No Deletion
- Records preserved indefinitely
- GDPR deletion anonymizes user_id

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | Yes* | Own only | No | No |
| User (other) | No | No | No | No |
| Admin | No | All | No | No |
| System | Yes | All | No | No |

*Via API only, server-validated

---

## Constraints

1. **One per day:** Unique (habit_id, completion_date)
2. **Valid habit:** habit_id must exist
3. **User match:** user_id must match habit.user_id
4. **Date validity:** completion_date <= today

---

## Reward Calculation

| Condition | XP | Coins |
|-----------|-----|-------|
| Base completion | 10 | 5 |
| Streak bonus (7+) | +5 | +2 |
| Streak bonus (30+) | +10 | +5 |
| Perfect day bonus | +20 | +10 |

---

## Performance Considerations

- High-volume table (many writes)
- Partition by month recommended
- Index on (habit_id, completion_date)
- Index on (user_id, completion_date) for dashboard

---

## Dashboard Usage

### User Dashboard
- Calendar view of completions
- Streak calculations
- Progress statistics

### Admin Dashboard
- Aggregate completion rates
- System-wide activity metrics
- No individual completion access

---

## Related Documentation

- [[data-model/02-habits/habit|Habit Entity]]
- [[data-model/02-habits/habit-streak|Habit Streak]]
- [[data-model/02-habits/streak-freeze|Streak Freeze]]
- [[data-model/03-rewards/reward-transaction|Reward Transaction]]
- [[data-model/03-rewards/reward-balance|Reward Balance]]
- [[data-model/03-rewards/achievements|Achievements]] - Completion triggers
- [[data-model/11-audit/analytics-event|Analytics Event]]
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
