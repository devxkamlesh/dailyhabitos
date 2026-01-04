# Analytics Event Entity

**Domain:** Audit  
**Ownership:** System  
**Mutability:** Immutable (append-only)

---

## Purpose

The `analytics_event` entity tracks [[data-model/01-user-core/user|user]] behavior for product analytics. Used for understanding usage patterns, not security auditing (see [[data-model/11-audit/audit-log|audit_log]] for that). Powers [[data-model/99-reference/dashboard-data|admin dashboard]] metrics.

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | No | null | FK to user.id (optional) |
| session_id | String(100) | No | null | Browser session |
| event_name | String(100) | Yes | - | Event identifier |
| event_category | String(50) | Yes | - | Event category |
| properties | JSONB | No | {} | Event properties |
| page_url | Text | No | null | Page where event occurred |
| referrer | Text | No | null | Referrer URL |
| device_type | String(20) | No | null | Device category |
| browser | String(50) | No | null | Browser name |
| os | String(50) | No | null | Operating system |
| country | String(2) | No | null | Country code |
| created_at | Timestamp | Yes | NOW() | Event time |

---

## Event Categories

| Category | Description |
|----------|-------------|
| page_view | Page visits |
| user_action | User interactions |
| feature_usage | Feature engagement |
| conversion | Goal completions |
| error | Error occurrences |

---

## Common Events

### Page Views
- page_view.dashboard
- page_view.habits
- page_view.focus
- page_view.shop
- page_view.settings

### User Actions
- action.habit_complete (see [[data-model/02-habits/habit-completion|habit_completion]])
- action.habit_create (see [[data-model/02-habits/habit|habit]])
- action.focus_start (see [[data-model/04-focus/focus-session|focus_session]])
- action.focus_complete
- action.purchase_item (see [[data-model/06-shop/shop-transaction|shop_transaction]])

### Feature Usage
- feature.streak_freeze_used (see [[data-model/02-habits/streak-freeze|streak_freeze]])
- feature.theme_changed (see [[data-model/06-shop/user-inventory|user_inventory]])
- feature.notification_clicked (see [[data-model/10-notifications/notification|notification]])
- feature.leaderboard_viewed (see [[data-model/07-social/leaderboard|leaderboard]])

### Conversions
- conversion.signup_complete (see [[data-model/01-user-core/user|user]])
- conversion.subscription_start (see [[data-model/08-billing/user-subscription|user_subscription]])
- conversion.gem_purchase (see [[data-model/08-billing/payment|payment]])

---

## Immutability

This table is **append-only**:
- No UPDATE operations allowed
- No DELETE operations allowed
- Batch cleanup after retention period

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | User (optional) |

---

## Lifecycle

### Creation
1. User action triggers event
2. Client sends event data
3. Server enriches with context
4. Creates analytics_event record

### No Updates
- Events are permanent snapshots

### Retention
- Raw events: 90 days
- Aggregated data: Indefinite
- Cleanup via batch job

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User | No | No | No | No |
| Admin | No | Aggregated | No | No |
| System | Yes | All | No | Yes (cleanup) |

---

## Constraints

1. **Valid event:** event_name must be known
2. **Valid category:** event_category must be known
3. **Timestamp accuracy:** created_at must be accurate

---

## Privacy Considerations

- user_id optional for anonymous tracking
- No PII in properties
- IP addresses not stored
- GDPR: Delete on user request

---

## Query Patterns

### Daily active users
```sql
SELECT COUNT(DISTINCT user_id)
FROM analytics_event
WHERE created_at > NOW() - INTERVAL '24 hours'
  AND user_id IS NOT NULL
```

### Feature adoption
```sql
SELECT event_name, COUNT(*)
FROM analytics_event
WHERE event_category = 'feature_usage'
  AND created_at > NOW() - INTERVAL '7 days'
GROUP BY event_name
ORDER BY COUNT(*) DESC
```

### Conversion funnel
```sql
SELECT 
  COUNT(DISTINCT CASE WHEN event_name = 'page_view.pricing' THEN user_id END) as viewed_pricing,
  COUNT(DISTINCT CASE WHEN event_name = 'action.checkout_start' THEN user_id END) as started_checkout,
  COUNT(DISTINCT CASE WHEN event_name = 'conversion.subscription_start' THEN user_id END) as subscribed
FROM analytics_event
WHERE created_at > NOW() - INTERVAL '30 days'
```

---

## Dashboard Usage

### Admin Dashboard
- Analytics overview
- User engagement metrics
- Feature usage charts
- Conversion funnels

### User Dashboard
- Not accessible

---

## Performance Considerations

- Very high-volume table
- Partition by day
- Minimal indexes (write-heavy)
- Aggregate to summary tables
- Use columnar storage for analytics

---

## Related Documentation

- [[data-model/11-audit/audit-log|Audit Log]]
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
- [[data-model/02-habits/habit-completion|Habit Completion]] - Completion events
- [[data-model/04-focus/focus-session|Focus Session]] - Focus events
- [[data-model/06-shop/shop-transaction|Shop Transaction]] - Purchase events
- [[data-model/08-billing/payment|Payment]] - Conversion events
- [[data-model/99-reference/open-questions|Open Questions]]
