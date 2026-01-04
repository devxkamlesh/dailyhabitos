# Database Migrations v2

Production-ready database schema for Habitos.

## Migration Order

Run migrations in numerical order:

| # | File | Domain | Tables |
|---|------|--------|--------|
| 001 | extensions.sql | Core | PostgreSQL extensions |
| 002 | identity.sql | Identity | user, user_profile, user_setting |
| 003 | rewards.sql | Rewards | reward_balance, reward_transaction, achievement_definition, user_achievement |
| 004 | habits.sql | Habits | habit_template, habit, habit_completion, habit_streak, streak_freeze |
| 005 | focus.sql | Focus | focus_session |
| 006 | journal.sql | Journal | journal_entry |
| 007 | shop.sql | Shop | shop_item, user_inventory, shop_transaction |
| 008 | social.sql | Social | friendship, leaderboard_snapshot |
| 009 | billing.sql | Billing | subscription_plan, user_subscription, subscription_history, payment_order, payment_transaction |
| 010 | ads.sql | Ads | ad_placement, ad_impression |
| 011 | notifications.sql | Notifications | notification |
| 012 | challenges.sql | Challenges | challenge, user_challenge |
| 013 | admin.sql | Admin | admin_role, user_admin_role, feature_flag, system_config |
| 014 | audit.sql | Audit | audit_log, deletion_request, analytics_event, rate_limit_bucket |
| 015 | functions.sql | Functions | Database functions and triggers |
| 016 | seed_data.sql | Seed | Initial data (plans, achievements, templates) |

## Table Count: 32

### By Domain

| Domain | Tables | Count |
|--------|--------|-------|
| Identity | user, user_profile, user_setting | 3 |
| Rewards | reward_balance, reward_transaction, achievement_definition, user_achievement | 4 |
| Habits | habit_template, habit, habit_completion, habit_streak, streak_freeze | 5 |
| Focus | focus_session | 1 |
| Journal | journal_entry | 1 |
| Shop | shop_item, user_inventory, shop_transaction | 3 |
| Social | friendship, leaderboard_snapshot | 2 |
| Billing | subscription_plan, user_subscription, subscription_history, payment_order, payment_transaction | 5 |
| Ads | ad_placement, ad_impression | 2 |
| Notifications | notification | 1 |
| Challenges | challenge, user_challenge | 2 |
| Admin | admin_role, user_admin_role, feature_flag, system_config | 4 |
| Audit | audit_log, deletion_request, analytics_event, rate_limit_bucket | 4 |

## Table Ownership

### User-Owned (RLS enforced)
- user, user_profile, user_setting
- habit, habit_completion, habit_streak, streak_freeze
- focus_session
- journal_entry
- user_inventory
- friendship
- user_subscription
- notification
- user_challenge
- deletion_request

### System-Controlled (Service role only)
- reward_balance, reward_transaction
- user_achievement
- shop_transaction
- payment_order, payment_transaction
- subscription_history
- leaderboard_snapshot
- ad_impression
- audit_log, analytics_event
- rate_limit_bucket

### Admin-Controlled
- achievement_definition
- shop_item
- subscription_plan
- ad_placement
- challenge
- habit_template
- admin_role, user_admin_role
- feature_flag, system_config

## Key Constraints

### Uniqueness (Partial Indexes)
- One active focus session per user
- One active subscription per user
- One pending deletion request per user
- One habit completion per habit per day
- One achievement per user per key
- Unique habit name per user (non-deleted)
- Unique focus session per completion

### Immutable Tables
- reward_transaction
- payment_transaction
- shop_transaction
- audit_log
- habit_completion
- user_achievement
- ad_impression
- analytics_event

## Database Functions

| Function | Purpose |
|----------|---------|
| add_reward | Add reward transaction and update balance atomically |
| update_habit_streak | Calculate and update streak on completion |
| complete_habit | Complete habit with rewards and streak update |
| award_achievement | Award achievement with rewards |
| is_admin | Check if user has admin role |
| get_user_plan | Get user's active subscription plan |
| calculate_level | Calculate level from total XP |
| handle_new_user | Auto-create user records on signup |

## Triggers

| Trigger | Table | Purpose |
|---------|-------|---------|
| on_auth_user_created | auth.users | Create user, profile, settings, balance |
| on_reward_balance_update | reward_balance | Update level when XP changes |

## Running Migrations

```bash
# Using Supabase CLI
cd daily-habit-os
supabase db push --db-url postgresql://...

# Or manually in order
psql -f migrations-v2/001_extensions.sql
psql -f migrations-v2/002_identity.sql
# ... continue in order
```

## Seed Data Included

- 3 subscription plans (free, pro, premium)
- 18 achievements
- 11 habit templates
- 4 admin roles
- 4 feature flags
- 4 system configs

## Version

- Schema Version: 2.1.0
- Last Updated: January 4, 2026
- Status: Ready for deployment

## Recent Updates (January 2026)

### Migration 041: Security & Performance Fixes
Run this migration after the base schema (001-036):

```bash
psql -f migrations-v2/041_security_performance_fixes.sql
```

**Includes:**
- Rate limit RLS fix (public access for distributed rate limiting)
- Performance indexes for all frequently queried tables
- Featured badges support (`is_featured`, `display_order` columns on `user_achievement`)
- Updated `get_user_badges` function with featured badge support
- `set_featured_badges` RPC function for atomic updates
- Security audit log table for tracking security events

### Archived Files
- V1 migrations moved to `migrations-v1-archive/` (superseded by V2)
- Test/utility SQL files removed from root
