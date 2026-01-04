# Analytics

## Purpose

Provide administrators with system-wide analytics for business intelligence, growth tracking, and operational decision-making. Analytics focuses on aggregated trends and patterns rather than real-time operational metrics.

## Data Displayed

### User Analytics

| Metric | Description | Calculation |
|--------|-------------|-------------|
| Total Users | All registered accounts | Count of `user` table |
| Active Today | Users with activity today | Users with `habit_completion` today |
| Active This Week | Users with activity in 7 days | Users with activity since 7 days ago |
| Active This Month | Users with activity in 30 days | Users with activity since 30 days ago |
| New Today | Registrations today | `user.created_at` >= today |
| New This Week | Registrations in 7 days | `user.created_at` >= 7 days ago |
| New This Month | Registrations in 30 days | `user.created_at` >= 30 days ago |
| Users by Plan | Distribution across tiers | Group by `subscription_plan.plan_type` |

### Habit Analytics

| Metric | Description | Calculation |
|--------|-------------|-------------|
| Total Habits | All habits created | Count of `habit` table |
| Active Habits | Non-archived habits | `habit.is_active = true` |
| Completions Today | Habits marked done today | `habit_completion` today |
| Completions This Week | Completions in 7 days | `habit_completion` since 7 days ago |
| Completions This Month | Completions in 30 days | `habit_completion` since 30 days ago |
| Avg Habits per User | Engagement indicator | Active habits / Total users |

### Revenue Analytics

| Metric | Description | Calculation |
|--------|-------------|-------------|
| Total Revenue | Lifetime paid amount | Sum of `payment_order.amount` where status = 'paid' |
| This Month | Current month revenue | Paid orders this calendar month |
| Last Month | Previous month revenue | Paid orders last calendar month |
| Revenue by Plan | Breakdown by tier | Group paid orders by plan type |
| Ad Revenue | Advertising income | From ad service (placeholder) |

### Engagement Analytics

| Metric | Description | Calculation |
|--------|-------------|-------------|
| Avg Daily Active | DAU average | Rolling 7-day average |
| Avg Session Duration | Time in app | From session tracking (if implemented) |
| 7-Day Retention | Users returning after 7 days | Cohort analysis |
| 30-Day Retention | Users returning after 30 days | Cohort analysis |

## Actions Available

### View Analytics

**Endpoint:** `GET /api/admin/analytics`

**Response Structure:**
```json
{
  "success": true,
  "data": {
    "users": {
      "total": 1000,
      "active_today": 150,
      "active_week": 400,
      "active_month": 700,
      "new_today": 10,
      "new_week": 50,
      "new_month": 150,
      "by_plan": {
        "free": 800,
        "pro": 150,
        "premium": 50
      }
    },
    "habits": {
      "total": 5000,
      "active": 4200,
      "completions_today": 800,
      "completions_week": 5000,
      "completions_month": 18000,
      "avg_per_user": 4.2
    },
    "revenue": {
      "total": 50000,
      "this_month": 5000,
      "last_month": 4500,
      "by_plan": {
        "pro": 30000,
        "premium": 20000
      },
      "ad_revenue": 0
    },
    "engagement": {
      "avg_daily_active": 145,
      "avg_session_duration": 0,
      "retention_7day": 0,
      "retention_30day": 0
    }
  }
}
```

**Required Role:** admin, analyst

### Export Analytics

**Endpoint:** `GET /api/admin/export` (if implemented)

**Formats:** CSV, JSON

**Required Role:** admin, analyst

## Error Handling

| Error | Cause | Response |
|-------|-------|----------|
| Query timeout | Large dataset | 504 with partial data |
| Database error | Connection issue | 500 with retry suggestion |

## Security Boundaries

- No individual user data exposed
- All metrics are aggregated
- Revenue data requires admin role (not moderator)
- Export functionality may be restricted by role

## Audit Requirements

Analytics viewing is NOT logged by default (read-only, aggregated data).

Export operations MUST log:
- Admin ID
- Export type
- Date range
- Timestamp

## Current Limitations

The current implementation has placeholder values for:
- `active_today`, `active_week`, `active_month` - Requires session tracking
- `avg_session_duration` - Requires session tracking
- `retention_7day`, `retention_30day` - Requires cohort analysis implementation
- `ad_revenue` - Requires ad service integration

## Open Questions

1. Should analytics be cached? If so, for how long?
2. What date range options should be available?
3. Should there be comparison views (this week vs last week)?
4. Should analytics be exportable to external BI tools?
5. What granularity is needed for time-series data?
