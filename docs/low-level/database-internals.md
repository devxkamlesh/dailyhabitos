# Database Internals

**Author:** Kiro (automated)  
**Date:** 2026-01-19  
**Purpose:** Low-level documentation of database schema, tables, triggers, stored functions, RLS policies, and transaction flows

---

## Critical Tables

### user (Identity)
```sql
CREATE TABLE "user" (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL UNIQUE,
  is_banned BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```
**Purpose:** Links to Supabase Auth, tracks ban status  
**RLS:** Users can read/update own record

### habit (Habits)
```sql
CREATE TABLE habit (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES "user"(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50) CHECK (category IN ('morning', 'health', ...)),
  type VARCHAR(20) CHECK (type IN ('boolean', 'numeric')),
  xp_reward INTEGER DEFAULT 10 CHECK (xp_reward BETWEEN 5 AND 100),
  requires_focus BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  is_deleted BOOLEAN DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  ...
);
```
**Purpose:** User-defined habits with scheduling and rewards  
**Constraints:** Unique name per user (non-deleted), numeric habits require target_value  
**RLS:** Users can only access own habits

### habit_completion (Habits)
```sql
CREATE TABLE habit_completion (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES "user"(id),
  habit_id UUID REFERENCES habit(id),
  completion_date DATE NOT NULL,
  xp_earned INTEGER DEFAULT 0,
  coins_earned INTEGER DEFAULT 0,
  streak_bonus INTEGER DEFAULT 0,
  source VARCHAR(20) CHECK (source IN ('manual', 'focus', 'api', 'auto')),
  CONSTRAINT unique_habit_completion_per_day UNIQUE (user_id, habit_id, completion_date)
);
```
**Purpose:** Immutable completion records  
**Constraints:** One completion per habit per day (prevents race conditions)  
**RLS:** Users can only access own completions

### reward_balance (Rewards)
```sql
CREATE TABLE reward_balance (
  user_id UUID PRIMARY KEY REFERENCES "user"(id),
  xp INTEGER DEFAULT 0,
  total_xp INTEGER DEFAULT 0,
  coins INTEGER DEFAULT 0,
  gems INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  version INTEGER DEFAULT 0  -- Optimistic locking
);
```
**Purpose:** User currency balances with optimistic locking  
**Trigger:** `update_user_level()` auto-calculates level from total_xp

### user_subscription (Billing)
```sql
CREATE TABLE user_subscription (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES "user"(id),
  plan_key VARCHAR(50) REFERENCES subscription_plan(key),
  status VARCHAR(20) CHECK (status IN ('active', 'cancelled', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL,
  UNIQUE INDEX (user_id) WHERE status = 'active'
);
```
**Purpose:** Active subscriptions (one per user)  
**Constraint:** Partial unique index ensures only one active subscription

### payment_order (Billing)
```sql
CREATE TABLE payment_order (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES "user"(id),
  provider_order_id VARCHAR(255) UNIQUE,
  amount INTEGER NOT NULL,
  status VARCHAR(20) CHECK (status IN ('created', 'paid', 'failed')),
  plan_key VARCHAR(50),
  billing_cycle VARCHAR(20)
);
```
**Purpose:** Razorpay order tracking  
**Idempotency:** provider_order_id is unique

### payment_transaction (Billing)
```sql
CREATE TABLE payment_transaction (
  id UUID PRIMARY KEY,
  order_id UUID REFERENCES payment_order(id),
  provider_payment_id VARCHAR(255) NOT NULL,
  provider_signature VARCHAR(255),
  status VARCHAR(20) CHECK (status IN ('captured', 'failed', 'refunded'))
);
```
**Purpose:** Immutable payment records  
**Idempotency:** Check provider_payment_id before inserting

---

## Triggers

### update_updated_at_column()
**Applied to:** user, user_profile, habit, user_subscription, etc.  
**Logic:** Sets updated_at = NOW() before UPDATE

### update_user_level()
**Applied to:** reward_balance (BEFORE UPDATE OF total_xp)  
**Logic:** Calculates level using `calculate_level(total_xp)` function

### update_habit_stats()
**Applied to:** habit_completion (AFTER INSERT OR UPDATE)  
**Logic:** Updates habit.total_completions and habit.total_xp_earned

### handle_new_user()
**Applied to:** auth.users (AFTER INSERT)  
**Logic:** Auto-creates user, user_profile, user_setting, reward_balance records

---

## Stored Functions

### add_reward(user_id, currency, amount, source_type, source_id, description)
**Returns:** (new_balance, transaction_id)  
**Logic:**
1. SELECT balance FOR UPDATE (row lock)
2. Calculate new_balance = current + amount
3. UPDATE reward_balance
4. INSERT reward_transaction
5. RETURN new_balance, transaction_id

**Atomicity:** Uses FOR UPDATE lock to prevent race conditions

### complete_habit(user_id, habit_id, completion_date, value, notes, source, focus_session_id)
**Returns:** (completion_id, xp_earned, coins_earned, streak_bonus, current_streak, longest_streak)  
**Logic:**
1. SELECT habit xp_reward
2. CALL update_habit_streak() → returns streak info
3. Calculate xp = xp_reward + streak_bonus
4. Calculate coins (1 coin per 7-day streak)
5. INSERT habit_completion
6. CALL add_reward() for xp
7. CALL add_reward() for coins
8. RETURN completion data

**Transaction:** All steps are atomic

