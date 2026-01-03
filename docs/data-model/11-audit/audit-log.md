# Audit Log Entity

**Domain:** Audit  
**Ownership:** System  
**Mutability:** Immutable (append-only)

---

## Purpose

The `audit_log` entity records all sensitive operations for security, compliance, and debugging. This is an immutable append-only log. Covers [[data-model/09-admin/admin-roles|admin]] actions, [[data-model/08-billing/payment|payments]], [[data-model/09-admin/user-ban|bans]], and security events.

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| actor_id | UUID | No | null | User who performed action |
| actor_type | Enum | Yes | - | Actor type |
| action | String(100) | Yes | - | Action performed |
| resource_type | String(50) | Yes | - | Affected resource type |
| resource_id | UUID | No | null | Affected resource ID |
| old_value | JSONB | No | null | Previous state |
| new_value | JSONB | No | null | New state |
| ip_address | String(45) | No | null | Request IP |
| user_agent | Text | No | null | Request user agent |
| metadata | JSONB | No | {} | Additional context |
| created_at | Timestamp | Yes | NOW() | Event time |

---

## Actor Types

| Type | Description |
|------|-------------|
| user | Regular user |
| admin | Admin user |
| system | Automated process |
| webhook | External webhook |

---

## Logged Actions

### User Actions
- user.login
- user.logout
- user.password_change
- user.email_change
- user.delete_request

### Admin Actions
- admin.user_ban (see [[data-model/09-admin/user-ban|user_ban]])
- admin.user_unban
- admin.role_grant (see [[data-model/09-admin/admin-roles|admin_roles]])
- admin.role_revoke
- admin.config_change (see [[data-model/09-admin/system-config|system_config]])
- admin.feature_flag_change (see [[data-model/09-admin/feature-flags|feature_flags]])

### System Actions
- system.subscription_expire
- system.streak_reset
- system.data_cleanup
- system.backup_complete

### Security Events
- security.login_failed
- security.rate_limit_exceeded
- security.suspicious_activity

---

## Immutability

This table is **append-only**:
- No UPDATE operations allowed
- No DELETE operations allowed
- Records preserved indefinitely (or per retention policy)

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Actor (optional) |

---

## Lifecycle

### Creation
1. Sensitive action occurs
2. System captures context
3. Creates audit_log record
4. Original action proceeds

### No Updates
- Logs are permanent
- Corrections noted in new entries

### Retention
- Hot storage: 90 days
- Cold storage: 7 years (compliance)
- Anonymization after retention

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User | No | No | No | No |
| Admin | No | All | No | No |
| Super Admin | No | All | No | No |
| System | Yes | All | No | No |

---

## Constraints

1. **Valid action:** Must be known action type
2. **Actor consistency:** actor_id required if actor_type != 'system'
3. **Timestamp accuracy:** created_at must be accurate

---

## Query Patterns

### Get user activity
```sql
SELECT * FROM audit_log
WHERE actor_id = ?
ORDER BY created_at DESC
LIMIT 100
```

### Get admin actions
```sql
SELECT * FROM audit_log
WHERE actor_type = 'admin'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
```

### Get security events
```sql
SELECT * FROM audit_log
WHERE action LIKE 'security.%'
ORDER BY created_at DESC
LIMIT 100
```

---

## Dashboard Usage

### Admin Dashboard
- Audit log viewer
- Filter by action/actor/resource
- Export for compliance
- Security event alerts

### User Dashboard
- Not accessible (admin only)

---

## Performance Considerations

- High-volume table
- Partition by month
- Index on (actor_id, created_at)
- Index on (action, created_at)
- Archive old partitions

---

## Compliance

- GDPR: Anonymize after retention
- SOC2: Retain for audit period
- PCI: Log all payment actions

---

## Related Documentation

- [[data-model/09-admin/admin-roles|Admin Roles]]
- [[data-model/09-admin/user-ban|User Ban]]
- [[data-model/09-admin/feature-flags|Feature Flags]]
- [[data-model/09-admin/system-config|System Config]]
- [[data-model/11-audit/analytics-event|Analytics Event]]
- [[data-model/08-billing/payment|Payment]] - Payment audit
- [[data-model/99-reference/data-ownership|Data Ownership]]
