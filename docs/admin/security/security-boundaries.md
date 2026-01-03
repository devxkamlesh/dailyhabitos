# Security Boundaries

## Purpose

Define clear security boundaries for the Admin Dashboard to prevent unauthorized access, privilege escalation, and data breaches.

## Authentication Requirements

### Admin Authentication Flow

1. User authenticates via standard Supabase Auth
2. JWT token is validated on each request
3. `validateAdminAuth` middleware checks `user_admin_role` table
4. Role and permissions are attached to request context
5. Endpoint-specific authorization checks apply

### Token Requirements

| Requirement | Value |
|-------------|-------|
| Token Type | JWT (Supabase) |
| Expiry | Standard session (configurable) |
| Refresh | Automatic via Supabase |
| Storage | HttpOnly cookie preferred |

### Failed Authentication

- Invalid token → 401 Unauthorized
- Valid token, no admin role → 403 Forbidden
- Valid token, insufficient role → 403 Forbidden

## Authorization Model

### Role-Based Access Control (RBAC)

Each endpoint declares required role(s):

```typescript
// Example: Requires admin or higher
const authResult = await validateAdminAuth(request)
if (!authResult.success) {
  return NextResponse.json({ error: authResult.error }, { status: 403 })
}
```

### Permission Checks

Beyond role, specific permissions may be checked:

| Permission | Description | Roles |
|------------|-------------|-------|
| `users.read` | View user list | all |
| `users.write` | Modify users | admin+ |
| `users.ban` | Ban users | admin+ |
| `settings.read` | View settings | admin+ |
| `settings.write` | Modify settings | admin+ |
| `settings.security` | Security settings | super_admin |
| `admins.manage` | Manage admin accounts | super_admin |

## Data Access Boundaries

### What Admins CAN Access

- User profile information (email, name, avatar)
- Subscription status and history
- Aggregated activity metrics
- System settings and configuration
- Audit logs (within role limits)
- Badge and feature flag configuration

### What Admins CANNOT Access

- User passwords (hashed, never exposed)
- Payment card details (handled by Razorpay)
- Private journal entries (user content)
- Habit names/details (user content)
- Other admin credentials
- Raw database access

### PII Handling

| Data Type | Access Level | Logging |
|-----------|--------------|---------|
| Email | Admin+ | Access logged |
| Full Name | Admin+ | Access logged |
| IP Address | Super Admin | Always logged |
| Payment Info | Never | N/A |
| User Content | Never | N/A |

## Action Boundaries

### Self-Protection

Admins cannot perform certain actions on themselves:

- Cannot ban own account
- Cannot remove own admin role
- Cannot downgrade own role

### Hierarchy Protection

Lower roles cannot affect higher roles:

- Admin cannot modify super_admin
- Moderator cannot modify admin
- No role can create higher role

### Protected Resources

Some resources have additional protection:

| Resource | Protection |
|----------|------------|
| Core feature flags | Cannot disable |
| System settings (security) | Super admin only |
| Audit logs | Append-only, no delete |
| Admin accounts | Super admin only |

## Rate Limiting

### Admin Endpoints

| Endpoint Type | Limit | Window |
|---------------|-------|--------|
| Read operations | 100 | 1 minute |
| Write operations | 20 | 1 minute |
| Bulk operations | 5 | 1 minute |

### Exceeded Limits

- 429 Too Many Requests
- Retry-After header provided
- Logged as potential abuse

## Session Security

### Session Management

- Sessions tied to IP (optional, configurable)
- Concurrent session limit (configurable)
- Automatic logout on role change
- Manual session revocation available

### Session Timeout

| Scenario | Timeout |
|----------|---------|
| Active use | 8 hours |
| Idle | 30 minutes |
| Remember me | 7 days |

## Audit Trail

### What is Logged

Every admin action logs:

- Admin user ID
- Action performed
- Target resource
- Before/after values (for changes)
- Timestamp
- IP address (if available)
- User agent (if available)

### Log Retention

- Security events: 5 years
- User modifications: 2 years
- General actions: 1 year

### Log Access

- Logs are append-only
- No modification or deletion
- Export requires super_admin

## Network Security

### HTTPS Requirement

All admin endpoints require HTTPS. HTTP requests are rejected.

### CORS Policy

Admin API should have restrictive CORS:

```
Access-Control-Allow-Origin: <admin-domain-only>
Access-Control-Allow-Credentials: true
```

### IP Restrictions (Optional)

For high-security deployments:

- Whitelist admin IP ranges
- VPN requirement for admin access
- Geo-blocking for admin endpoints

## Incident Response

### Suspicious Activity Triggers

- Multiple failed auth attempts
- Unusual access patterns
- Bulk data access
- Off-hours activity
- Actions from new IP

### Response Actions

1. Alert super_admin
2. Log detailed context
3. Optional: Temporary account lock
4. Optional: Require re-authentication

## Security Checklist

### Implementation Requirements

- [ ] All admin endpoints use `validateAdminAuth`
- [ ] Role checks before sensitive operations
- [ ] All actions logged to audit trail
- [ ] Rate limiting on all endpoints
- [ ] Input validation on all inputs
- [ ] No sensitive data in error messages
- [ ] HTTPS enforced
- [ ] Session management implemented

### Operational Requirements

- [ ] CRON_SECRET is strong and unique
- [ ] Admin accounts use strong passwords
- [ ] Regular audit log review
- [ ] Incident response plan documented
- [ ] Admin access regularly reviewed

## Open Questions

1. Should admin sessions require 2FA?
2. Should there be IP-based session binding?
3. What is the maximum concurrent admin sessions?
4. Should there be a "break glass" emergency access procedure?
5. How should admin account recovery work?
6. Should there be automatic suspicious activity detection?
