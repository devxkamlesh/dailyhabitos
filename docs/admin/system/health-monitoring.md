# Health Monitoring

## Purpose

Provide system health status for monitoring, alerting, and operational awareness. The health endpoint is designed for:

- External uptime monitoring (UptimeRobot, Pingdom, etc.)
- Load balancer health checks
- Kubernetes liveness/readiness probes
- Admin dashboard status display

## Endpoint

**URL:** `GET /api/health`

**Authentication:** None required (public endpoint)

**Rate Limiting:** Standard API limits apply

## Response Structure

```json
{
  "status": "healthy",
  "timestamp": "2025-12-25T10:00:00Z",
  "response_time_ms": 45,
  "version": "1.0.0",
  "checks": [
    {
      "name": "environment",
      "status": "pass",
      "message": "All required env vars present"
    },
    {
      "name": "database",
      "status": "pass",
      "latency_ms": 25,
      "message": "Connected"
    },
    {
      "name": "auth",
      "status": "pass",
      "latency_ms": 50,
      "message": "Available"
    },
    {
      "name": "payments",
      "status": "pass",
      "message": "Configured"
    }
  ]
}
```

## Health Status Values

| Status | HTTP Code | Meaning |
|--------|-----------|---------|
| `healthy` | 200 | All checks pass |
| `degraded` | 200 | Some warnings, service operational |
| `unhealthy` | 503 | Critical failure, service impaired |

## Health Checks

### Environment Check

**What:** Validates required environment variables are present.

**Groups Checked:**
- `core` - SUPABASE_URL, SUPABASE_ANON_KEY, etc.

**Status:**
- `pass` - All required vars present
- `fail` - Missing critical configuration

### Database Check

**What:** Tests database connectivity and response time.

**Process:**
1. Execute simple query (`SELECT id FROM user LIMIT 1`)
2. Measure response time

**Status:**
- `pass` - Connected, latency < 1000ms
- `warn` - Connected, latency > 1000ms
- `fail` - Connection failed

### Auth Check

**What:** Verifies Supabase Auth service availability.

**Process:**
1. Call `supabase.auth.getSession()`
2. Measure response time

**Status:**
- `pass` - Available, latency < 2000ms
- `warn` - Available, latency > 2000ms
- `fail` - Service unavailable

### Payments Check

**What:** Validates payment configuration (non-blocking).

**Process:**
1. Check billing environment variables

**Status:**
- `pass` - Razorpay configured
- `warn` - Not configured (optional feature)

## HTTP Response Codes

| Scenario | Code | Body Status |
|----------|------|-------------|
| All checks pass | 200 | healthy |
| Some warnings | 200 | degraded |
| Any failure | 503 | unhealthy |

## Caching

**Cache-Control:** `no-store, max-age=0`

Health checks are never cached to ensure real-time status.

## Monitoring Integration

### UptimeRobot / Pingdom

Configure to:
- Check `GET /api/health`
- Alert on non-200 response
- Check interval: 1-5 minutes

### Load Balancer

Configure health check:
- Path: `/api/health`
- Expected: HTTP 200
- Timeout: 5 seconds
- Interval: 30 seconds
- Unhealthy threshold: 3 consecutive failures

### Kubernetes

```yaml
livenessProbe:
  httpGet:
    path: /api/health
    port: 3000
  initialDelaySeconds: 10
  periodSeconds: 30
  failureThreshold: 3

readinessProbe:
  httpGet:
    path: /api/health
    port: 3000
  initialDelaySeconds: 5
  periodSeconds: 10
  failureThreshold: 3
```

## Admin Dashboard Integration

The admin dashboard should display:

1. **Status Badge** - Green/Yellow/Red based on status
2. **Last Check Time** - When health was last verified
3. **Component Status** - Individual check results
4. **Response Time** - Overall health check latency

## Alerting Thresholds

| Condition | Alert Level |
|-----------|-------------|
| Status = unhealthy | Critical |
| Status = degraded for > 5 min | Warning |
| Database latency > 2000ms | Warning |
| Auth latency > 5000ms | Warning |
| Health check timeout | Critical |

## Error Handling

| Error | Cause | Response |
|-------|-------|----------|
| Partial check failure | One component down | 200/503 with failed check details |
| Total timeout | All checks slow | 504 Gateway Timeout |
| Internal error | Code exception | 500 with error message |

## Security Considerations

- Health endpoint is public (no auth required)
- Does not expose sensitive configuration
- Does not expose internal IPs or hostnames
- Rate limited to prevent abuse

## Open Questions

1. Should there be a separate "deep health" endpoint with more checks?
2. Should health checks include external service status (Razorpay, etc.)?
3. Should there be historical health data for trend analysis?
4. Should health status be pushed to external monitoring (vs. pull)?
5. Should there be a "maintenance mode" that returns 503 intentionally?
