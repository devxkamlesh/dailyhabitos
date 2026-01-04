# Notification Entity

**Domain:** Notifications  
**Ownership:** System  
**Mutability:** Read status only

---

## Purpose

The `notification` entity stores [[data-model/01-user-core/user|user]] alerts, reminders, and system messages. Supports multiple notification types and delivery channels. Preferences controlled via [[data-model/01-user-core/user-settings|user_settings]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| type | Enum | Yes | - | Notification type |
| title | String(200) | Yes | - | Notification title |
| body | Text | No | null | Notification body |
| data | JSONB | No | {} | Type-specific data |
| is_read | Boolean | No | false | Read status |
| read_at | Timestamp | No | null | When read |
| action_url | Text | No | null | Click destination |
| created_at | Timestamp | Yes | NOW() | Creation time |
| expires_at | Timestamp | No | null | Auto-delete time |

---

## Notification Types

| Type | Description | Data Fields |
|------|-------------|-------------|
| habit_reminder | [[data-model/02-habits/habit|Habit]] due reminder | habit_id, habit_name |
| streak_warning | [[data-model/02-habits/habit-streak|Streak]] at risk | habit_id, streak_count |
| streak_lost | [[data-model/02-habits/habit-streak|Streak]] broken | habit_id, lost_streak |
| friend_request | New [[data-model/07-social/friendship|friend]] request | from_user_id, from_name |
| friend_accepted | Request accepted | friend_id, friend_name |
| achievement | [[data-model/03-rewards/achievements|Achievement]] earned | achievement_key, name |
| level_up | [[data-model/03-rewards/level-system|Level]] increased | new_level, rewards |
| plan_expiry | [[data-model/08-billing/user-subscription|Subscription]] expiring | days_remaining, plan |
| system | System announcement | priority, category |

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Recipient |

---

## Lifecycle

### Creation
1. System event triggers notification
2. Creates notification record
3. Optionally sends push notification
4. Optionally sends email

### Read
1. User views notification
2. Set is_read = true, read_at = NOW()

### Deletion
- Auto-delete after expires_at
- User can dismiss (soft delete)
- Bulk cleanup via cron

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | No | Own only | Read status | Dismiss |
| User (other) | No | No | No | No |
| Admin | Yes | All | No | No |
| System | Yes | All | Yes | Yes |

---

## Constraints

1. **Valid type:** Must be known notification type
2. **Valid user:** user_id must exist
3. **Title required:** Cannot be empty

---

## Delivery Channels

| Channel | Trigger | User Control |
|---------|---------|--------------|
| In-app | Always | Cannot disable |
| Push | If enabled | notifications_enabled |
| Email | If enabled | email_notifications |

---

## Query Patterns

### Get unread notifications
```sql
SELECT * FROM notification
WHERE user_id = ? AND is_read = false
ORDER BY created_at DESC
LIMIT 50
```

### Get notification count
```sql
SELECT COUNT(*) FROM notification
WHERE user_id = ? AND is_read = false
```

### Mark all as read
```sql
UPDATE notification
SET is_read = true, read_at = NOW()
WHERE user_id = ? AND is_read = false
```

---

## Dashboard Usage

### User Dashboard
- Notification bell with count
- Notification dropdown/page
- Mark as read actions
- Notification preferences

### Admin Dashboard
- Send system notifications
- Notification analytics
- Delivery statistics

---

## Retention Policy

| Type | Retention |
|------|-----------|
| Read notifications | 30 days |
| Unread notifications | 90 days |
| System announcements | Until dismissed |

---

## Related Documentation

- [[data-model/01-user-core/user-settings|User Settings]]
- [[data-model/03-rewards/achievements|Achievements]]
- [[data-model/07-social/friendship|Friendship]]
- [[data-model/02-habits/habit|Habit]] - Habit reminders
- [[data-model/02-habits/habit-streak|Habit Streak]] - Streak warnings
- [[data-model/08-billing/user-subscription|User Subscription]] - Plan expiry
- [[data-model/03-rewards/level-system|Level System]] - Level-up alerts
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
