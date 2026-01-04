# V2 Database Deployment Guide

## ⚠️ WARNING
This is a **breaking change**. The v2 schema uses different table names.
Deploy during maintenance window.

## Pre-Deployment Checklist

- [ ] Backup current database
- [ ] Notify users of maintenance
- [ ] Stop all cron jobs
- [ ] Prepare rollback plan

## Deployment Steps

### Option 1: Fresh Database (Recommended for new deployments)

```bash
# Connect to your Supabase project
cd daily-habit-os

# Run migrations in order
supabase db push --db-url "postgresql://..."

# Or run each file manually:
psql $DATABASE_URL -f supabase/migrations-v2/001_extensions.sql
psql $DATABASE_URL -f supabase/migrations-v2/002_identity.sql
psql $DATABASE_URL -f supabase/migrations-v2/003_rewards.sql
# ... continue through 016
```

### Option 2: Migration from V1 (Existing data)

**Step 1: Create v2 tables alongside v1**
```sql
-- Run all v2 migrations (they create new tables, don't modify v1)
```

**Step 2: Migrate data**
```sql
-- Users
INSERT INTO "user" (id, email, created_at)
SELECT id, email, created_at FROM profiles;

INSERT INTO user_profile (user_id, display_name, bio, avatar_url, timezone, is_public)
SELECT id, display_name, bio, avatar_url, timezone, is_public FROM profiles;

INSERT INTO user_setting (user_id, theme, notifications_enabled)
SELECT id, 
  COALESCE((settings->>'theme')::varchar, 'system'),
  COALESCE((settings->>'notifications_enabled')::boolean, true)
FROM profiles;

-- Rewards
INSERT INTO reward_balance (user_id, xp, total_xp, coins, gems, level)
SELECT user_id, xp, total_xp, coins, gems, level FROM user_rewards;

-- Habits
INSERT INTO habit (id, user_id, name, description, category, type, target_value, 
  target_unit, frequency, days_of_week, time_slot, xp_reward, requires_focus,
  min_focus_minutes, is_active, is_deleted, sort_order, created_at, updated_at)
SELECT id, user_id, name, description, category, type, target_value,
  target_unit, frequency, days_of_week, time_slot, xp_reward, requires_focus,
  min_focus_minutes, is_active, is_deleted, sort_order, created_at, updated_at
FROM habits;

-- Habit Completions
INSERT INTO habit_completion (id, user_id, habit_id, completion_date, value, notes,
  source, focus_session_id, xp_earned, coins_earned, streak_bonus, completed_at)
SELECT id, user_id, habit_id, date, value, notes,
  completion_source, focus_session_id, xp_earned, coins_earned, streak_bonus, completed_at
FROM habit_logs WHERE completed = true;

-- Focus Sessions
INSERT INTO focus_session (id, user_id, type, duration_minutes, started_at, ended_at, status)
SELECT id, user_id, type, duration_minutes, started_at, completed_at,
  CASE 
    WHEN abandoned = true THEN 'abandoned'
    WHEN completed_at IS NOT NULL THEN 'completed'
    ELSE 'active'
  END
FROM focus_sessions;

-- Continue for other tables...
```

**Step 3: Update application code**
- Update services to use new table names
- Deploy updated code

**Step 4: Verify and cleanup**
- Test all features
- Drop v1 tables after verification

## Table Name Mapping

| V1 Table | V2 Table |
|----------|----------|
| profiles | user + user_profile + user_setting |
| user_rewards | reward_balance |
| habits | habit |
| habit_logs | habit_completion |
| focus_sessions | focus_session |
| journal_entries | journal_entry |
| user_plans | user_subscription |
| orders | payment_order |
| notifications | notification |
| achievements | achievement_definition |
| user_achievements | user_achievement |
| shop_items | shop_item |
| friends | friendship |
| friend_requests | friendship (status='pending') |
| blocked_users | friendship (status='blocked') |
| user_settings | user_setting |
| user_badges | user_achievement |
| badges | achievement_definition |

## Service Layer Updates (Completed)

All services have been updated to use v2 table names:

| Service | V1 Tables | V2 Tables |
|---------|-----------|-----------|
| habit-service | habits, habit_logs | habit, habit_completion, habit_streak |
| focus-service | focus_sessions | focus_session |
| reward-service | user_rewards, badges, user_badges | reward_balance, achievement_definition, user_achievement |
| profile-service | profiles, user_rewards | user, user_profile, reward_balance, habit_streak |
| billing-service | user_plans, orders, transactions | user_subscription, payment_order, payment_transaction |
| notification-service | notifications, user_settings | notification, user_setting |
| journal-service | daily_journal | journal_entry |
| streak-service | user_rewards, streak_milestones | habit_streak, streak_freeze |
| social-service | friends, friend_requests, user_rewards, habit_logs | friendship, reward_balance, habit_completion |
| settings-service | user_settings, profiles, user_rewards | user_setting, user, user_profile, reward_balance |
| plan-service | user_plans, habits, focus_sessions, friends | user_subscription, habit, focus_session, friendship |
| badge-service | badges, user_badges, user_rewards | achievement_definition, user_achievement, reward_balance |
| achievement-service | badges, user_badges, user_rewards | achievement_definition, user_achievement, habit_streak |

## API Routes Updated

| Route | Changes |
|-------|---------|
| /api/profile | Uses user + user_profile + user_subscription |
| /api/rewards | Returns v2 schema (no streak fields in reward_balance) |
| Other routes | Use updated services (no direct table access) |

## New Tables in V2

- reward_transaction (immutable ledger)
- habit_streak (cached streaks)
- streak_freeze
- subscription_history
- payment_transaction
- challenge, user_challenge
- audit_log, analytics_event, rate_limit_bucket
- admin_role, user_admin_role
- feature_flag, system_config
- friendship, leaderboard_snapshot

## Rollback Plan

If issues occur:
1. Revert application code to v1
2. Data remains in v1 tables (unchanged)
3. Drop v2 tables if needed

## Post-Deployment

- [ ] Verify all features working
- [ ] Check error logs
- [ ] Monitor performance
- [ ] Re-enable cron jobs
- [ ] Notify users maintenance complete

---

## January 2026 Update

### New Migration: 041_security_performance_fixes.sql

After deploying the base schema (001-036), run this additional migration:

```bash
psql $DATABASE_URL -f supabase/migrations-v2/041_security_performance_fixes.sql
```

**This migration adds:**

1. **Rate Limit RLS Fix** - Allows distributed rate limiting without service role key
2. **Performance Indexes** - Indexes for all frequently queried tables
3. **Featured Badges** - `is_featured` and `display_order` columns on `user_achievement`
4. **Updated Functions** - `get_user_badges()` and `set_featured_badges()` RPC functions
5. **Security Audit Log** - New `security_audit_log` table for tracking security events

### File Cleanup

- V1 migrations archived to `migrations-v1-archive/`
- Test SQL files removed from project root
- Consolidated security fixes into single migration (041)
