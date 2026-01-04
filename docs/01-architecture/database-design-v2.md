# Database Design v2

**Status:** Implemented (Schema + Services)  
**Rating:** 8.5/10 → 9.2/10 (with improvements)  
**Last Updated:** December 25, 2025

## Implementation Status

### Database Schema
- ✅ 16 migration files in `supabase/migrations-v2/`
- ✅ All tables, indexes, RLS policies defined
- ✅ Seed data for plans and achievements

### Service Layer (Updated)
- ✅ habit-service.ts
- ✅ focus-service.ts
- ✅ reward-service.ts
- ✅ profile-service.ts
- ✅ billing-service.ts
- ✅ notification-service.ts
- ✅ journal-service.ts
- ✅ streak-service.ts
- ✅ social-service.ts
- ✅ settings-service.ts
- ✅ plan-service.ts
- ✅ badge-service.ts
- ✅ achievement-service.ts

### API Routes (Updated)
- ✅ /api/profile - Uses v2 tables
- ✅ /api/rewards - Returns v2 schema
- ✅ Other routes use updated services

### Types (Updated)
- ✅ types/database.ts - Added v2 types

## Folder Structure

```
supabase/migrations-v2/
├── 001_extensions.sql      # PostgreSQL extensions
├── 002_identity.sql        # user, user_profile, user_setting
├── 003_rewards.sql         # reward_balance, reward_transaction, achievements
├── 004_habits.sql          # habit, habit_completion, habit_streak, streak_freeze
├── 005_focus.sql           # focus_session
├── 006_journal.sql         # journal_entry
├── 007_shop.sql            # shop_item, user_inventory, shop_transaction
├── 008_social.sql          # friendship, leaderboard_snapshot
├── 009_billing.sql         # subscription_plan, user_subscription, payments
├── 010_ads.sql             # ad_placement, ad_impression
├── 011_notifications.sql   # notification
├── 012_challenges.sql      # challenge, user_challenge
├── 013_admin.sql           # admin_role, feature_flag, system_config
├── 014_audit.sql           # audit_log, deletion_request, analytics_event
├── 015_functions.sql       # Database functions and triggers
├── 016_seed_data.sql       # Initial data (plans, achievements, items)
└── README.md               # Migration documentation
```

## Overview

Clean, production-ready database design with clear domain separation, immutable audit trails, and abuse-resistant reward systems.

## Design Rating

### Score: 8.5/10 (Original) → 9.2/10 (With Improvements)

### Strengths
- Clear domain separation (11 domains)
- Immutable transaction ledgers for full auditability
- Abuse-resistant reward system (server-controlled only)
- Proper soft delete vs hard delete strategy
- Scalable patterns for high-volume tables
- Single responsibility per table

### Areas Improved
- Added notification system
- Added streak freeze support
- Added analytics events
- Added subscription history
- Added habit templates
- Added challenges/goals system
- Added rate limiting persistence

## Domain Model

### 1. Identity Domain

| Table | Purpose | Ownership |
|-------|---------|-----------|
| user | Primary identity | System |
| user_profile | Display info (name, avatar, bio) | User |
| user_setting | Preferences (theme, timezone) | User |

### 2. Habits Domain

| Table | Purpose | Ownership |
|-------|---------|-----------|
| habit | Trackable behavior definition | User |
| habit_completion | Single completion event (immutable) | User |
| habit_streak | Cached streak data (derived) | System |
| habit_template | System-suggested habits | Admin |
| streak_freeze | Paid streak protection | User |

### 3. Focus Domain

| Table | Purpose | Ownership |
|-------|---------|-----------|
| focus_session | Time-boxed work period | User |

**Constraints:**
- One active session per user (partial unique index)
- Status transitions: active → completed | abandoned

### 4. Journal Domain

| Table | Purpose | Ownership |
|-------|---------|-----------|
| journal_entry | Daily reflection | User |

**Constraints:**
- Unique: (user_id, entry_date)

### 5. Rewards Domain

| Table | Purpose | Ownership |
|-------|---------|-----------|
| reward_balance | Current XP, coins, level | System |
| reward_transaction | Immutable balance change ledger | System |
| achievement_definition | System achievements | Admin |
| user_achievement | Earned achievements (immutable) | System |

**Security:**
- All balance changes via reward_transaction only
- Never client-controlled
- Full audit trail

### 6. Shop Domain

| Table | Purpose | Ownership |
|-------|---------|-----------|
| shop_item | Purchasable items | Admin |
| user_inventory | Owned items | User |
| shop_transaction | Purchase records (immutable) | System |

### 7. Social Domain

| Table | Purpose | Ownership |
|-------|---------|-----------|
| friendship | Bidirectional relationships | User |
| leaderboard_snapshot | Periodic rankings (derived) | System |

**Constraints:**
- Friendship stored once: user_a_id < user_b_id

### 8. Billing Domain

| Table | Purpose | Ownership |
|-------|---------|-----------|
| subscription_plan | Plan definitions | Admin |
| user_subscription | Active subscription | System |
| subscription_history | Plan change audit | System |
| payment_order | Payment intent | System |
| payment_transaction | Completed payment (immutable) | System |

### 9. Ads Domain

| Table | Purpose | Ownership |
|-------|---------|-----------|
| ad_placement | Where ads appear | Admin |
| ad_impression | Logged views (append-only) | System |

### 10. Notifications Domain (NEW)

