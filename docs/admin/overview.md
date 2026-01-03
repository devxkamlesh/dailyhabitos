# Admin Dashboard Overview

## Purpose

The Admin Dashboard is an internal operations interface for managing the Habitos platform. It provides authorized administrators with tools to:

- Monitor system health and performance
- Manage users and subscriptions
- Configure feature availability
- Review audit trails
- Manage gamification content (badges)
- Respond to system issues

## What the Admin Dashboard is NOT

- **Not a customer support portal** - Direct user communication happens through separate channels
- **Not a content management system** - User-generated content (habits, journals) is not editable by admins
- **Not a billing system** - Payment processing is handled by Razorpay; admin only views/manages subscription status
- **Not a development environment** - No code deployment or database schema changes
- **Not accessible to regular users** - Strictly internal tool

## Admin Roles

See [[admin/roles.md]] for detailed role definitions.

| Role | Description | Access Level |
|------|-------------|--------------|
| `super_admin` | Full system access | All capabilities |
| `admin` | Standard admin operations | User management, badges, settings |
| `moderator` | Content moderation only | View users, review reports |
| `analyst` | Read-only analytics | View metrics, analytics, audit logs |

## Core Domains

The Admin Dashboard covers these functional areas:

| Domain | Documentation | Primary API |
|--------|---------------|-------------|
| User Management | [[admin/domains/user-management.md]] | `/api/admin/users` |
| Analytics | [[admin/domains/analytics.md]] | `/api/admin/analytics` |
| Metrics | [[admin/domains/metrics.md]] | `/api/admin/metrics` |
| Feature Flags | [[admin/domains/feature-flags.md]] | `/api/admin/feature-flags` |
| Badges | [[admin/domains/badges.md]] | `/api/admin/badges` |
| System Settings | [[admin/domains/system-settings.md]] | `/api/admin/settings` |
| Audit Logs | [[admin/domains/audit-logs.md]] | `/api/admin/audit-logs` |

## System Operations

| Operation | Documentation | Primary API |
|-----------|---------------|-------------|
| Health Monitoring | [[admin/system/health-monitoring.md]] | `/api/health` |
| Cron Jobs | [[admin/system/cron-jobs.md]] | `/api/cron/*` |

## Security & Compliance

- [[admin/security/security-boundaries.md]] - Access control and authorization
- [[admin/security/audit-requirements.md]] - What must be logged and why

## API Reference

Complete API documentation: [[admin/api/api-reference.md]]

## Implementation Status

### ✅ Done
| Page | Route | Description |
|------|-------|-------------|
| Dashboard | `/admin` | Overview metrics, quick actions, system status |

### 🔲 Priority 1 (Mandatory)
| Page | Route | Description |
|------|-------|-------------|
| Users | `/admin/users` | List/search users, view details, ban/unban |
| Feature Flags | `/admin/feature-flags` | Toggle features, set plans, rollout % |
| Admin Roles | `/admin/admins` | Manage admin access |

### 🔲 Priority 2 (Important)
| Page | Route | Description |
|------|-------|-------------|
| Analytics | `/admin/analytics` | User growth, DAU, retention charts |
| Shop Items | `/admin/shop` | CRUD shop items, prices |
| Badges | `/admin/badges` | CRUD badges, unlock criteria |
| Billing | `/admin/billing` | Orders, refunds, revenue |

### 🔲 Priority 3 (Useful)
| Page | Route | Description |
|------|-------|-------------|
| Notifications | `/admin/notifications` | Send push notifications |
| Announcements | `/admin/announcements` | In-app announcements |
| System Config | `/admin/settings` | App config, maintenance mode |
| Database | `/admin/database` | Read-only queries, exports |

## Implementation Readiness

This documentation is designed to directly guide frontend implementation. Each domain document includes:

- Purpose and scope
- Data displayed
- Actions available
- API endpoints used
- Audit requirements
- Error handling
- Open questions

## Document Index

```
docs/admin/
├── overview.md (this file)
├── roles.md
├── domains/
│   ├── user-management.md
│   ├── analytics.md
│   ├── metrics.md
│   ├── feature-flags.md
│   ├── badges.md
│   ├── system-settings.md
│   └── audit-logs.md
├── system/
│   ├── health-monitoring.md
│   └── cron-jobs.md
├── security/
│   ├── security-boundaries.md
│   └── audit-requirements.md
└── api/
    └── api-reference.md
```

## Out of Scope

The following are intentionally NOT part of the Admin Dashboard:

1. **User Content Editing** - Admins cannot view or modify user habits, journal entries, or focus sessions
2. **Direct Database Access** - All operations go through API endpoints
3. **Payment Processing** - Handled entirely by Razorpay; admin only views status
4. **Code Deployment** - Separate CI/CD process
5. **Infrastructure Management** - Handled by hosting platform (Vercel, etc.)
6. **Customer Support Chat** - Separate system if needed
7. **Email Marketing** - Separate system if needed

## Documentation Status

This documentation is **COMPLETE** and ready for implementation.

All sections include:
- Purpose and scope
- Data structures
- Available actions
- API endpoints
- Error handling
- Security considerations
- Audit requirements
- Open questions for future decisions

The implementation team can proceed with frontend development using this documentation as the authoritative specification.
