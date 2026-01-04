# Habit Entity

**Domain:** Habits  
**Ownership:** User  
**Mutability:** Full (user-controlled)

---

## Purpose

The `habit` entity defines a trackable behavior that users want to build or maintain. It stores the habit configuration but not completion data (see [[data-model/02-habits/habit-completion|habit_completion]]). Completing habits earns [[data-model/03-rewards/reward-balance|XP and coins]] via [[data-model/03-rewards/reward-transaction|reward transactions]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| name | String(100) | Yes | - | Habit name |
| description | Text | No | null | Detailed description |
| icon | String(50) | No | '📌' | Emoji or icon code |
| color | String(20) | No | '#6366f1' | Hex color code |
| frequency | Enum | Yes | 'daily' | Tracking frequency |
| target_days | Integer[] | No | null | Specific days (for weekly) |
| target_count | Integer | No | 1 | Completions per period |
| reminder_time | Time | No | null | Daily reminder time |
| reminder_enabled | Boolean | No | false | Reminder active |
| is_archived | Boolean | No | false | Hidden from active list |
| sort_order | Integer | No | 0 | Display order |
| created_at | Timestamp | Yes | NOW() | Creation time |
| updated_at | Timestamp | Yes | NOW() | Last modification |
| deleted_at | Timestamp | No | null | Soft delete timestamp |

---

## Frequency Types

| Value | Description | Target Days |
|-------|-------------|-------------|
| daily | Every day | Not used |
| weekly | Specific days | Array of 0-6 (Sun-Sat) |
| custom | N times per week | Not used, uses target_count |

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Owner |
| [[data-model/02-habits/habit-completion\|habit_completion]] | 1:N | Completion records |
| [[data-model/02-habits/habit-streak\|habit_streak]] | 1:1 | Streak cache |

---

## Lifecycle

### Creation
- User creates via habits page
- Validates name uniqueness per user
- Initializes streak record

### Updates
- User can modify all fields
- Name change doesn't affect completions
- Archive hides from dashboard but preserves data

### Deletion
- Soft delete sets `deleted_at`
- Completions preserved for history
- Hard delete only via GDPR

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | Yes | Own only | Own only | Own only |
| User (other) | No | No | No | No |
| Admin | No | All | No | No |
| System | No | All | Yes | Yes |

---

## Constraints

1. **Name uniqueness:** Unique per user (where not deleted)
2. **Target count:** Must be >= 1
3. **Target days:** Valid day indices (0-6)
4. **Color format:** Valid hex color

---

## Computed Properties

| Property | Calculation |
|----------|-------------|
| is_due_today | Based on frequency and target_days |
| completion_rate | completions / expected over period |
| current_streak | From [[data-model/02-habits/habit-streak|habit_streak]] cache |

Streaks can be protected using [[data-model/02-habits/streak-freeze|streak freezes]] purchased from the [[data-model/06-shop/shop-item|shop]].

---

## Dashboard Usage

### User Dashboard
- Habit list on main dashboard
- Completion checkboxes
- Streak display
- Archive toggle in settings

### Admin Dashboard
- Aggregate habit statistics
- No individual habit access
- Template management (separate entity)

---

## Related Documentation

- [[data-model/02-habits/habit-completion|Habit Completion]]
- [[data-model/02-habits/habit-streak|Habit Streak]]
- [[data-model/02-habits/streak-freeze|Streak Freeze]]
- [[data-model/03-rewards/reward-transaction|Reward Transaction]]
- [[data-model/03-rewards/achievements|Achievements]] - Habit achievements
- [[data-model/10-notifications/notification|Notification]] - Habit reminders
- [[data-model/99-reference/data-ownership|Data Ownership]]
