# Cron Jobs

## Purpose

Automated background tasks that maintain system health, process scheduled operations, and handle time-sensitive workflows. Cron jobs run on a schedule via external triggers (Vercel Cron, AWS EventBridge, etc.).

## Authentication

All cron endpoints require a `CRON_SECRET` bearer token:

```
Authorization: Bearer <CRON_SECRET>
```

The secret is configured in environment variables and must match exactly.

## Available Cron Jobs

### 1. Order Cleanup

**Endpoint:** `POST /api/cron/cleanup-orders`

**Schedule:** Every 15 minutes

**Purpose:** Expire stale payment orders and handle subscription expirations.

**Operations:**

1. **Expire Stale Orders**
   - Find orders with `status = 'created'` older than 30 minutes
   - Update status to `expired`
   - Prevents abandoned orders from blocking retries

2. **Expire Subscriptions**
   - Find active subscriptions past `ends_at`
   - Update status to `expired`
   - Users automatically downgrade to free tier

**Response:**
```json
{
  "success": true,
  "results": {
    "expiredOrders": 5,
    "expiredPlans": 2,
    "errors": []
  },
  "timestamp": "2025-12-25T10:00:00Z"
}
```

**Failure Handling:**
- Partial failures are logged but don't stop processing
- Errors array contains specific failure messages
- Job returns success if any operations completed

### 2. Plan Expiry Notifications

**Endpoint:** `POST /api/cron/plan-expiry-notifications`

**Schedule:** Daily at 9:00 AM (user timezone consideration needed)

**Purpose:** Notify users about upcoming subscription expirations.

**Notification Windows:**
- 7 days before expiry
- 3 days before expiry
- 1 day before expiry
- Day of expiry

**Operations:**

1. For each notification window:
   - Find active subscriptions expiring in that window
   - Skip free plan users
   - Check if notification already sent (within 24 hours)
   - Create notification record

**Notification Content:**

| Days | Title | Message (auto-renew) | Message (manual) |
|------|-------|---------------------|------------------|
| 7 | "Your plan expires in 7 days" | Auto-renew reminder | Renewal prompt |
| 3 | "Your plan expires in 3 days" | Auto-renew reminder | Renewal prompt |
| 1 | "Your plan expires tomorrow" | Auto-renew reminder | Urgent renewal |
| 0 | "Your plan expires today" | Auto-renew notice | Final warning |

**Response:**
```json
{
  "success": true,
  "results": {
    "notificationsSent": 15,
    "errors": []
  },
  "timestamp": "2025-12-25T09:00:00Z"
}
```

### 3. Account Deletion Processing

**Endpoint:** `POST /api/cron/process-deletions`

**Schedule:** Daily at 2:00 AM (low traffic time)

**Purpose:** Process scheduled account deletions after grace period.

**Operations:**

1. Find deletion requests with `status = 'pending'` past `scheduled_at`
2. For each request (batch of 10):
   - Delete user data from all tables (in FK order)
   - Delete Supabase auth user
   - Mark request as `completed`
3. On failure, mark request as `failed` with error message

**Tables Cleared (in order):**
1. habit_completions
2. habit_streaks
3. habits
4. focus_sessions
5. journal_entries
6. user_achievements
7. user_badges
8. user_inventory
9. user_rewards
10. user_settings
11. user_plans
12. orders
13. notifications
14. friend_requests
15. friendships
16. profiles

**Response:**
```json
{
  "success": true,
  "results": {
    "processed": 3,
    "failed": 0,
    "errors": []
  },
  "timestamp": "2025-12-25T02:00:00Z"
}
```

**Failure Handling:**
- Individual user failures don't stop batch
- Failed deletions are marked for retry
- Auth deletion failure is critical (logged, marked failed)

## Cron Configuration

### Vercel Cron (vercel.json)

```json
{
  "crons": [
    {
      "path": "/api/cron/cleanup-orders",
      "schedule": "*/15 * * * *"
    },
    {
      "path": "/api/cron/plan-expiry-notifications",
      "schedule": "0 9 * * *"
    },
    {
      "path": "/api/cron/process-deletions",
      "schedule": "0 2 * * *"
    }
  ]
}
```

### Environment Variables

```
CRON_SECRET=<secure-random-string>
```

Generate with: `openssl rand -hex 32`

## Error Handling

| Error | Cause | Response |
|-------|-------|----------|
| Unauthorized | Missing/invalid CRON_SECRET | 401 |
| Partial failure | Some operations failed | 200 with errors array |
| Total failure | Critical error | 500 with error message |
| Timeout | Job took too long | 504 (platform dependent) |

## Monitoring

### Success Indicators

- HTTP 200 response
- `success: true` in body
- Empty `errors` array

### Warning Indicators

- `success: true` but non-empty `errors` array
- High counts in results (may indicate backlog)

### Failure Indicators

- Non-200 HTTP status
- `success: false` in body
- Job not running on schedule

### Recommended Alerts

| Condition | Alert |
|-----------|-------|
| Job returns 401 | Critical - Secret mismatch |
| Job returns 500 | Critical - Code error |
| Job not run in 2x schedule | Warning - Scheduler issue |
| errors array > 5 items | Warning - Partial failures |

## Security Considerations

- CRON_SECRET must be strong and unique
- Endpoints accept both GET and POST (for flexibility)
- Jobs should be idempotent (safe to retry)
- Batch sizes prevent timeout issues
- Sensitive operations (deletion) have extra logging

## Admin Dashboard Integration

The admin dashboard should display:

1. **Cron Status Panel**
   - Last run time for each job
   - Last run result (success/failure)
   - Next scheduled run

2. **Manual Trigger** (super_admin only)
   - Button to manually trigger each job
   - Useful for testing or catching up

3. **History View**
   - Recent job executions
   - Results and error counts

## Open Questions

1. Should cron jobs have a "dry run" mode for testing?
2. Should there be email notifications for cron failures?
3. Should deletion processing have a longer grace period?
4. Should there be a "pause cron" capability for maintenance?
5. How should timezone be handled for notification timing?
6. Should there be a job queue system instead of direct cron?
