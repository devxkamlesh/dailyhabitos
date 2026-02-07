# Database Migrations V3

Consolidated, production-ready database schema for Daily Habit OS.

## Overview

V3 is a clean, domain-organized migration set for fresh deployments. It consolidates all V2 migrations into logical domain files.

**Version:** 3.0.0  
**Last Updated:** January 10, 2026  
**Database:** PostgreSQL 15+ (Supabase)

## Migration Order

Run migrations in numerical order:

| # | File | Domain | Tables |
|---|------|--------|--------|
| 001 | extensions.sql | Core | PostgreSQL extensions, utility functions |
| 002 | identity.sql | Identity | user, user_profile, user_setting |
| 003 | rewards.sql | Rewards | reward_balance, reward_transaction, achievement_definition, user_achievement |
| 004 | habits.sql | Habits | habit, habit_completion, habit_streak |
| 005 | focus.sql | Focus | focus_session |
| 006 | journal.sql | Journal | journal_entry |
| 007 | shop.sql | Shop | shop_item, user_inventory, shop_transaction |
| 008 | social.sql | Social | friendship, leaderboard_snapshot |
| 009 | billing.sql | Billing | subscription_plan, user_subscription, subscription_history, payment_order, payment_transaction |
| 010 | notifications.sql | Notifications | notification, push_subscription, notification_template, notification_queue, notification_log, user_notification_setting, email_template |
| 011 | admin.sql | Admin | admin_role, user_admin_role, feature_flag, system_config, system_setting, custom_tag, user_custom_tag, admin_saved_segment |
| 012 | audit.sql | Audit | audit_log, deletion_request, api_logs, security_audit_log, rate_limit_bucket |
| 013 | marketing.sql | Marketing | announcement, announcement_dismissal, coupon, coupon_usage, campaign, newsletter_subscriber, newsletter_campaign, newsletter_send_log, tracking_code |
| 014 | support.sql | Support | feature_request, feature_vote, contact_submission, cron_job, cron_job_log, status_service, status_check, status_incident, status_incident_update, status_incident_service, status_maintenance |
| 015 | api_keys.sql | API | api_key, api_key_usage_log |
| 016 | functions.sql | Functions | Core database functions and triggers |
| 017 | seed_data.sql | Seed | Initial data (plans, achievements, templates, etc.) |

## Table Count: 50+

### By Domain

| Domain | Tables | Count |
|--------|--------|-------|
| Identity | user, user_profile, user_setting | 3 |
| Rewards | reward_balance, reward_transaction, achievement_definition, user_achievement | 4 |
| Habits | habit, habit_completion, habit_streak | 3 |
| Focus | focus_session | 1 |
| Journal | journal_entry | 1 |
| Shop | shop_item, user_inventory, shop_transaction | 3 |
| Social | friendship, leaderboard_snapshot | 2 |
| Billing | subscription_plan, user_subscription, subscription_history, payment_order, payment_transaction | 5 |
| Notifications | notification, push_subscription, notification_template, notification_queue, notification_log, user_notification_setting, email_template | 7 |
| Admin | admin_role, user_admin_role, feature_flag, system_config, system_setting, custom_tag, user_custom_tag, admin_saved_segment | 8 |
| Audit | audit_log, deletion_request, api_logs, security_audit_log, rate_limit_bucket | 5 |
| Marketing | announcement, announcement_dismissal, coupon, coupon_usage, campaign, newsletter_subscriber, newsletter_campaign, newsletter_send_log, tracking_code | 9 |
| Support | feature_request, feature_vote, contact_submission, cron_job, cron_job_log, status_service, status_check, status_incident, status_incident_update, status_incident_service, status_maintenance | 11 |
| API | api_key, api_key_usage_log | 2 |

## Key Features

### Security
- Row Level Security (RLS) on all tables
- Service role isolation for admin operations
- Immutable ledger tables (no UPDATE/DELETE policies)
- Rate limiting with distributed storage

### Performance
- Strategic indexing on all frequently queried columns
- Partial indexes for conditional queries
- GIN indexes for array/JSONB columns
- Denormalized stats for fast reads

### Auditability
- `created_at`, `updated_at` on all tables
- Immutable transaction logs
- Security audit log
- API request logging

## Running Migrations

```bash
# Using Supabase CLI
cd dailyhabitos
supabase db push --db-url postgresql://...

# Or manually in order
psql $DATABASE_URL -f migrations-v3/001_extensions.sql
psql $DATABASE_URL -f migrations-v3/002_identity.sql
# ... continue in order through 017_seed_data.sql

# Verify
psql $DATABASE_URL -c "\dt"
```

## Seed Data Included

- 3 subscription plans (Free, Pro, Premium)
- 27 achievements (streak, level, habits, perfect, focus badges)
- 4 admin roles
- 4 feature flags
- 4 system configs
- 9 system settings
- 8 custom tags
- 10 notification templates
- 7 email templates
- 8 status services
- 8 cron jobs
- 15 feature requests (roadmap)
- 1 tracking code (Google AdSense)

## Database Functions

| Function | Purpose |
|----------|---------|
| `add_reward` | Add reward transaction and update balance atomically |
| `update_habit_streak` | Calculate and update streak on completion |
| `complete_habit` | Complete habit with rewards and streak update |
| `award_achievement` | Award achievement with rewards |
| `is_admin` | Check if user has admin role |
| `get_user_plan` | Get user's active subscription plan |
| `calculate_level` | Calculate level from total XP |
| `handle_new_user` | Auto-create user records on signup |
| `get_user_badges` | Get all badges with progress |
| `set_featured_badges` | Set featured badges atomically |
| `check_rate_limit` | Atomic rate limit check |
| `cleanup_rate_limits` | Clean expired rate limit entries |
| `cleanup_old_api_logs` | Clean old API logs |
| `get_all_tables` | Admin helper - list tables |
| `get_table_stats` | Admin helper - table statistics |

## Triggers

| Trigger | Table | Purpose |
|---------|-------|---------|
| `on_auth_user_created` | auth.users | Create user, profile, settings, balance |
| `on_reward_balance_update` | reward_balance | Update level when XP changes |
| `trigger_update_habit_stats` | habit_completion | Update habit stats on completion |
| `enforce_featured_badge_limit` | user_achievement | Max 3 featured badges |
| `trigger_increment_feature_votes` | feature_vote | Increment vote count |
| `trigger_update_api_key_last_used` | api_key_usage_log | Update last_used_at |
| Various `*_updated_at` | All tables | Auto-update updated_at |

## Environment Variables

```env
# Required
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Optional (for cron jobs)
CRON_SECRET=your_secure_secret

# Optional (for notifications)
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
RESEND_API_KEY=re_...
```

## V2 to V3 Migration

If migrating from V2:
1. V3 is for **fresh deployments only**
2. V2 databases should continue using V2 migrations
3. V3 consolidates all V2 functionality into cleaner domain files
4. No schema changes between V2 and V3 - just reorganization

## Support

- **Documentation**: `/docs/database/`
- **Schema Reference**: `DATABASE_SCHEMA_V3.md`
- **Website**: https://dailyhabitos.online
