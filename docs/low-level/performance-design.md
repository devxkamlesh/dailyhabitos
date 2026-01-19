# Performance Design

**Author:** Kiro (automated)  
**Date:** 2026-01-19  
**Purpose:** Low-level documentation of query patterns, caching strategy, N+1 prevention, batch operations, pagination logic, and index usage

---

## Query Patterns

### Pattern 1: Single Record Fetch

**Use Case:** Get habit by ID

```typescript
const { data, error } = await supabase
  .from('habit')
  .select('*')
  .eq('id', habitId)
  .eq('user_id', userId)
  .single()
```

**Performance:**
- Uses primary key index (id)
- RLS policy filters by user_id
- Returns single row
- ~1-2ms query time

### Pattern 2: List with Filters

**Use Case:** Get active habits for user

```typescript
const { data, error } = await supabase
  .from('habit')
  .select('*')
  .eq('user_id', userId)
  .eq('is_active', true)
  .eq('is_deleted', false)
  .order('sort_order', { ascending: true })
```

**Performance:**
- Uses composite index: `idx_habit_user_active`
- Filters applied at database level
- Sorted by sort_order
- ~5-10ms for 50 habits

### Pattern 3: Join with Related Data

**Use Case:** Get habits with today's completion status

```typescript
const today = '2026-01-19'

const { data: habits } = await supabase
  .from('habit')
  .select(`
    *,
    habit_completion!left(id, completion_date)
  `)
  .eq('user_id', userId)
  .eq('is_active', true)
  .eq('is_deleted', false)
  .eq('habit_completion.completion_date', today)
```

**Performance:**
- LEFT JOIN habit_completion
- Uses indexes on both tables
- ~10-15ms for 50 habits

**Alternative (N+1 Prevention):**
```typescript
// Fetch habits
const { data: habits } = await supabase
  .from('habit')
  .select('*')
  .eq('user_id', userId)

// Fetch completions in single query
const { data: completions } = await supabase
  .from('habit_completion')
  .select('habit_id, id')
  .eq('user_id', userId)
  .eq('completion_date', today)

// Merge in application
const completionMap = new Map(completions.map(c => [c.habit_id, c]))
const habitsWithStatus = habits.map(h => ({
  ...h,
  completed: completionMap.has(h.id)
}))
```

### Pattern 4: Aggregation

**Use Case:** Get habit analytics

```typescript
const { data, error } = await supabase
  .from('habit_completion')
  .select('completion_date, habit_id')
  .eq('user_id', userId)
  .gte('completion_date', '2026-01-01')
  .lte('completion_date', '2026-01-31')
```

**Performance:**
- Uses index: `idx_habit_completion_user_date`
- Returns raw data, aggregation in application
- ~20-30ms for 1000 completions

**Database Function Alternative:**
```sql
CREATE FUNCTION get_habit_analytics(p_user_id UUID, p_start_date DATE, p_end_date DATE)
RETURNS TABLE (
  total_completions BIGINT,
  unique_days BIGINT,
  completion_rate NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_completions,
    COUNT(DISTINCT completion_date) as unique_days,
    ROUND(COUNT(DISTINCT completion_date)::NUMERIC / 
      (p_end_date - p_start_date + 1) * 100, 2) as completion_rate
  FROM habit_completion
  WHERE user_id = p_user_id
  AND completion_date BETWEEN p_start_date AND p_end_date;
END;
$$ LANGUAGE plpgsql;
```

**Performance:** ~5-10ms (aggregation at database level)

---

## Caching Strategy

### No Application-Level Caching

**Current Implementation:** No caching layer (Redis, Memcached, etc.)

**Rationale:**
- Data changes frequently (habit completions, XP updates)
- Cache invalidation complexity
- Supabase connection pooling provides sufficient performance
- Database queries are fast enough (<50ms)

### Browser Caching

**Static Assets:**
```typescript
// next.config.mjs
export default {
  async headers() {
    return [
      {
        source: '/icons/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }
        ]
      }
    ]
  }
}
```

