# 📊 Daily Habit OS - Database Schema V3

**Version:** 3.0.0  
**Last Updated:** January 10, 2026  
**Database:** PostgreSQL 15+ (Supabase)  
**Author:** Daily Habit OS Team

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Architecture Principles](#architecture-principles)
3. [Domain Model](#domain-model)
4. [Schema Reference](#schema-reference)
5. [Security & RLS Policies](#security--rls-policies)
6. [Indexing Strategy](#indexing-strategy)
7. [Best Practices](#best-practices)
8. [Migration Guide](#migration-guide)

---

## Overview

Daily Habit OS uses a domain-driven database design with **9 core domains** and **35 tables**. The schema is optimized for:

- **Performance**: Strategic indexing, denormalized stats, materialized views
- **Security**: Row Level Security (RLS) on all tables, service role isolation
- **Scalability**: Partitioning-ready design, efficient queries
- **Auditability**: Immutable ledgers, transaction logs, history tables

### Quick Stats

| Metric | Value |
|--------|-------|
| Total Tables | 35 |
| Core Domains | 9 |
| RLS Policies | 50+ |
| Indexes | 80+ |
| Functions | 15+ |
| Triggers | 10+ |

---

## Architecture Principles

### 1. Domain-Driven Design

Tables are organized into logical domains:

```
┌─────────────────────────────────────────────────────────────┐
│                     DAILY HABIT OS                          │
├─────────────┬─────────────┬─────────────┬─────────────────┤
│  IDENTITY   │   HABITS    │   REWARDS   │     SOCIAL      │
│  ─────────  │  ─────────  │  ─────────  │   ─────────     │
│  user       │  habit      │  reward_    │  friendship     │
│  user_      │  habit_     │  balance    │  leaderboard_   │
│  profile    │  completion │  reward_    │  snapshot       │
│  user_      │  habit_     │  transaction│                 │
│  setting    │  streak     │  achievement│                 │
│             │  streak_    │  _definition│                 │
│             │  freeze     │  user_      │                 │
│             │             │  achievement│                 │
├─────────────┼─────────────┼─────────────┼─────────────────┤
│   FOCUS     │   JOURNAL   │    SHOP     │    BILLING      │
│  ─────────  │  ─────────  │  ─────────  │   ─────────     │
│  focus_     │  journal_   │  shop_item  │  subscription_  │
│  session    │  entry      │  user_      │  plan           │
│             │             │  inventory  │  user_          │
│             │             │  shop_      │  subscription   │
│             │             │  transaction│  payment_order  │
│             │             │             │  payment_       │
│             │             │             │  transaction    │
├─────────────┴─────────────┴─────────────┴─────────────────┤
│                    NOTIFICATIONS                           │
│  ─────────────────────────────────────────────────────    │
│  notification  push_subscription  notification_queue       │
│  notification_log  notification_template  email_template   │
│  user_notification_setting                                 │
├───────────────────────────────────────────────────────────┤
│                       ADMIN                                │
│  ─────────────────────────────────────────────────────    │
│  admin_role  user_admin_role  feature_flag  system_config │
│  api_key  api_key_usage_log  newsletter_*                 │
└───────────────────────────────────────────────────────────┘
```

### 2. Data Integrity Rules

| Rule | Implementation |
|------|----------------|
| **Referential Integrity** | Foreign keys with `ON DELETE CASCADE` |
| **Immutable Records** | Transaction tables have no UPDATE policy |
| **Soft Deletes** | `is_deleted` + `deleted_at` columns |
| **Audit Trail** | `created_at`, `updated_at` on all tables |
| **Unique Constraints** | Partial indexes for conditional uniqueness |

### 3. Naming Conventions

```sql
-- Tables: snake_case, singular
user, habit, reward_balance

-- Columns: snake_case
user_id, created_at, is_active

-- Indexes: idx_{table}_{columns}
idx_habit_user_id, idx_habit_completion_user_date

-- Constraints: {table}_{type}_{description}
unique_habit_completion_per_day, valid_time_window

-- Foreign Keys: References use _id suffix
user_id, habit_id, plan_key
```

---

## Domain Model

### Domain 1: Identity (3 tables)

```sql
┌─────────────────────────────────────────────────────────┐
│                        user                              │
├─────────────────────────────────────────────────────────┤
│ id          UUID PK (refs auth.users)                   │
│ email       VARCHAR(255) UNIQUE NOT NULL                │
│ is_banned   BOOLEAN DEFAULT false                       │
│ created_at  TIMESTAMPTZ                                 │
│ updated_at  TIMESTAMPTZ                                 │
└─────────────────────────────────────────────────────────┘
         │
         │ 1:1
         ▼
┌─────────────────────────────────────────────────────────┐
│                    user_profile                          │
├─────────────────────────────────────────────────────────┤
│ id              UUID PK                                 │
│ user_id         UUID FK UNIQUE                          │
│ username        VARCHAR(50) UNIQUE                      │
│ display_name    VARCHAR(100) NOT NULL                   │
│ bio             TEXT                                    │
│ avatar_url      TEXT                                    │
│ avatar_config   JSONB                                   │
│ timezone        VARCHAR(50) DEFAULT 'UTC'               │
│ privacy_level   VARCHAR(20) CHECK (public/friends/private)│
│ show_on_leaderboard BOOLEAN DEFAULT true                │
└─────────────────────────────────────────────────────────┘
         │
         │ 1:1
         ▼
┌─────────────────────────────────────────────────────────┐
│                    user_setting                          │
├─────────────────────────────────────────────────────────┤
│ id                    UUID PK                           │
│ user_id               UUID FK UNIQUE                    │
│ theme                 VARCHAR(20) CHECK (light/dark/system)│
│ language              VARCHAR(10) DEFAULT 'en'          │
│ notifications_enabled BOOLEAN DEFAULT true              │
│ email_notifications   BOOLEAN DEFAULT true              │
│ sound_enabled         BOOLEAN DEFAULT true              │
│ focus_settings        JSONB                             │
└─────────────────────────────────────────────────────────┘
```

### Domain 2: Habits (5 tables)

```sql
┌─────────────────────────────────────────────────────────┐
│                        habit                             │
├─────────────────────────────────────────────────────────┤
│ id              UUID PK                                 │
│ user_id         UUID FK NOT NULL                        │
│ name            VARCHAR(100) NOT NULL                   │
│ description     TEXT                                    │
│ icon            VARCHAR(50)                             │
│ color           VARCHAR(20)                             │
│ category        VARCHAR(50) CHECK (morning/health/...)  │
│ tags            TEXT[]                                  │
│ type            VARCHAR(20) CHECK (boolean/numeric)     │
│ target_value    INTEGER                                 │
│ target_unit     VARCHAR(50)                             │
│ frequency       VARCHAR(20) CHECK (daily/weekdays/...)  │
│ days_of_week    INTEGER[]                               │
│ start_time      TIME                                    │
│ end_time        TIME                                    │
│ reminder_time   TIME                                    │
│ xp_reward       INTEGER DEFAULT 10 CHECK (5-100)        │
│ requires_focus  BOOLEAN DEFAULT false                   │
│ min_focus_minutes INTEGER DEFAULT 25                    │
│ total_completions INTEGER DEFAULT 0 (denormalized)      │
│ total_xp_earned INTEGER DEFAULT 0 (denormalized)        │
│ is_active       BOOLEAN DEFAULT true                    │
│ is_deleted      BOOLEAN DEFAULT false                   │
│ deleted_at      TIMESTAMPTZ                             │
│ sort_order      INTEGER DEFAULT 0                       │
└─────────────────────────────────────────────────────────┘
         │
         │ 1:N
         ▼
┌─────────────────────────────────────────────────────────┐
│                  habit_completion                        │
├─────────────────────────────────────────────────────────┤
│ id              UUID PK                                 │
│ user_id         UUID FK NOT NULL                        │
│ habit_id        UUID FK NOT NULL                        │
│ completion_date DATE NOT NULL                           │
│ value           INTEGER                                 │
│ notes           TEXT                                    │
│ source          VARCHAR(20) CHECK (manual/focus/api/auto)│
│ focus_session_id UUID                                   │
│ time_spent      INTEGER                                 │
│ xp_earned       INTEGER DEFAULT 0                       │
│ coins_earned    INTEGER DEFAULT 0                       │
│ streak_bonus    INTEGER DEFAULT 0                       │
│ completed_at    TIMESTAMPTZ                             │
├─────────────────────────────────────────────────────────┤
│ UNIQUE (user_id, habit_id, completion_date)             │
└─────────────────────────────────────────────────────────┘
         │
         │ 1:1
         ▼
┌─────────────────────────────────────────────────────────┐
│                    habit_streak                          │
├─────────────────────────────────────────────────────────┤
│ id                   UUID PK                            │
│ user_id              UUID FK NOT NULL                   │
│ habit_id             UUID FK UNIQUE                     │
│ current_streak       INTEGER DEFAULT 0                  │
│ longest_streak       INTEGER DEFAULT 0                  │
│ last_completion_date DATE                               │
│ streak_start_date    DATE                               │
│ updated_at           TIMESTAMPTZ                        │
└─────────────────────────────────────────────────────────┘
```

### Domain 3: Rewards (4 tables)

```sql
┌─────────────────────────────────────────────────────────┐
│                   reward_balance                         │
├─────────────────────────────────────────────────────────┤
│ id        UUID PK                                       │
│ user_id   UUID FK UNIQUE                                │
│ xp        INTEGER DEFAULT 0 CHECK (>= 0)                │
│ total_xp  INTEGER DEFAULT 0 CHECK (>= 0)                │
│ coins     INTEGER DEFAULT 0 CHECK (>= 0)                │
│ gems      INTEGER DEFAULT 0 CHECK (>= 0)                │
│ level     INTEGER DEFAULT 1 CHECK (>= 1)                │
└─────────────────────────────────────────────────────────┘
         │
         │ 1:N (immutable ledger)
         ▼
┌─────────────────────────────────────────────────────────┐
│                 reward_transaction                       │
├─────────────────────────────────────────────────────────┤
│ id            UUID PK                                   │
│ user_id       UUID FK NOT NULL                          │
│ currency      VARCHAR(20) CHECK (xp/coins/gems)         │
│ amount        INTEGER NOT NULL                          │
│ balance_after INTEGER NOT NULL                          │
│ source_type   VARCHAR(50) NOT NULL                      │
│ source_id     UUID                                      │
│ description   TEXT                                      │
│ created_at    TIMESTAMPTZ (immutable)                   │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│               achievement_definition                     │
├─────────────────────────────────────────────────────────┤
│ id          UUID PK                                     │
│ key         VARCHAR(100) UNIQUE NOT NULL                │
│ name        VARCHAR(200) NOT NULL                       │
│ description TEXT                                        │
│ icon        VARCHAR(50)                                 │
│ category    VARCHAR(50) NOT NULL                        │
│ criteria    JSONB NOT NULL                              │
│ xp_reward   INTEGER DEFAULT 0                           │
│ coin_reward INTEGER DEFAULT 0                           │
│ is_hidden   BOOLEAN DEFAULT false                       │
│ is_active   BOOLEAN DEFAULT true                        │
│ sort_order  INTEGER DEFAULT 0                           │
└─────────────────────────────────────────────────────────┘
         │
         │ M:N
         ▼
┌─────────────────────────────────────────────────────────┐
│                  user_achievement                        │
├─────────────────────────────────────────────────────────┤
│ id              UUID PK                                 │
│ user_id         UUID FK NOT NULL                        │
│ achievement_key VARCHAR(100) FK NOT NULL                │
│ earned_at       TIMESTAMPTZ (immutable)                 │
├─────────────────────────────────────────────────────────┤
│ UNIQUE (user_id, achievement_key)                       │
└─────────────────────────────────────────────────────────┘
```

### Domain 4: Billing (5 tables)

```sql
┌─────────────────────────────────────────────────────────┐
│                  subscription_plan                       │
├─────────────────────────────────────────────────────────┤
│ id             UUID PK                                  │
│ key            VARCHAR(50) UNIQUE NOT NULL              │
│ name           VARCHAR(100) NOT NULL                    │
│ description    TEXT                                     │
│ price_monthly  INTEGER NOT NULL                         │
│ price_yearly   INTEGER NOT NULL                         │
│ currency       VARCHAR(3) DEFAULT 'INR'                 │
│ features       JSONB NOT NULL                           │
│ limits         JSONB NOT NULL                           │
│ is_active      BOOLEAN DEFAULT true                     │
│ is_featured    BOOLEAN DEFAULT false                    │
│ sort_order     INTEGER DEFAULT 0                        │
└─────────────────────────────────────────────────────────┘
         │
         │ 1:N
         ▼
┌─────────────────────────────────────────────────────────┐
│                  user_subscription                       │
├─────────────────────────────────────────────────────────┤
│ id                      UUID PK                         │
│ user_id                 UUID FK NOT NULL                │
│ plan_key                VARCHAR(50) FK NOT NULL         │
│ status                  VARCHAR(20) CHECK (active/...)  │
│ scheduled_plan_key      VARCHAR(50) FK                  │
│ billing_cycle           VARCHAR(20) CHECK (monthly/yearly)│
│ price_paid              INTEGER NOT NULL                │
│ started_at              TIMESTAMPTZ NOT NULL            │
│ expires_at              TIMESTAMPTZ NOT NULL            │
│ cancelled_at            TIMESTAMPTZ                     │
│ payment_provider        VARCHAR(50) DEFAULT 'razorpay'  │
│ provider_subscription_id VARCHAR(255)                   │
│ auto_renew              BOOLEAN DEFAULT true            │
├─────────────────────────────────────────────────────────┤
│ UNIQUE INDEX (user_id) WHERE status = 'active'          │
└─────────────────────────────────────────────────────────┘
```

---

## Security & RLS Policies

### Policy Categories

| Category | Description | Example |
|----------|-------------|---------|
| **Own Data** | User can only access their own data | `user_id = auth.uid()` |
| **Public Read** | Anyone can read | `FOR SELECT USING (true)` |
| **Conditional Read** | Read based on conditions | `is_public = true OR user_id = auth.uid()` |
| **Service Only** | Only service role can access | `USING (false)` |
| **Leaderboard** | Public read for opted-in users | `show_on_leaderboard = true` |

### RLS Policy Matrix

| Table | SELECT | INSERT | UPDATE | DELETE |
|-------|--------|--------|--------|--------|
| `user` | Own | - | Own | - |
| `user_profile` | Public/Own | Own | Own | Own |
| `user_setting` | Own | Own | Own | Own |
| `habit` | Own | Own | Own | Own |
| `habit_completion` | Own | Own | Own | Own |
| `reward_balance` | Own + Leaderboard | - | - | - |
| `reward_transaction` | Own | - | - | - |
| `achievement_definition` | Active | - | - | - |
| `user_achievement` | Own | - | - | - |
| `shop_item` | Active | - | - | - |
| `user_inventory` | Own | Own | Own | Own |
| `subscription_plan` | Active | - | - | - |
| `user_subscription` | Own | - | - | - |
| `notification` | Own | Own | Own | Own |
| `admin_*` | Service Only | Service Only | Service Only | Service Only |
| `api_key` | Own | Own | Own | Own |

### Security Best Practices

```sql
-- 1. Always enable RLS
ALTER TABLE my_table ENABLE ROW LEVEL SECURITY;

-- 2. Default deny (no policies = no access)
-- Don't create permissive policies unless needed

-- 3. Use auth.uid() for user identification
CREATE POLICY "own_data" ON my_table
  FOR ALL USING (user_id = auth.uid());

-- 4. Service role bypass for admin operations
-- Service role automatically bypasses RLS

-- 5. Immutable tables (no UPDATE/DELETE)
CREATE POLICY "insert_only" ON transaction_log
  FOR INSERT WITH CHECK (user_id = auth.uid());
-- No UPDATE or DELETE policies = immutable
```

---

## Indexing Strategy

### Index Types Used

| Type | Use Case | Example |
|------|----------|---------|
| **B-tree** | Equality, range queries | `idx_habit_user_id` |
| **GIN** | Array, JSONB columns | `idx_habit_tags` |
| **Partial** | Conditional queries | `WHERE is_active = true` |
| **Unique** | Constraint enforcement | `UNIQUE (user_id, habit_id, date)` |
| **Composite** | Multi-column queries | `(user_id, completion_date DESC)` |

### Critical Indexes

```sql
-- High-frequency queries
CREATE INDEX idx_habit_user_active ON habit(user_id) 
  WHERE is_active = true AND is_deleted = false;

CREATE INDEX idx_habit_completion_user_date 
  ON habit_completion(user_id, completion_date DESC);

CREATE INDEX idx_reward_balance_total_xp 
  ON reward_balance(total_xp DESC);

-- Leaderboard performance
CREATE INDEX idx_habit_streak_current 
  ON habit_streak(current_streak DESC);

-- Notification processing
CREATE INDEX idx_notif_queue_pending 
  ON notification_queue(scheduled_at) 
  WHERE status = 'pending';

-- API key validation
CREATE INDEX idx_api_key_hash ON api_key(key_hash);
```

### Index Maintenance

```sql
-- Check index usage
SELECT 
  schemaname, tablename, indexname,
  idx_scan, idx_tup_read, idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- Find unused indexes
SELECT indexname FROM pg_stat_user_indexes
WHERE idx_scan = 0 AND indexname NOT LIKE 'pg_%';

-- Rebuild bloated indexes
REINDEX INDEX CONCURRENTLY idx_name;
```

---

## Best Practices

### 1. Query Optimization

```sql
-- ✅ Good: Use indexed columns in WHERE
SELECT * FROM habit 
WHERE user_id = $1 AND is_active = true;

-- ❌ Bad: Function on indexed column
SELECT * FROM habit 
WHERE LOWER(name) = 'meditation';

-- ✅ Good: Limit results
SELECT * FROM habit_completion 
WHERE user_id = $1 
ORDER BY completion_date DESC 
LIMIT 30;

-- ❌ Bad: SELECT * without limit
SELECT * FROM habit_completion WHERE user_id = $1;
```

### 2. Transaction Patterns

```sql
-- ✅ Good: Atomic operations
BEGIN;
  INSERT INTO habit_completion (...) VALUES (...);
  UPDATE habit_streak SET current_streak = current_streak + 1 WHERE habit_id = $1;
  INSERT INTO reward_transaction (...) VALUES (...);
  UPDATE reward_balance SET xp = xp + $2 WHERE user_id = $3;
COMMIT;

-- ✅ Good: Use UPSERT for idempotency
INSERT INTO habit_completion (user_id, habit_id, completion_date, ...)
VALUES ($1, $2, $3, ...)
ON CONFLICT (user_id, habit_id, completion_date) 
DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();
```

### 3. JSONB Best Practices

```sql
-- ✅ Good: Index specific JSONB paths
CREATE INDEX idx_features_ads ON subscription_plan((features->>'ads'));

-- ✅ Good: Use containment for queries
SELECT * FROM subscription_plan 
WHERE features @> '{"ads": false}';

-- ❌ Bad: Full JSONB comparison
SELECT * FROM subscription_plan 
WHERE features = '{"ads": false, ...}';
```

### 4. Soft Delete Pattern

```sql
-- Table design
ALTER TABLE habit ADD COLUMN is_deleted BOOLEAN DEFAULT false;
ALTER TABLE habit ADD COLUMN deleted_at TIMESTAMPTZ;

-- Soft delete
UPDATE habit SET is_deleted = true, deleted_at = NOW() WHERE id = $1;

-- Query active records
SELECT * FROM habit WHERE user_id = $1 AND is_deleted = false;

-- Partial index for performance
CREATE INDEX idx_habit_active ON habit(user_id) 
  WHERE is_deleted = false;
```

### 5. Audit Trail Pattern

```sql
-- All tables should have
created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL

-- Auto-update trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_updated_at
  BEFORE UPDATE ON my_table
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

---

## Migration Guide

### Running Migrations

```bash
# 1. Connect to Supabase
supabase db remote commit

# 2. Run migrations in order
psql $DATABASE_URL -f migrations-v3/001_extensions.sql
psql $DATABASE_URL -f migrations-v3/002_identity.sql
# ... continue in order through 017_seed_data.sql

# 3. Verify
psql $DATABASE_URL -c "\dt"
```

### Migration Order (V3 Consolidated)

```
001_extensions.sql      # Required extensions + utility functions
002_identity.sql        # User tables (user, user_profile, user_setting)
003_rewards.sql         # Reward system (balance, transactions, achievements)
004_habits.sql          # Habit tracking (habit, completion, streak)
005_focus.sql           # Focus sessions
006_journal.sql         # Journal entries
007_shop.sql            # Virtual shop (items, inventory, transactions)
008_social.sql          # Social features (friendship, leaderboard)
009_billing.sql         # Subscriptions & payments
010_notifications.sql   # All notification tables
011_admin.sql           # Admin system (roles, flags, config, tags)
012_audit.sql           # Audit & logging (audit_log, api_logs, rate_limit)
013_marketing.sql       # Marketing (announcements, coupons, campaigns, newsletter)
014_support.sql         # Support (feature requests, contact, cron, status)
015_api_keys.sql        # External API keys
016_functions.sql       # Core database functions
017_seed_data.sql       # Initial seed data
```

### Rollback Strategy

```sql
-- Always create rollback scripts
-- Example: 044_habit_completion_unique_rollback.sql
ALTER TABLE habit_completion 
  DROP CONSTRAINT IF EXISTS unique_habit_completion_per_day;
```

---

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

---

## Monitoring Queries

```sql
-- Table sizes
SELECT 
  tablename,
  pg_size_pretty(pg_total_relation_size(tablename::regclass)) as size
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(tablename::regclass) DESC;

-- Active connections
SELECT count(*) FROM pg_stat_activity WHERE state = 'active';

-- Slow queries
SELECT query, calls, mean_time, total_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;

-- Cache hit ratio (should be > 99%)
SELECT 
  sum(heap_blks_hit) / (sum(heap_blks_hit) + sum(heap_blks_read)) as ratio
FROM pg_statio_user_tables;
```

---

## Support

- **Documentation**: `/docs/database/`
- **Issues**: GitHub Issues
- **Email**: support@dailyhabitos.online

---

*This document is auto-generated and should be updated when schema changes occur.*
