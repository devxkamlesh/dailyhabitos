# Leaderboard System

**Domain:** Social  
**Type:** Derived/Snapshot  
**Ownership:** System

---

## Overview

The leaderboard displays [[data-model/01-user-core/user|user]] rankings based on [[data-model/03-rewards/reward-balance|XP]]. Uses periodic snapshots for performance and fairness. Rankings show [[data-model/01-user-core/user-profile|profile]] info and [[data-model/03-rewards/level-system|level]].

---

## Leaderboard Snapshot Entity

### Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| period | Enum | Yes | - | Ranking period |
| rank | Integer | Yes | - | Position in period |
| total_xp | Integer | Yes | - | XP at snapshot |
| level | Integer | Yes | - | Level at snapshot |
| snapshot_date | Date | Yes | - | Snapshot date |
| created_at | Timestamp | Yes | NOW() | Record creation |

---

## Period Types

| Period | Description | Snapshot Frequency |
|--------|-------------|-------------------|
| daily | Today's rankings | Every hour |
| weekly | This week | Every 6 hours |
| monthly | This month | Every 12 hours |
| all_time | Lifetime | Daily |

---

## Snapshot Process

1. Cron job triggers at scheduled interval
2. Query eligible users (show_on_leaderboard = true)
3. Calculate rankings by total_xp
4. Insert snapshot records
5. Delete old snapshots (retention: 7 days)

---

## Eligibility Rules

User appears on leaderboard if:
- [[data-model/01-user-core/user-profile|user_profile]].show_on_leaderboard = true
- [[data-model/01-user-core/user-profile|user_profile]].is_public = true
- [[data-model/01-user-core/user|user]].is_banned = false (see [[data-model/09-admin/user-ban|ban system]])
- Has at least 1 [[data-model/03-rewards/reward-balance|XP]]

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Ranked user |
| [[data-model/01-user-core/user-profile\|user_profile]] | Via user | Display info |
| [[data-model/03-rewards/reward-balance\|reward_balance]] | Via user | XP source |

---

## Lifecycle

### Creation
- System creates via cron job
- No user action required

### Updates
- Snapshots are immutable
- New snapshot replaces old ranking

### Deletion
- Old snapshots auto-deleted
- User opt-out removes from future snapshots

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User | No | All (public) | No | No |
| Admin | No | All | No | No |
| System | Yes | All | No | Yes |

---

## Query Patterns

### Get top 100 all-time
```sql
SELECT ls.*, up.display_name, up.username, up.avatar_config
FROM leaderboard_snapshot ls
JOIN user_profile up ON up.user_id = ls.user_id
WHERE ls.period = 'all_time'
  AND ls.snapshot_date = (SELECT MAX(snapshot_date) FROM leaderboard_snapshot WHERE period = 'all_time')
ORDER BY ls.rank
LIMIT 100
```

### Get user's rank
```sql
SELECT rank FROM leaderboard_snapshot
WHERE user_id = ? AND period = 'all_time'
ORDER BY snapshot_date DESC
LIMIT 1
```

---

## Performance Considerations

- Snapshot table is read-heavy
- Index on (period, snapshot_date, rank)
- Cache top 100 in Redis/memory
- Pagination for full leaderboard

---

## Dashboard Usage

### User Dashboard
- Leaderboard page
- Personal rank display
- Period toggle (daily/weekly/monthly/all-time)

### Admin Dashboard
- Leaderboard statistics
- Snapshot health monitoring

---

## Opt-Out Behavior

When user sets `show_on_leaderboard = false`:
- Removed from future snapshots
- Existing snapshots preserved (historical)
- User can still view leaderboard

---

## Related Documentation

- [[data-model/01-user-core/user-profile|User Profile]]
- [[data-model/03-rewards/reward-balance|Reward Balance]]
- [[data-model/03-rewards/level-system|Level System]]
- [[data-model/07-social/friendship|Friendship]]
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