### update_habit_streak(habit_id, completion_date)
**Returns:** (current_streak, longest_streak, streak_bonus)  
**Logic:**
1. SELECT last_completion_date, current_streak, longest_streak
2. IF completion_date - last_date > 1 THEN current_streak = 1 (broken)
3. ELSIF completion_date - last_date = 1 THEN current_streak += 1 (continued)
4. ELSE current_streak unchanged (same day)
5. longest_streak = MAX(longest_streak, current_streak)
6. streak_bonus = (current_streak / 7) * 5 (every 7 days)
7. UPSERT habit_streak
8. RETURN streak data

### calculate_level(total_xp)
**Returns:** INTEGER (level)  
**Formula:** XP_BASE=500, XP_MULTIPLIER=0.1  
**Logic:**
```
level = 1
remaining_xp = total_xp
WHILE level < 100:
  xp_needed = FLOOR(500 * level * (1 + level * 0.1))
  IF remaining_xp < xp_needed THEN EXIT
  remaining_xp -= xp_needed
  level += 1
RETURN level
```

### check_rate_limit(key, window_ms, max_requests, now)
**Returns:** (allowed, remaining, reset_time)  
**Logic:**
1. SELECT rate_limit_bucket FOR UPDATE
2. IF not found THEN INSERT with count=1
3. ELSIF now > reset_time THEN RESET count=1
4. ELSE INCREMENT count
5. RETURN (count <= max_requests, max_requests - count, reset_time)

---

## RLS Policy Logic

### Pattern: Own Data Only
```sql
CREATE POLICY "habit_own" ON habit FOR ALL USING (user_id = auth.uid());
```
**Logic:** User can only access rows where user_id matches their auth.uid()

### Pattern: Public Read + Own Write
```sql
CREATE POLICY "profile_read_public" ON user_profile 
  FOR SELECT USING (is_public = true OR user_id = auth.uid());
CREATE POLICY "profile_write_own" ON user_profile 
  FOR ALL USING (user_id = auth.uid());
```
**Logic:** Anyone can read public profiles, only owner can write

### Pattern: Leaderboard Visibility
```sql
CREATE POLICY "streak_read_leaderboard" ON habit_streak 
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_profile 
      WHERE user_profile.user_id = habit_streak.user_id 
      AND user_profile.show_on_leaderboard = true
    )
  );
```
**Logic:** Streak data visible if user opted into leaderboard

---

## Transaction Flows

### Habit Completion Flow
```
1. BEGIN TRANSACTION
2. SELECT habit (verify ownership, active, not deleted)
3. CALL complete_habit() function
   a. SELECT habit xp_reward
   b. CALL update_habit_streak()
      - SELECT habit_streak FOR UPDATE
      - Calculate new streak
      - UPSERT habit_streak
   c. INSERT habit_completion
   d. CALL add_reward('xp', ...)
      - SELECT reward_balance FOR UPDATE
      - UPDATE reward_balance
      - INSERT reward_transaction
   e. CALL add_reward('coins', ...)
      - SELECT reward_balance FOR UPDATE
      - UPDATE reward_balance
      - INSERT reward_transaction
4. COMMIT TRANSACTION
```

### Payment Verification Flow
```
1. BEGIN TRANSACTION
2. SELECT payment_transaction WHERE provider_payment_id = X (idempotency check)
3. IF found THEN RETURN (already processed)
4. SELECT payment_order WHERE provider_order_id = Y
5. INSERT payment_transaction
6. UPDATE payment_order SET status = 'paid'
7. INSERT user_subscription
8. INSERT subscription_history
9. CALL award_achievement('plan_pro')
10. COMMIT TRANSACTION
```

---

## Indexes

### Performance Indexes
```sql
-- Habit queries
CREATE INDEX idx_habit_user_active ON habit(user_id) 
  WHERE is_active = true AND is_deleted = false;

-- Completion queries
CREATE INDEX idx_habit_completion_user_date 
  ON habit_completion(user_id, completion_date DESC);

-- Leaderboard queries
CREATE INDEX idx_reward_balance_level 
  ON reward_balance(level DESC, total_xp DESC);

-- Rate limiting
CREATE INDEX idx_rate_limit_expires 
  ON rate_limit_bucket(expires_at) WHERE expires_at < NOW();
```

### Unique Indexes
```sql
-- Prevent duplicate completions
CREATE UNIQUE INDEX unique_habit_completion_per_day 
  ON habit_completion(user_id, habit_id, completion_date);

-- One active subscription per user
CREATE UNIQUE INDEX idx_user_subscription_active 
  ON user_subscription(user_id) WHERE status = 'active';
```

---

## Constraints

### Check Constraints
```sql
-- Habit category validation
CHECK (category IN ('morning', 'health', 'fitness', ...))

-- XP reward bounds
CHECK (xp_reward >= 5 AND xp_reward <= 100)

-- Numeric habits require target
CHECK (
  (type = 'numeric' AND target_value IS NOT NULL AND target_value > 0) OR
  (type = 'boolean')
)

-- Valid time window
CHECK (
  (start_time IS NULL AND end_time IS NULL) OR
  (start_time IS NOT NULL AND end_time IS NOT NULL AND end_time > start_time)
)
```

### Foreign Key Constraints
```sql
-- Cascade delete user data
user_id UUID REFERENCES "user"(id) ON DELETE CASCADE

-- Prevent orphaned records
habit_id UUID REFERENCES habit(id) ON DELETE CASCADE
```

---

## Summary

Database uses PostgreSQL with Supabase. Key patterns:
- RLS policies enforce data isolation
- Triggers auto-update timestamps and denormalized data
- Stored functions provide atomic operations (rewards, streaks, completions)
- Unique constraints prevent race conditions
- Indexes optimize common queries
- Foreign keys with CASCADE ensure referential integrity

For transaction flows in application code, see `request-lifecycle.md`.
For payment-specific flows, see `payment-flow-internals.md`.
