# User Ban System

**Domain:** Admin  
**Entities:** user (ban fields), user_ban_history

---

## Overview

The ban system restricts [[data-model/01-user-core/user|user]] access temporarily or permanently. Supports temp bans with auto-expiry and permanent bans requiring manual removal. See [[data-model/01-user-core/user-states|user states]] for state transitions.

---

## Ban Types

| Type | Duration | Auto-Expire | Use Case |
|------|----------|-------------|----------|
| temp | 1 hour - 30 days | Yes | Minor violations |
| permanent | Indefinite | No | Severe violations |

---

## User Ban Fields

Located in [[data-model/01-user-core/user|user]] entity:

| Field | Type | Description |
|-------|------|-------------|
| is_banned | Boolean | Ban active flag |
| ban_type | Enum | 'temp' or 'permanent' |
| ban_reason | Text | Admin-provided reason |
| banned_at | Timestamp | When ban applied |
| banned_until | Timestamp | Temp ban expiry |
| banned_by | UUID | Admin who banned |

---

## Ban History Entity

**Ownership:** System  
**Mutability:** Immutable

### Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| action | Enum | Yes | - | 'ban' or 'unban' |
| ban_type | Enum | No | null | For ban actions |
| reason | Text | No | null | Action reason |
| duration_hours | Integer | No | null | For temp bans |
| banned_until | Timestamp | No | null | Expiry time |
| performed_by | UUID | No | null | Admin user |
| created_at | Timestamp | Yes | NOW() | Action time |

---

## Ban Flow

### Apply Temp Ban
1. Admin selects user and duration
2. Provides reason (optional)
3. System updates user record:
   - is_banned = true
   - ban_type = 'temp'
   - banned_until = NOW() + duration
4. Creates ban_history record
5. User immediately logged out

### Apply Permanent Ban
1. Admin selects user
2. Provides reason (recommended)
3. System updates user record:
   - is_banned = true
   - ban_type = 'permanent'
   - banned_until = null
4. Creates ban_history record
5. User immediately logged out

### Auto-Unban (Temp)
1. Cron job runs periodically
2. Finds users where:
   - is_banned = true
   - ban_type = 'temp'
   - banned_until < NOW()
3. Clears ban fields
4. Creates unban history record

### Manual Unban
1. Admin selects banned user
2. System clears all ban fields
3. Creates unban history record
4. User can log in again

---

## Enforcement Points

| Point | Action |
|-------|--------|
| Login | Reject if banned |
| API middleware | Check ban status |
| WebSocket | Disconnect if banned |
| Session refresh | Invalidate if banned |

---

## Access Rules

### Ban Actions

| Actor | Temp Ban | Permanent Ban | Unban |
|-------|----------|---------------|-------|
| User | No | No | No |
| Moderator | Yes | No | No |
| Admin | Yes | Yes | Yes |
| Super Admin | Yes | Yes | Yes |

### Ban History

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User | No | No | No | No |
| Admin | Via action | All | No | No |
| System | Yes | All | No | No |

---

## Duration Options

| Duration | Hours | Use Case |
|----------|-------|----------|
| 1 hour | 1 | Warning |
| 6 hours | 6 | Minor violation |
| 12 hours | 12 | Repeated minor |
| 1 day | 24 | Moderate violation |
| 3 days | 72 | Serious violation |
| 1 week | 168 | Major violation |
| 30 days | 720 | Severe violation |

---

## Dashboard Usage

### Admin Dashboard
- User list shows ban status
- Ban modal with type/duration selection
- Ban history view
- Bulk ban actions (with caution)

### Banned Users Page
- List of currently banned users
- Filter by ban type
- Quick unban action
- Ban expiry countdown

---

## User Experience

When banned, user sees:
- Login blocked with message
- Ban reason (if provided)
- Expiry time (for temp bans)
- Appeal contact (optional)

Banned users cannot access [[data-model/02-habits/habit|habits]], [[data-model/04-focus/focus-session|focus]], [[data-model/06-shop/shop-item|shop]], or any features. See [[data-model/01-user-core/user-states|user states]] for full capability matrix.

---

## Related Documentation

- [[data-model/01-user-core/user|User Entity]]
- [[data-model/01-user-core/user-states|User States]]
- [[data-model/09-admin/admin-roles|Admin Roles]]
- [[data-model/11-audit/audit-log|Audit Log]]
- [[data-model/10-notifications/notification|Notification]] - Ban notifications
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
