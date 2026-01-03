# Rate Limiting

**Last Updated:** December 25, 2025  
**Status:** Implementation Required  
**Priority:** P0 - Critical Security Issue

## Overview

Rate limiting protects the application from abuse, DoS attacks, and resource exhaustion. Current implementation uses in-memory storage which is bypassed in serverless environments.

## Current State (Vulnerable)

### In-Memory Rate Limiting Problem
- Current implementation stores rate limit counters in memory
- Serverless functions (Vercel) spawn new instances per request
- Each instance has fresh memory = rate limits reset
- Attackers can bypass limits by triggering new instances

### Affected Endpoints
- All API routes under `/api/*`
- Authentication endpoints (login, signup)
- Payment endpoints (order creation, verification)
- Resource-intensive endpoints (analytics, exports)

## Target Architecture (Oracle Cloud)

### Redis-Based Rate Limiting
Moving to Oracle Cloud with Redis enables proper distributed rate limiting.

### Rate Limit Tiers

#### Authentication Endpoints
| Endpoint | Limit | Window | Penalty |
|----------|-------|--------|---------|
| POST /api/auth/login | 5 requests | 15 minutes | 1 hour block |
| POST /api/auth/signup | 3 requests | 1 hour | 24 hour block |
| POST /api/auth/reset-password | 3 requests | 1 hour | 24 hour block |

#### Payment Endpoints
| Endpoint | Limit | Window | Penalty |
|----------|-------|--------|---------|
| POST /api/billing/create-order | 10 requests | 1 hour | 1 hour block |
| POST /api/billing/verify | 20 requests | 1 hour | 1 hour block |

#### General API Endpoints
| Endpoint | Limit | Window | Penalty |
|----------|-------|--------|---------|
| GET /api/* | 100 requests | 1 minute | 5 minute block |
| POST /api/* | 50 requests | 1 minute | 5 minute block |
| PUT /api/* | 50 requests | 1 minute | 5 minute block |
| DELETE /api/* | 20 requests | 1 minute | 5 minute block |

#### Resource-Intensive Endpoints
| Endpoint | Limit | Window | Penalty |
|----------|-------|--------|---------|
| GET /api/analytics/* | 10 requests | 1 minute | 10 minute block |
| POST /api/export/* | 5 requests | 1 hour | 1 hour block |
| GET /api/leaderboard | 30 requests | 1 minute | 5 minute block |

## Implementation Strategy

### Redis Configuration
- Use Redis sorted sets for sliding window
- Store: `rate_limit:{user_id}:{endpoint}` keys
- TTL matches rate limit window
- Atomic increment operations

### Middleware Pattern
1. Extract user ID from session
2. Build rate limit key
3. Check current count in Redis
4. If exceeded, return 429 Too Many Requests
5. If allowed, increment counter and proceed

### Response Headers
Include rate limit info in responses:
- `X-RateLimit-Limit` - Maximum requests allowed
- `X-RateLimit-Remaining` - Requests remaining
- `X-RateLimit-Reset` - Unix timestamp when limit resets

### 429 Response Format
```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded. Try again in X seconds.",
  "retryAfter": 300
}
```

## Bypass Prevention

### IP-Based Fallback
- For unauthenticated requests, use IP address
- Combine with user ID when available
- Prevents abuse before login

### Fingerprinting
- Browser fingerprint as secondary identifier
- Prevents simple IP rotation attacks
- Not relied upon as primary method

### Distributed Attack Protection
- Global rate limits across all users
- Endpoint-specific global limits
- Circuit breaker for extreme load

## Monitoring

### Metrics to Track
- Rate limit hits per endpoint
- Block events per user/IP
- Average request rate trends
- Suspicious pattern detection

### Alerting Thresholds
- Single user > 80% of limit: Warning
- Single user blocked > 3 times/hour: Alert
- Global endpoint > 70% capacity: Warning
- Sudden spike in 429 responses: Alert

## Migration Plan

### Phase 1: Redis Setup
- Deploy Redis on Oracle VM
- Configure persistence and backups
- Test connection from application

### Phase 2: Middleware Implementation
- Create rate limiting middleware
- Implement Redis-based counters
- Add response headers

### Phase 3: Gradual Rollout
- Enable for auth endpoints first
- Monitor for false positives
- Expand to all endpoints
- Fine-tune limits based on usage

### Phase 4: Monitoring
- Set up Grafana dashboards
- Configure alerting rules
- Document incident response

## Security Considerations

### Redis Security
- Bind to localhost only
- Require authentication
- Use TLS for remote connections
- Regular security updates

### Rate Limit Evasion
- Monitor for distributed attacks
- Implement CAPTCHA for suspicious patterns
- Consider Cloudflare for DDoS protection

### Legitimate Use Cases
- Allow higher limits for premium users
- Whitelist internal services
- Provide API keys for integrations

## Related Documentation

- [[monitoring|Monitoring Setup]]
- [[docker-compose|Docker Configuration]]
- [[oracle-cloud|Oracle Cloud Setup]]
- [[../05-security/checklist|Security Checklist]]
- [[../05-security/vulnerabilities|Known Vulnerabilities]]

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025