| Table | Purpose | Ownership |
|-------|---------|-----------|
| notification | User alerts and reminders | System |

**Types:**
- habit_reminder
- streak_warning
- friend_request
- achievement
- level_up
- plan_expiry
- system

### 11. Challenges Domain (NEW)

| Table | Purpose | Ownership |
|-------|---------|-----------|
| challenge | Time-bound goals | Admin |
| user_challenge | User participation | User |

### 12. Admin Domain

| Table | Purpose | Ownership |
|-------|---------|-----------|
| admin_role | Role definitions | System |
| user_admin_role | Role assignments | System |
| feature_flag | Feature toggles | Admin |
| system_config | Runtime configuration | Admin |

### 13. Audit Domain

| Table | Purpose | Ownership |
|-------|---------|-----------|
| audit_log | All sensitive operations (immutable) | System |
| deletion_request | GDPR deletion tracking | System |
| analytics_event | Behavioral tracking | System |
| rate_limit_bucket | Persistent rate limits | System |

## Data Integrity Rules

### Uniqueness Constraints

| Constraint | Tables |
|------------|--------|
| user.email | Globally unique |
| (user_id, habit.name) | Where not deleted |
| (habit_id, completion_date) | One per day |
| (user_id, achievement_key) | Earn once |
| (user_id, item_key) | Own once |
| (user_id) WHERE active | One focus session |
| (user_id) WHERE active | One subscription |

### Immutable Tables

- reward_transaction
- payment_transaction
- shop_transaction
- audit_log
- habit_completion
- user_achievement
- ad_impression
- analytics_event

### Derived/Cached Data

| Table | Source |
|-------|--------|
| habit_streak | habit_completion |
| reward_balance | reward_transaction |
| leaderboard_snapshot | Periodic aggregation |
| User level | Total XP calculation |

### Never Client-Controlled

- reward_balance amounts
- user_achievement awards
- payment_order status
- user_subscription status/expiry
- Any *_transaction record
- is_admin assignments

## Performance Considerations

### Write-Heavy Tables

| Table | Strategy |
|-------|----------|
| habit_completion | Partition by month |
| focus_session | Minimal indexes |
| ad_impression | Batch inserts, partition by date |
| audit_log | Append-only, partition by month |
| analytics_event | Batch inserts, TTL cleanup |

### Read-Heavy Tables

| Table | Strategy |
|-------|----------|
| user_profile | Cache aggressively |
| habit | Dashboard query optimization |
| reward_balance | Denormalized, cached |
| shop_item | CDN-cacheable |

### Critical Indexes

- habit_completion(habit_id, completion_date)
- focus_session(user_id) WHERE status = 'active'
- payment_order(provider_order_id)
- user(email)
- audit_log(actor_id, timestamp)
- notification(user_id, is_read)

### Concurrency Prevention

- Unique partial index for active focus sessions
- Atomic balance updates via transactions
- Optimistic locking on order status
- Idempotency keys on payments

## Security Model

### Ownership Enforcement

- Every user table has user_id
- Row-Level Security on all user tables
- Service role for system operations only

### Admin Separation

- Separate admin_role system
- Explicit role check required
- All admin actions logged
- No admin flags on user table

### Delete Strategy

| Strategy | Tables |
|----------|--------|
| Soft delete | habit, user_profile |
| Hard delete | ad_impression (after retention) |
| Never delete | *_transaction, audit_log, user_achievement |
| Anonymize | GDPR requests |

### Abuse Prevention

- XP/coins only via reward_transaction
- Achievement awards server-validated
- Focus completion requires elapsed time
- Habit completion rate-limited
- Payment requires signature verification

## Naming Conventions

### Tables
- Singular nouns: user, habit, payment_order
- Domain prefix: reward_balance, shop_item
- No abbreviations

### Columns
- snake_case always
- Boolean: is_, has_ prefix
- Timestamps: _at suffix
- Foreign keys: {table}_id
- Status: explicit enum

### Enums
- UPPERCASE with domain: HABIT_FREQUENCY, ORDER_STATUS
- Values lowercase: daily, weekly, paid

## Migration Path

### Phase 1: Core Tables
- user, user_profile, user_setting
- habit, habit_completion, habit_streak
- reward_balance, reward_transaction

### Phase 2: Features
- focus_session
- journal_entry
- notification
- achievement_definition, user_achievement

### Phase 3: Monetization
- subscription_plan, user_subscription
- payment_order, payment_transaction
- shop_item, user_inventory
- ad_placement, ad_impression

### Phase 4: Social & Advanced
- friendship, leaderboard_snapshot
- challenge, user_challenge
- habit_template, streak_freeze

### Phase 5: Admin & Audit
- admin_role, user_admin_role
- feature_flag, system_config
- audit_log, analytics_event

## Pre-Deployment Checklist

- [x] Database schema defined (16 migrations)
- [x] Service layer updated (13 services)
- [x] API routes updated
- [x] TypeScript types updated
- [ ] Retention policies defined
- [ ] Backup strategy configured
- [ ] RLS policies tested
- [ ] Index performance verified
- [ ] Partition strategy implemented
- [ ] Migration scripts tested
- [ ] Rollback plan documented
- [ ] Load testing completed

## Related Documentation

- [[01-architecture/system-boundaries]]
- [[01-architecture/data-ownership]]
- [[05-security/rls-policies]]
- [[02-infrastructure/oracle-cloud]]