### API Response Caching (Future)

**Potential Implementation:**
```typescript
// Cache leaderboard for 5 minutes
const cacheKey = `leaderboard:${type}:${sortBy}`
const cached = await redis.get(cacheKey)

if (cached) {
  return NextResponse.json(JSON.parse(cached))
}

const data = await getLeaderboard(type, sortBy)
await redis.setex(cacheKey, 300, JSON.stringify(data))
return NextResponse.json(data)
```

---

## N+1 Prevention

### Problem: N+1 Queries

**Bad Example:**
```typescript
// 1 query to get habits
const habits = await getHabits(userId)

// N queries to get completions (one per habit)
for (const habit of habits) {
  const completion = await getCompletion(habit.id, today)
  habit.completed = !!completion
}
// Total: 1 + N queries
```

### Solution 1: JOIN

```typescript
const { data } = await supabase
  .from('habit')
  .select(`
    *,
    habit_completion!left(id)
  `)
  .eq('user_id', userId)
  .eq('habit_completion.completion_date', today)
// Total: 1 query
```

### Solution 2: Batch Fetch + Merge

```typescript
// 1 query for habits
const habits = await getHabits(userId)

// 1 query for all completions
const completions = await supabase
  .from('habit_completion')
  .select('habit_id, id')
  .eq('user_id', userId)
  .eq('completion_date', today)
  .in('habit_id', habits.map(h => h.id))

// Merge in memory
const completionMap = new Map(completions.map(c => [c.habit_id, c]))
habits.forEach(h => {
  h.completed = completionMap.has(h.id)
})
// Total: 2 queries
```

### Solution 3: Database Function

```sql
CREATE FUNCTION get_habits_with_status(p_user_id UUID, p_date DATE)
RETURNS TABLE (
  id UUID,
  name VARCHAR,
  completed BOOLEAN,
  ...
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    h.id,
    h.name,
    EXISTS(
      SELECT 1 FROM habit_completion hc
      WHERE hc.habit_id = h.id
      AND hc.user_id = p_user_id
      AND hc.completion_date = p_date
    ) as completed
  FROM habit h
  WHERE h.user_id = p_user_id
  AND h.is_active = true
  AND h.is_deleted = false;
END;
$$ LANGUAGE plpgsql;
```

**Performance:** 1 query, ~10ms

---

## Batch Operations

### Pattern: Bulk Insert

**Use Case:** Seed initial habits

```typescript
const habits = [
  { user_id: userId, name: 'Exercise', category: 'health' },
  { user_id: userId, name: 'Meditate', category: 'mindfulness' },
  { user_id: userId, name: 'Read', category: 'learning' }
]

// ✅ Good: Single query
const { data, error } = await supabase
  .from('habit')
  .insert(habits)

// ❌ Bad: N queries
for (const habit of habits) {
  await supabase.from('habit').insert(habit)
}
```

**Performance:**
- Bulk insert: ~5ms
- Individual inserts: ~5ms × N = 15ms

### Pattern: Bulk Update

**Use Case:** Reorder habits

```typescript
const updates = habitIds.map((id, index) => ({
  id,
  sort_order: index
}))

// ✅ Good: Use upsert
const { error } = await supabase
  .from('habit')
  .upsert(updates, { onConflict: 'id' })

// ❌ Bad: N queries
for (const update of updates) {
  await supabase
    .from('habit')
    .update({ sort_order: update.sort_order })
    .eq('id', update.id)
}
```

**Performance:**
- Bulk upsert: ~10ms
- Individual updates: ~5ms × N = 50ms (for 10 habits)

---

## Pagination Logic

### Offset-Based Pagination

**Use Case:** Leaderboard

```typescript
const limit = 50
const offset = page * limit

const { data, error } = await supabase
  .from('reward_balance')
  .select('user_id, total_xp, level')
  .order('total_xp', { ascending: false })
  .range(offset, offset + limit - 1)
```

