# Dashboard Data Reference

## Purpose

Define data sources for [[data-model/01-user-core/user|User]] and [[data-model/09-admin/admin-roles|Admin]] dashboards. Maps UI components to their underlying [[data-model/99-reference/entity-relationships|entities]].

---

## User Dashboard

### Main Dashboard Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Profile card | user_profile | On load |
| Level/XP bar | reward_balance | On load |
| Coin/gem count | reward_balance | On load |
| Today's habits | habit (where due today) | On load |
| Completion status | habit_completion (today) | Real-time |
| Current streak | habit_streak | On completion |
| Active focus | focus_session (active) | Real-time |

### Habits Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Habit list | habit (not deleted) | On load |
| Completion calendar | habit_completion | On load |
| Streak display | habit_streak | On completion |
| Habit stats | habit_completion (aggregated) | On load |

### Focus Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Timer settings | user_setting.focus_settings | On load |
| Session history | focus_session | On load |
| Focus stats | focus_session (aggregated) | On load |

### Journal Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Entry list | journal_entry | On load |
| Mood calendar | journal_entry.mood | On load |
| Entry content | journal_entry | On select |

### Shop Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Item catalog | shop_item (active) | On load |
| User balance | reward_balance | On load |
| Owned items | user_inventory | On load |
| Purchase history | shop_transaction | On load |

### Profile Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Profile info | user_profile | On load |
| Level/stats | reward_balance | On load |
| Achievements | user_achievement | On load |
| Equipped items | user_inventory (equipped) | On load |

### Friends Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Friend list | friendship (accepted) | On load |
| Pending requests | friendship (pending) | On load |
| Friend profiles | user_profile (via friendship) | On load |

### Leaderboard Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Rankings | leaderboard_snapshot | On load |
| User rank | leaderboard_snapshot | On load |
| Period toggle | leaderboard_snapshot | On change |

### Settings Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Profile settings | user_profile | On load |
| App preferences | user_setting | On load |
| Notification prefs | user_setting | On load |
| Privacy settings | user_profile | On load |

### Billing Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Current plan | user_subscription | On load |
| Available plans | subscription_plan | On load |
| Payment history | payment_order | On load |

---

## Admin Dashboard

### Overview Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Total users | user (count) | On load |
| Active today | habit_completion (distinct users) | On load |
| Total habits | habit (count) | On load |
| Revenue | payment_transaction (sum) | On load |
| Pro users | user_subscription (count) | On load |

### Users Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| User list | user + user_profile | On load |
| User search | user + user_profile | On search |
| Ban status | user.is_banned | On load |
| Plan info | user_subscription | On load |
| Habit count | habit (count per user) | On load |

### Analytics Page

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| DAU/MAU | analytics_event (distinct) | On load |
| Feature usage | analytics_event | On load |
| Conversion funnel | analytics_event | On load |
| Retention | analytics_event | On load |

### Content Management

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Achievements | achievement_definition | On load |
| Shop items | shop_item | On load |
| Plans | subscription_plan | On load |
| Feature flags | feature_flag | On load |

### Moderation

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Banned users | user (is_banned=true) | On load |
| Ban history | user_ban_history | On load |
| Reports | (future: content_report) | On load |

### System

| Component | Data Source | Refresh |
|-----------|-------------|---------|
| Audit logs | audit_log | On load |
| System config | system_config | On load |
| Health metrics | (external monitoring) | Real-time |

---

## Data Access Patterns

### User Dashboard Queries

```
-- Dashboard load (single user)
SELECT * FROM [[data-model/01-user-core/user-profile|user_profile]] WHERE user_id = ?
SELECT * FROM [[data-model/03-rewards/reward-balance|reward_balance]] WHERE user_id = ?
SELECT * FROM [[data-model/02-habits/habit|habit]] WHERE user_id = ? AND deleted_at IS NULL
SELECT * FROM [[data-model/02-habits/habit-completion|habit_completion]] WHERE user_id = ? AND completion_date = TODAY
SELECT * FROM [[data-model/02-habits/habit-streak|habit_streak]] WHERE user_id = ?
```

### Admin Dashboard Queries

```
-- Overview metrics
SELECT COUNT(*) FROM user
SELECT COUNT(DISTINCT user_id) FROM habit_completion WHERE completion_date = TODAY
SELECT SUM(amount) FROM payment_transaction WHERE status = 'success'

-- User list with pagination
SELECT u.*, up.*, us.plan_key
FROM user u
JOIN user_profile up ON up.user_id = u.id
LEFT JOIN user_subscription us ON us.user_id = u.id
ORDER BY u.created_at DESC
LIMIT 20 OFFSET ?
```

---

## Caching Strategy

### User Dashboard
| Data | Cache TTL | Invalidation |
|------|-----------|--------------|
| Profile | 5 min | On update |
| Balance | 1 min | On transaction |
| Habits | 5 min | On CRUD |
| Completions | None | Real-time |

### Admin Dashboard
| Data | Cache TTL | Invalidation |
|------|-----------|--------------|
| Metrics | 5 min | Time-based |
| User list | None | Real-time |
| Audit logs | None | Real-time |

---

## Related Documentation

- [[data-model/99-reference/data-ownership|Data Ownership]]
- [[data-model/99-reference/entity-relationships|Entity Relationships]]
- [[data-model/01-user-core/user|User Entity]]
- [[data-model/03-rewards/reward-balance|Reward Balance]]
- [[data-model/11-audit/analytics-event|Analytics Event]]
