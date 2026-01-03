# Admin Roles and Privileges

## Overview

Admin access is controlled through the `user_admin_role` table. Each admin has a role that determines their capabilities within the dashboard.

## Role Hierarchy

```
super_admin
    └── admin
        └── moderator
            └── analyst (read-only)
```

Higher roles inherit all permissions from lower roles.

## Role Definitions

### Super Admin

**Purpose:** Complete system control for platform owners/founders.

**Capabilities:**
- All admin capabilities
- Create/remove other admins
- Modify system-critical settings
- Access all audit logs including admin actions
- Override any restriction

**Assignment:** Manual database entry only. Cannot be assigned through UI.

### Admin

**Purpose:** Day-to-day platform operations.

**Capabilities:**
- User management (view, ban, unban, modify plans)
- Badge management (create, update, delete)
- Feature flag management
- System settings (non-critical)
- Grant rewards to users
- View analytics and metrics
- View audit logs (excluding admin-on-admin actions)

**Assignment:** By super_admin only.

### Moderator

**Purpose:** Content moderation and user support.

**Capabilities:**
- View user profiles and activity
- Review reported content
- Issue warnings to users
- Temporary bans (up to 7 days)
- View limited analytics

**Restrictions:**
- Cannot modify plans or subscriptions
- Cannot grant rewards
- Cannot access system settings
- Cannot manage badges or feature flags

**Assignment:** By admin or super_admin.

### Analyst

**Purpose:** Business intelligence and reporting.

**Capabilities:**
- View all analytics dashboards
- View all metrics
- View audit logs (read-only)
- Export data (if enabled)

**Restrictions:**
- No write operations
- Cannot view individual user PII beyond aggregates
- Cannot access system settings

**Assignment:** By admin or super_admin.

## Permission Matrix

| Action | Super Admin | Admin | Moderator | Analyst |
|--------|:-----------:|:-----:|:---------:|:-------:|
| View analytics | ✓ | ✓ | Limited | ✓ |
| View metrics | ✓ | ✓ | ✗ | ✓ |
| View users | ✓ | ✓ | ✓ | ✗ |
| Ban/unban users | ✓ | ✓ | Temp only | ✗ |
| Modify user plans | ✓ | ✓ | ✗ | ✗ |
| Grant rewards | ✓ | ✓ | ✗ | ✗ |
| Manage badges | ✓ | ✓ | ✗ | ✗ |
| Manage feature flags | ✓ | ✓ | ✗ | ✗ |
| Modify settings | ✓ | Non-critical | ✗ | ✗ |
| View audit logs | ✓ | ✓ | Limited | ✓ |
| Manage admins | ✓ | ✗ | ✗ | ✗ |
| Export data | ✓ | ✓ | ✗ | ✓ |

## Authentication Flow

1. User authenticates via standard auth flow
2. Middleware checks `user_admin_role` table for user's role
3. If no role found → 403 Forbidden
4. If role found → Request proceeds with role context
5. Each endpoint validates role has required permission

## Database Schema Reference

```sql
-- V2 Schema
user_admin_role (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES user(id),
  role TEXT CHECK (role IN ('super_admin', 'admin', 'moderator', 'analyst')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
```

## Security Considerations

- Admin sessions should have shorter expiry than regular users
- All admin actions are logged to `audit_logs`
- Failed admin auth attempts should trigger alerts
- Admin accounts should require 2FA (future consideration)

## Open Questions

1. Should moderators be able to see user email addresses?
2. Should analysts have access to individual user data for support escalations?
3. What is the maximum ban duration for moderators?
4. Should there be a "support" role between moderator and analyst?
