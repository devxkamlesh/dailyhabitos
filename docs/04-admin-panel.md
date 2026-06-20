# 04 · Admin Panel

The admin panel lives under `(admin)/admin/*` with its own shell
(`AdminSidebar` + `AdminHeader`). Navigation is organized into **8 collapsible
sections** (with search and expand/collapse), so the ~35 admin pages stay
manageable.

Access is gated by admin auth and an optional `ADMIN_IP_ALLOWLIST`.

## Sections

| Section | Pages |
| --- | --- |
| **Overview** | Dashboard (`/admin`), Analytics |
| **Users** | All Users, Admin Roles, Subscriptions, User Rewards |
| **Content** | Blog Posts, Achievements, Badges, Custom Tags, Shop Items, Streak Config |
| **Messaging** | Announcements, Push Notifications, Email Broadcast, Campaigns, Newsletter, Email Templates |
| **Support** | Contact Messages, Feature Requests, Banned Users |
| **Billing** | Orders, Transactions, Plan Config, Coupons |
| **System** | Feature Flags, System Config, Tracking Codes, Database, API Logs, Cron Jobs, System Health |
| **Audit** | Audit Logs, Active Sessions, Security Settings |

## Admin dashboard

`/admin` shows live metrics (users, completions, revenue, system health),
a "Needs Attention" panel (pending contacts / feature requests), quick actions,
and an Admin Sections grid. It polls `/api/admin/dashboard/metrics` and
`/api/admin/dashboard/activity` every 5 minutes.

## Notes

- The header **search** mirrors the sidebar exactly (kept in sync during cleanup).
- `/admin/emails` is the real email-template manager; its backend is
  `/api/admin/email-templates` (the duplicate *page* `admin/email-templates` was
  removed, the API was kept).
- **Feature Flags** (`/admin/feature-flags`) toggle features; **Feature Requests**
  (`/admin/features`) are user-submitted ideas — these are different things and
  intentionally separate.
- Cron jobs are configured/run from `/admin/cron-jobs`; the real endpoints live
  under `/api/cron/*` (see [Deployment](./05-deployment.md)).
