# Habit Streak Entity

**Domain:** Habits  
**Ownership:** System  
**Mutability:** System-controlled (derived data)

---

## Purpose

The `habit_streak` entity caches streak calculations for performance. This is derived data computed from [[data-model/02-habits/habit-completion|habit_completion]] records. Streaks are displayed on the [[data-model/99-reference/dashboard-data|user dashboard]] and affect [[data-model/07-social/leaderboard|leaderboard]] rankings.

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| habit_id | UUID | Yes | - | FK to habit.id |
| user_id | UUID | Yes | - | FK to user.id (denormalized) |
| current_streak | Integer | Yes | 0 | Consecutive days |
| longest_streak | Integer | Yes | 0 | All-time best |
| last_completion_date | Date | No | null | Most recent completion |
| streak_start_date | Date | No | null | Current streak began |
| updated_at | Timestamp | Yes | NOW() | Last recalculation |

---

## Derived Nature

This data is **computed, not authoritative**:
- Source of truth: `habit_completion` records
- Can be recalculated at any time
- May be slightly stale (eventual consistency)

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/02-habits/habit\|habit]] | 1:1 | Parent habit |
| [[data-model/01-user-core/user\|user]] | N:1 | Owner |

---

## Lifecycle

### Creation
- Auto-created when habit is created
- Initial values: all zeros

### Updates
- Recalculated on each habit completion
- Recalculated on streak freeze usage
- Batch recalculation via cron (integrity check)

### Deletion
- Cascade deleted with habit

---

## Streak Calculation Logic

```
current_streak = 0
expected_date = today

FOR each completion in reverse chronological order:
  IF completion.date == expected_date THEN
    current_streak++
    expected_date = previous_expected_date(habit.frequency)
  ELSE IF streak_freeze_used(expected_date) THEN
    expected_date = previous_expected_date(habit.frequency)
    // Don't increment streak, but don't break
  ELSE
    BREAK
  END IF
END FOR
```

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | No | Own only | No | No |
| User (other) | No | No | No | No |
| Admin | No | All | No | No |
| System | Yes | All | Yes | Yes |

---

## Constraints

1. **One per habit:** habit_id is unique
2. **Non-negative:** current_streak >= 0
3. **Longest >= current:** longest_streak >= current_streak

---

## Streak Break Conditions

| Condition | Result |
|-----------|--------|
| Missed daily habit | Streak resets to 0 |
| Missed weekly target | Streak resets to 0 |
| [[data-model/02-habits/streak-freeze|Streak freeze]] used | Streak preserved |
| Habit archived | Streak frozen (no decay) |

Breaking a streak may trigger a [[data-model/10-notifications/notification|notification]] warning. Maintaining streaks earns bonus [[data-model/03-rewards/reward-transaction|rewards]] and can unlock [[data-model/03-rewards/achievements|achievements]].

---

## Dashboard Usage

### User Dashboard
- Streak counter on habit card
- Streak calendar visualization
- Longest streak badge

### Admin Dashboard
- Average streak statistics
- Streak distribution charts

---

## Related Documentation

- [[data-model/02-habits/habit|Habit Entity]]
- [[data-model/02-habits/habit-completion|Habit Completion]]
- [[data-model/02-habits/streak-freeze|Streak Freeze]]
- [[data-model/03-rewards/reward-transaction|Reward Transaction]] - Streak bonuses
- [[data-model/03-rewards/achievements|Achievements]] - Streak achievements
- [[data-model/10-notifications/notification|Notification]] - Streak warnings
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
