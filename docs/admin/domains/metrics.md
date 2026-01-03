# Metrics

## Purpose

Provide real-time operational metrics for monitoring system health, payment processing, and user activity. Unlike [[admin/domains/analytics.md|Analytics]], Metrics focuses on current state and recent activity for operational awareness.

## Data Displayed

### Payment Metrics

| Metric | Description | Time Window |
|--------|-------------|-------------|
| Total Orders (30d) | All payment orders | Last 30 days |
| Paid Orders (30d) | Successfully completed | Last 30 days |
| Success Rate (30d) | Conversion percentage | Last 30 days |
| Revenue (30d) | Total collected | Last 30 days |
| Revenue Today | Today's collections | Today |
| Orders by Status | Breakdown by status | Last 30 days |

**Order Statuses:**
- `created` - Order initiated, awaiting payment
- `paid` - Payment successful
- `failed` - Payment failed
- `expired` - Order timed out (30 min)
- `refunded` - Payment reversed

### User Metrics

| Metric | Description | Calculation |
|--------|-------------|-------------|
| Total Users | All registered | Count of `user` table |
| New Users Today | Registered today | `created_at` >= today |
| New Users (7d) | Registered this week | `created_at` >= 7 days ago |
| Active Users Today | Users with completions | Unique users in `habit_completion` today |

### Activity Metrics

| Metric | Description | Time Window |
|--------|-------------|-------------|
| Habit Completions Today | Habits marked done | Today |
| Focus Sessions Today | Completed focus sessions | Today |
| Journal Entries Today | New journal entries | Today |

### Plan Metrics

| Metric | Description | Calculation |
|--------|-------------|-------------|
| Users by Plan | Distribution | Group by `subscription_plan.plan_type` |
| Expiring Soon (7d) | Plans expiring within week | `ends_at` within 7 days |

## Actions Available

### View Metrics

**Endpoint:** `GET /api/admin/metrics`

**Response Structure:**
```json
{
  "success": true,
  "timestamp": "2025-12-25T10:00:00Z",
  "metrics": {
    "payments": {
      "total_orders_30d": 150,
      "paid_orders_30d": 120,
      "success_rate_30d": 80.0,
      "revenue_30d": 25000,
      "revenue_today": 1500,
      "orders_by_status": {
        "created": 5,
        "paid": 120,
        "failed": 10,
        "expired": 15
      }
    },
    "users": {
      "total_users": 1000,
      "new_users_today": 10,
      "new_users_week": 50,
      "active_users_today": 150
    },
    "activity": {
      "habit_completions_today": 800,
      "focus_sessions_today": 50,
      "journal_entries_today": 30
    },
    "plans": {
      "users_by_plan": {
        "free": 800,
        "pro": 150,
        "premium": 50
      },
      "expiring_soon_7d": 12
    }
  }
}
```

**Required Role:** admin, analyst

## Metrics vs Analytics

| Aspect | Metrics | Analytics |
|--------|---------|-----------|
| Focus | Operational | Strategic |
| Time Range | Today / 7d / 30d | Historical trends |
| Update Frequency | Real-time | Periodic |
| Use Case | Monitoring | Planning |
| Caching | Minimal | Acceptable |

## Error Handling

| Error | Cause | Response |
|-------|-------|----------|
| Partial data | Some queries failed | 200 with available data + errors array |
| Database timeout | Heavy load | 504 with cached data if available |
| Auth failure | Invalid/expired token | 401 |

## Security Boundaries

- Metrics endpoint requires admin authentication
- No individual user data exposed
- Payment amounts are aggregated only
- IP-based rate limiting applies

## Audit Requirements

Metrics viewing is NOT logged (read-only, aggregated, frequent access).

## Dashboard Integration

Metrics are designed for dashboard widgets:

1. **Payment Health Widget** - Success rate, today's revenue
2. **User Growth Widget** - New users, active users
3. **Activity Widget** - Completions, sessions, entries
4. **Subscription Widget** - Plan distribution, expiring soon

## Refresh Strategy

- Frontend should poll every 60 seconds for dashboard
- Backend queries are not cached (real-time data)
- Consider WebSocket for critical metrics in future

## Open Questions

1. Should metrics support custom date ranges?
2. Should there be alerting thresholds (e.g., success rate < 70%)?
3. Should metrics be available via WebSocket for real-time updates?
4. What historical depth should be queryable?
5. Should there be a "metrics export" for reporting?
