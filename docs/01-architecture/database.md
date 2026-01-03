# Database Schema

PostgreSQL via Supabase with Row Level Security.

## Core Tables

### profiles

User identity and settings.

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  email TEXT NOT NULL,
  name TEXT,
  username VARCHAR(50) UNIQUE,
  display_name VARCHAR(50),
  plan TEXT DEFAULT 'free',
  is_admin BOOLEAN DEFAULT FALSE,
  is_banned BOOLEAN DEFAULT FALSE, -- ⚠️ Column missing in current schema
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Issues:**
- `is_banned` column referenced in code but doesn't exist
- See [[../05-security/vulnerabilities#missing-columns|Missing Columns]]

---

### habits

User habits configuration.

```sql
CREATE TABLE habits (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50) DEFAULT 'morning',
  type VARCHAR(20) DEFAULT 'boolean',
  target_value INTEGER,
  current_streak INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  is_deleted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_habit_name_per_user UNIQUE (user_id, name)
);
```

**Indexes:**
- `idx_habits_user_active` ON (user_id) WHERE is_active = true AND is_deleted = false
- `idx_habits_category` ON (user_id, category)

**Issues:**
- Unique constraint exists but race condition allows duplicates
- See [[../04-page-audits/habits#duplicate-habit-creation-critical|Habits Page - Duplicate Creation]]

---

### habit_logs

Daily habit completion records.

```sql
CREATE TABLE habit_logs (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  habit_id UUID REFERENCES habits(id),
  date DATE NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  value INTEGER,
  xp_earned INTEGER DEFAULT 0,
  coins_earned INTEGER DEFAULT 0,
  completion_source VARCHAR(20) DEFAULT 'manual',
  focus_session_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_habit_log_per_day UNIQUE (habit_id, date)
);
```

**Indexes:**
- `idx_habit_logs_user_date` ON (user_id, date DESC)
- `idx_habit_logs_habit_date` ON (habit_id, date DESC)
- `idx_habit_logs_completed` ON (habit_id, date) WHERE completed = true

**Issues:**
- No constraint linking `completion_source = 'focus_timer'` to `focus_session_id IS NOT NULL`
- See [[../04-page-audits/habits#focus-habit-completion-bypass-critical|Habits Page - Focus Bypass]]

---

### user_rewards

User XP, coins, levels, streaks.

```sql
CREATE TABLE user_rewards (
  id UUID PRIMARY KEY,
  user_id UUID UNIQUE REFERENCES profiles(id),
  xp INTEGER DEFAULT 0 CHECK (xp >= 0), -- ⚠️ Constraint missing
  total_xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  coins INTEGER DEFAULT 0 CHECK (coins >= 0), -- ⚠️ Constraint missing
  current_streak INTEGER DEFAULT 0,
  version INTEGER DEFAULT 1, -- Optimistic locking
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Issues:**
- `CHECK (xp >= 0)` and `CHECK (coins >= 0)` constraints missing
- Race conditions can cause negative balances
- See [[../05-security/vulnerabilities#missing-constraints|Missing Constraints]]

---

### orders

Payment orders for subscriptions and coin packages.

```sql
CREATE TABLE orders (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  order_id VARCHAR(100), -- Razorpay order ID
  amount INTEGER NOT NULL,
  status TEXT DEFAULT 'pending',
  payment_id TEXT UNIQUE, -- ⚠️ Should be UNIQUE but isn't
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Issues:**
- No unique constraint on `payment_id` allows duplicate payments
- Status check not atomic, allows race condition
- See [[../04-page-audits/billing#payment-verification-race-condition|Billing Page - Race Condition]]

---

### shop_items

Purchasable items in shop.

```sql
CREATE TABLE shop_items (
  id UUID PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(30) NOT NULL,
  price_coins INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

### user_inventory

Items owned by users.

```sql
CREATE TABLE user_inventory (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  item_id UUID REFERENCES shop_items(id),
  quantity INTEGER DEFAULT 1,
  is_equipped BOOLEAN DEFAULT FALSE,
  purchased_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, item_id)
);
```

---

### badges

Achievement badges.

```sql
CREATE TABLE badges (
  id UUID PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  rarity VARCHAR(20),
  is_purchasable BOOLEAN DEFAULT FALSE,
  coin_price INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

### user_badges

Badges earned by users.

```sql
CREATE TABLE user_badges (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  badge_id UUID REFERENCES badges(id),
  acquired_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, badge_id)
);
```

## Missing Constraints

Critical constraints that should exist but don't:

```sql
-- Prevent negative balances
ALTER TABLE user_rewards ADD CONSTRAINT xp_non_negative CHECK (xp >= 0);
ALTER TABLE user_rewards ADD CONSTRAINT coins_non_negative CHECK (coins >= 0);

-- Link focus completion to session
ALTER TABLE habit_logs ADD CONSTRAINT focus_requires_session
CHECK (
  (completion_source = 'focus_timer' AND focus_session_id IS NOT NULL) OR
  (completion_source != 'focus_timer')
);

-- Prevent duplicate payments
ALTER TABLE orders ADD CONSTRAINT payment_id_unique UNIQUE (payment_id);
```

See [[../05-security/vulnerabilities#missing-constraints|Security - Missing Constraints]] for full list.

## RLS Policies

All tables have Row Level Security enabled.

**Pattern:**
```sql
-- Users can only access their own data
CREATE POLICY "users_own_data" ON table_name
FOR ALL USING (user_id = auth.uid());
```

**Issues:**
- Some services use client instead of service role
- See [[../05-security/rls-policies|RLS Policies]] for details.
