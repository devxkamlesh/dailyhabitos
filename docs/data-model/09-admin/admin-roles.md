# Admin Roles System

**Domain:** Admin  
**Entities:** admin_role, user_admin_role

---

## Overview

The admin system provides role-based access control for administrative functions. Roles define permissions; assignments grant roles to [[data-model/01-user-core/user|users]]. All role changes logged in [[data-model/11-audit/audit-log|audit_log]].

---

## Admin Role Entity

**Ownership:** System  
**Mutability:** System-controlled

### Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| key | String(50) | Yes | - | Unique identifier |
| name | String(100) | Yes | - | Display name |
| description | Text | No | null | Role description |
| permissions | JSONB | Yes | [] | Permission list |
| created_at | Timestamp | Yes | NOW() | Creation time |

### Default Roles

| Key | Name | Permissions |
|-----|------|-------------|
| super_admin | Super Admin | ["*"] (all) |
| admin | Admin | users.*, content.*, analytics.read |
| moderator | Moderator | users.read, content.moderate |
| support | Support | users.read, orders.read, subscriptions.read |

---

## User Admin Role Entity

**Ownership:** System  
**Mutability:** System-controlled

### Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| role_key | String(50) | Yes | - | FK to admin_role.key |
| granted_by | UUID | No | null | FK to user.id (granter) |
| granted_at | Timestamp | Yes | NOW() | Assignment time |
| expires_at | Timestamp | No | null | Role expiration |

---

## Permission Structure

Permissions use dot notation:

```
domain.action

Examples:
- users.read
- users.ban
- users.*        (all user actions)
- content.manage
- analytics.read
- *              (superadmin only)
```

### Permission Domains

| Domain | Actions |
|--------|---------|
| users | read, [[data-model/09-admin/user-ban|ban]], unban, grant_rewards |
| content | read, manage, moderate |
| analytics | read, export (see [[data-model/11-audit/analytics-event|analytics_event]]) |
| billing | read, refund (see [[data-model/08-billing/payment|payment]]) |
| system | [[data-model/09-admin/system-config|config]], [[data-model/09-admin/feature-flags|feature_flags]] |
| admin | roles, [[data-model/11-audit/audit-log|audit]] |

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Admin user |
| [[data-model/01-user-core/user\|user]] | N:1 | Granter |

---

## Lifecycle

### Role Assignment
1. Super admin selects user
2. Assigns role with optional expiry
3. Creates user_admin_role record
4. Logs to audit_log

### Role Revocation
1. Super admin removes role
2. Deletes user_admin_role record
3. Logs to audit_log

### Role Expiration
- Cron job checks expires_at
- Expired roles auto-removed
- User notified

---

## Access Rules

### admin_role

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User | No | No | No | No |
| Admin | No | Own role | No | No |
| Super Admin | Yes | All | Yes | Yes |
| System | Yes | All | Yes | Yes |

### user_admin_role

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User | No | No | No | No |
| Admin | No | Own | No | No |
| Super Admin | Yes | All | Yes | Yes |
| System | Yes | All | Yes | Yes |

---

## Permission Check

```javascript
function hasPermission(userId, permission) {
  const roles = getUserAdminRoles(userId)
  
  for (const role of roles) {
    if (role.expires_at && role.expires_at < now()) continue
    
    const rolePerms = getRole(role.role_key).permissions
    
    if (rolePerms.includes('*')) return true
    if (rolePerms.includes(permission)) return true
    
    // Check wildcard (e.g., users.* matches users.read)
    const [domain] = permission.split('.')
    if (rolePerms.includes(`${domain}.*`)) return true
  }
  
  return false
}
```

---

## Dashboard Usage

### Admin Dashboard
- Role management (super admin only)
- User role assignments
- Permission audit

### Access Control
- All admin pages check permissions
- Unauthorized access logged
- Graceful permission denied handling

---

## Security Considerations

1. **No self-promotion:** Users cannot grant themselves roles
2. **Audit trail:** All role changes logged
3. **Expiration:** Temporary access via expires_at
4. **Separation:** Admin roles separate from user data

---

## Related Documentation

- [[data-model/01-user-core/user|User Entity]]
- [[data-model/11-audit/audit-log|Audit Log]]
- [[data-model/09-admin/feature-flags|Feature Flags]]
- [[data-model/09-admin/user-ban|User Ban]]
- [[data-model/09-admin/system-config|System Config]]
- [[data-model/99-reference/data-ownership|Data Ownership]]
