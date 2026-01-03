# User Settings Entity

**Domain:** Identity  
**Ownership:** User  
**Mutability:** Full (user-controlled)

---

## Purpose

The `user_setting` entity stores user preferences for app behavior, [[data-model/10-notifications/notification|notifications]], and feature configuration. Separated from [[data-model/01-user-core/user-profile|profile]] for clear responsibility.

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| theme | Enum | No | 'system' | UI theme preference |
| language | String(10) | No | 'en' | Locale code |
| notifications_enabled | Boolean | No | true | Push notifications |
| email_notifications | Boolean | No | true | Email alerts |
| sound_enabled | Boolean | No | true | In-app sounds |
| haptic_enabled | Boolean | No | true | Vibration feedback |
| focus_settings | JSONB | No | See below | Focus timer config |
| created_at | Timestamp | Yes | NOW() | Record creation |
| updated_at | Timestamp | Yes | NOW() | Last modification |

---

## Theme Options

| Value | Description |
|-------|-------------|
| light | Light mode |
| dark | Dark mode |
| system | Follow OS preference |

---

## Focus Settings Structure

These settings control [[data-model/04-focus/focus-session|focus session]] behavior:

```json
{
  "focus_duration": 25,      // minutes
  "short_break": 5,          // minutes
  "long_break": 15,          // minutes
  "sessions_before_long": 4, // sessions before long break
  "auto_start_breaks": false,
  "auto_start_focus": false
}
```

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | 1:1 | Parent identity |

---

## Lifecycle

### Creation
- Auto-created when `user` record is created
- All fields use sensible defaults

### Updates
- User can modify all fields except id, user_id
- Changes take effect immediately
- No validation beyond type constraints

### Deletion
- Cascade deleted with user
- No soft delete needed

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | No | Yes | Yes | No |
| User (other) | No | No | No | No |
| Admin | No | Yes | No | No |
| System | Yes | All | Yes | Yes |

---

## Constraints

1. **One setting per user:** user_id is unique
2. **Theme values:** Must be 'light', 'dark', or 'system'
3. **Language format:** Valid ISO 639-1 code

---

## Dashboard Usage

### User Dashboard
- Settings page displays all preferences
- Theme toggle in header/sidebar
- Notification preferences in settings

### Admin Dashboard
- Not displayed (private user data)
- May be used for analytics aggregation

---

## Related Documentation

- [[data-model/01-user-core/user|User Entity]]
- [[data-model/01-user-core/user-profile|User Profile]]
- [[data-model/04-focus/focus-session|Focus Session]]
- [[data-model/10-notifications/notification|Notification]] - Notification preferences
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
