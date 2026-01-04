# Audit Requirements

## Purpose

Define what must be logged, how it must be logged, and why. Audit logging is essential for security, compliance, accountability, and debugging.

## Core Principles

1. **Completeness** - Every admin action is logged
2. **Immutability** - Logs cannot be modified or deleted
3. **Attribution** - Every log entry identifies who acted
4. **Context** - Sufficient detail to understand what happened
5. **Timeliness** - Logs are written immediately, not batched

## What Must Be Logged

### User Management Actions

| Action | Required Fields |
|--------|-----------------|
| View user details | admin_id, target_user_id |
| Ban user | admin_id, target_user_id, reason, duration |
| Unban user | admin_id, target_user_id |
| Update plan | admin_id, target_user_id, old_plan, new_plan, expires_at |
| Grant rewards | admin_id, target_user_id, reward_type, amount |
| Award badge | admin_id, target_user_id, badge_id |

### Badge Management Actions

| Action | Required Fields |
|--------|-----------------|
| Create badge | admin_id, badge_id, badge_name, all_initial_values |
| Update badge | admin_id, badge_id, changed_fields, old_values, new_values |
| Delete badge | admin_id, badge_id, badge_name |

### Feature Flag Actions

| Action | Required Fields |
|--------|-----------------|
| Create flag | admin_id, flag_id, feature_key |
| Update flag | admin_id, flag_id, field, old_value, new_value, reason |
| Delete flag | admin_id, flag_id, feature_key, reason |
| Toggle flag | admin_id, flag_id, old_enabled, new_enabled |

### System Settings Actions

| Action | Required Fields |
|--------|-----------------|
| Update setting | admin_id, setting_key, old_value, new_value |
| Create setting | admin_id, setting_key, initial_value, category |

### Content Moderation Actions

| Action | Required Fields |
|--------|-----------------|
| Review report | admin_id, report_id, action_taken, notes |

### Announcement Actions

| Action | Required Fields |
|--------|-----------------|
| Send announcement | admin_id, announcement_id, title, target_audience |

### Admin Management Actions (Super Admin)

| Action | Required Fields |
|--------|-----------------|
| Create admin | super_admin_id, new_admin_id, role |
| Update admin role | super_admin_id, target_admin_id, old_role, new_role |
| Deactivate admin | super_admin_id, target_admin_id, reason |

## What Should NOT Be Logged

- User passwords (even hashed)
- Full payment card numbers
- Session tokens
- API keys
- Personal health information
- Private user content (journal entries, habit details)

## Log Entry Structure

### Standard Fields

```typescript
interface AuditLogEntry {
  id: string              // Unique log ID
  admin_id: string        // Who performed action
  admin_email: string     // For quick identification
  action: string          // What was done
  target_type: string     // Category of target
  target_id: string       // Specific target
  details: object         // Action-specific data
  ip_address: string      // Admin's IP
  user_agent: string      // Admin's browser/client
  created_at: string      // When (server time)
}
```

### Details Object Examples

**Ban User:**
```json
{
  "reason": "Terms of service violation",
  "duration": "permanent",
  "previous_bans": 0
}
```

**Update Plan:**
```json
{
  "old_plan": "free",
  "new_plan": "pro",
  "expires_at": "2026-12-25T00:00:00Z",
  "reason": "Customer support compensation"
}
```

**Update Feature Flag:**
```json
{
  "field": "enabled",
  "old_value": "false",
  "new_value": "true",
  "reason": "Feature ready for production"
}
```

## Log Storage

### Database Table

```sql
audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES user(id),
  admin_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  details JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
)
```

### Indexes

```sql
CREATE INDEX idx_audit_logs_admin_id ON audit_logs(admin_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_target ON audit_logs(target_type, target_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
```

## Retention Policy

| Log Category | Retention | Reason |
|--------------|-----------|--------|
| Security events | 5 years | Compliance, investigation |
| Financial actions | 7 years | Tax, legal requirements |
| User modifications | 2 years | Support, disputes |
| General admin | 1 year | Operational |

### Archival

After retention period:
1. Export to cold storage (S3, etc.)
2. Remove from active database
3. Maintain index for retrieval

## Access Control

### Who Can View Logs

| Role | Access |
|------|--------|
| Super Admin | All logs |
| Admin | All except admin-on-admin |
| Moderator | Own actions only |
| Analyst | Read-only, all logs |

### Who Can Export Logs

- Super Admin only
- Export action is itself logged

### Who Can Delete Logs

- No one (immutable)
- Archival is automated based on retention

## Compliance Considerations

### GDPR

- Logs containing user IDs may be subject to erasure requests
- Consider pseudonymization for long-term retention
- Document lawful basis for logging

### SOC 2

- Demonstrate complete audit trail
- Show access controls on logs
- Prove immutability

### PCI DSS (if applicable)

- No cardholder data in logs
- Access logging for payment-related actions
- Log retention per PCI requirements

## Implementation Checklist

### For Each Admin Action

- [ ] Call `logAction()` after successful operation
- [ ] Include all required fields
- [ ] Handle logging failure gracefully (don't fail main operation)
- [ ] Use server-side timestamp

### For Log Viewing

- [ ] Implement pagination
- [ ] Support filtering by all indexed fields
- [ ] Respect role-based access
- [ ] Log export operations

### For Log Integrity

- [ ] No UPDATE or DELETE permissions on audit_logs
- [ ] Database triggers to prevent modification
- [ ] Regular integrity checks

## Failure Handling

If logging fails:

1. Log error to application logs
2. Do NOT fail the main operation
3. Alert operations team
4. Queue for retry if possible

Logging failure should never block legitimate admin actions, but should be treated as a high-priority issue.

## Open Questions

1. Should there be real-time log streaming for security monitoring?
2. Should logs be replicated to external SIEM?
3. How should log search handle large result sets?
4. Should there be automatic anomaly detection on logs?
5. How should GDPR erasure requests affect audit logs?
6. Should there be a "sensitive action" flag requiring additional confirmation?