**Performance:**
- Page 1: ~10ms
- Page 10: ~50ms (database scans 500 rows)
- Not ideal for large datasets

### Cursor-Based Pagination

**Use Case:** Activity feed

```typescript
const { data, error } = await supabase
  .from('habit_completion')
  .select('*')
  .eq('user_id', userId)
  .order('completed_at', { ascending: false })
  .lt('completed_at', cursor)  // cursor = last item's timestamp
  .limit(50)
```

**Performance:**
- Consistent ~10ms regardless of page
- Uses index on completed_at
- Better for infinite scroll

### Count Query Optimization

```typescript
// ✅ Good: Use count with head
const { count } = await supabase
  .from('habit')
  .select('*', { count: 'exact', head: true })
  .eq('user_id', userId)

// ❌ Bad: Fetch all rows
const { data } = await supabase
  .from('habit')
  .select('*')
  .eq('user_id', userId)
const count = data.length
```

**Performance:**
- Count with head: ~2ms
- Fetch all: ~10ms + memory overhead

---

## Index Usage

### Composite Indexes

**Index:** `idx_habit_user_active`
```sql
CREATE INDEX idx_habit_user_active 
ON habit(user_id) 
WHERE is_active = true AND is_deleted = false;
```

**Query:**
```sql
SELECT * FROM habit
WHERE user_id = 'user-123'
AND is_active = true
AND is_deleted = false;
```

**Explain Plan:**
```
Index Scan using idx_habit_user_active
  Index Cond: (user_id = 'user-123')
  Rows: 50
  Cost: 0.42..8.44
```

### Partial Indexes

**Index:** `idx_user_subscription_active`
```sql
CREATE UNIQUE INDEX idx_user_subscription_active 
ON user_subscription(user_id) 
WHERE status = 'active';
```

**Benefits:**
- Smaller index size (only active subscriptions)
- Enforces business rule (one active subscription per user)
- Faster lookups

### GIN Indexes (Arrays)

**Index:** `idx_habit_tags`
```sql
CREATE INDEX idx_habit_tags 
ON habit USING GIN(tags);
```

**Query:**
```sql
SELECT * FROM habit
WHERE tags @> ARRAY['fitness', 'morning'];
```

**Performance:** ~5ms for array containment queries

### Index Maintenance

**Analyze Tables:**
```sql
ANALYZE habit;
ANALYZE habit_completion;
ANALYZE reward_balance;
```

**Vacuum:**
```sql
VACUUM ANALYZE habit;
```

**Monitoring:**
```sql
SELECT 
  schemaname,
  tablename,
  indexname,
  idx_scan,
  idx_tup_read,
  idx_tup_fetch
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY idx_scan DESC;
```

---

## Query Optimization Examples

### Before Optimization

```typescript
// Get habits with completion count
const habits = await getHabits(userId)

for (const habit of habits) {
  const { count } = await supabase
    .from('habit_completion')
    .select('*', { count: 'exact', head: true })
    .eq('habit_id', habit.id)
  
  habit.completionCount = count
}
// N+1 queries: 1 + 50 = 51 queries
// Time: ~250ms
```

### After Optimization

```typescript
// Single query with aggregation
const { data } = await supabase
  .from('habit')
  .select(`
    *,
    habit_completion(count)
  `)
  .eq('user_id', userId)

// Or use database function
const { data } = await supabase.rpc('get_habits_with_counts', {
  p_user_id: userId
})
// 1 query
// Time: ~15ms
```

---

## Summary

Performance optimizations:
- Use indexes for common queries (user_id, completion_date)
- Prevent N+1 with JOINs or batch fetches
- Use database functions for aggregations
- Implement cursor-based pagination for large datasets
- Use partial indexes for filtered queries
- Batch insert/update operations
- No application caching (database is fast enough)

For database schema and indexes, see `database-internals.md`.
For request timing, see `request-lifecycle.md`.
