---
title: Security Documentation
description: Comprehensive security guidelines, threat model, authentication methods, and best practices for Daily Habit OS
document_type: security_guide
version: 2.0.0
last_updated: 2026-01-20
next_review: 2026-02-20
owner: Security Team
classification: internal
compliance:
  - PCI DSS (payment data)
  - GDPR (user data)
  - OWASP Top 10
security_level: high
threat_model: included
authentication_methods:
  - Supabase Auth (Cookie-based)
  - Bearer Token (API)
  - OAuth 2.0 (Google)
  - Two-Factor Authentication (TOTP)
encryption:
  - TLS 1.3 (in transit)
  - AES-256-GCM (2FA secrets)
  - SHA-256 (backup codes)
  - bcrypt (passwords via Supabase)
related_docs:
  - docs/SECURITY_AUDIT_CHECKLIST.md
  - docs/2FA_IMPLEMENTATION.md
  - docs/ENCRYPTION_KEY_SETUP.md
tags:
  - security
  - authentication
  - authorization
  - encryption
  - compliance
---

# Security Documentation

**Version:** 2.0.0  
**Last Updated:** 2026-01-20  
**Owner:** Security Team  
**Classification:** Internal

---

## Security Overview

Daily Habit OS implements defense-in-depth security with multiple layers:

1. **Frontend** - UI validation only, no business logic
2. **API Routes** - Authentication, authorization, rate limiting
3. **Service Layer** - Business logic validation
4. **Database** - Row Level Security (RLS) as final defense

---

## Authentication & Authorization

### Authentication Methods

| Method | Use Case | Implementation |
|--------|----------|----------------|
| **Supabase Auth (Cookie)** | Browser sessions | Default for web app |
| **Bearer Token** | API testing, mobile apps | Added 2026-01-19 |
| **API Keys** | External integrations | Admin-managed |
| **Cron Secret** | Scheduled jobs | Environment variable |

### Implementation

**File:** `src/lib/middleware/auth.ts`

```typescript
// Supports both cookie and Bearer token authentication
export async function validateAuth(request: NextRequest): Promise<AuthResult> {
  // 1. Check for Bearer token in Authorization header
  const bearerToken = extractBearerToken(request)
  
  // 2. Create appropriate Supabase client
  if (bearerToken) {
    // Use Bearer token authentication
    supabase = createClient(url, key, {
      global: { headers: { Authorization: `Bearer ${bearerToken}` } }
    })
  } else {
    // Use cookie-based authentication
    supabase = createServerClient(url, key, { cookies: {...} })
  }
  
  // 3. Validate user session
  const { data: { user }, error } = await supabase.auth.getUser(bearerToken)
  
  // 4. Return auth context
  return { success: true, context: { user, userId, isAdmin } }
}
```

### Admin Authorization

**File:** `src/lib/middleware/admin-auth.ts`

Admin access requires:
1. Valid authentication
2. Active admin role in `user_admin_role` table
3. Non-expired role (checks `expires_at`)

```sql
-- Admin role verification query
SELECT role_key 
FROM user_admin_role 
WHERE user_id = $1 
  AND (expires_at IS NULL OR expires_at > NOW())
```

---

## Row Level Security (RLS)

### RLS Policy Pattern

All tables have RLS enabled with policies following this pattern:

```sql
-- SELECT: Users can read their own data
CREATE POLICY "policy_<table>_select_own"
ON <table> FOR SELECT
USING (user_id = auth.uid());

-- INSERT: Users can create their own data
CREATE POLICY "policy_<table>_insert_own"
ON <table> FOR INSERT
WITH CHECK (user_id = auth.uid());

-- UPDATE: Users can update their own data
CREATE POLICY "policy_<table>_update_own"
ON <table> FOR UPDATE
USING (user_id = auth.uid());

-- DELETE: Users can delete their own data
CREATE POLICY "policy_<table>_delete_own"
ON <table> FOR DELETE
USING (user_id = auth.uid());
```

### Service Role Bypass

Service role key bypasses RLS for:
- Admin operations
- Cron jobs
- Cross-user queries (leaderboards)

**⚠️ CRITICAL:** Never expose service role key to client-side code.

### RLS Verification

Test RLS policies:

```sql
-- Set user context
SET request.jwt.claims = '{"sub": "user-uuid-here"}';

-- Test query (should only return user's data)
SELECT * FROM habits;
```

---

## Rate Limiting

### Implementation

**File:** `src/lib/middleware/rate-limit.ts`

**Algorithm:** Token bucket with database backing

**Limits:**

| Endpoint Type | Requests | Window | Bucket Size |
|---------------|----------|--------|-------------|
| Public | 100 | 15 min | 100 |
| Authenticated | 300 | 15 min | 300 |
| Admin | 1000 | 15 min | 1000 |
| Webhook | 50 | 1 min | 50 |

### Database Schema

```sql
CREATE TABLE rate_limit_bucket (
  identifier TEXT PRIMARY KEY,
  tokens INTEGER NOT NULL,
  last_refill TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Response Headers

```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1705680000
```

---

## Input Validation

### Validation Layers

1. **Client-side** - UX only, not security
2. **API Route** - Zod schema validation
3. **Service Layer** - Business logic validation
4. **Database** - Constraints and triggers

### Zod Schemas

**File:** `src/lib/validation.ts`

```typescript
import { z } from 'zod'

export const habitSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  frequency: z.enum(['daily', 'weekly', 'custom']),
  category: z.enum(['health', 'productivity', 'mindfulness', 'social', 'learning', 'other']),
  target_days: z.array(z.number().min(1).max(7)).min(1)
})
```

### SQL Injection Prevention

**✅ Safe:** Parameterized queries via Supabase client

```typescript
// Safe - uses parameterized query
const { data } = await supabase
  .from('habits')
  .select('*')
  .eq('user_id', userId)
```

**❌ Unsafe:** Raw SQL with string concatenation

```typescript
// NEVER DO THIS
const query = `SELECT * FROM habits WHERE user_id = '${userId}'`
```

---

## Payment Security

### Razorpay Integration

**Webhook Verification:**

```typescript
// File: src/app/api/billing/webhook/route.ts
import crypto from 'crypto'

function verifyWebhookSignature(body: string, signature: string): boolean {
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!)
    .update(body)
    .digest('hex')
  
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  )
}
```

### Idempotency

Payment operations use idempotency keys to prevent duplicate charges:

```typescript
// Store Razorpay order_id as idempotency key
const existingOrder = await supabase
  .from('payment_order')
  .select('*')
  .eq('razorpay_order_id', orderId)
  .single()

if (existingOrder) {
  return existingOrder // Return existing, don't create duplicate
}
```

### PCI Compliance

- **No card data storage** - Razorpay handles all card data
- **Tokenization** - Only store Razorpay payment IDs
- **HTTPS only** - All payment pages use HTTPS

---

## Secrets Management

### Environment Variables

**Storage:**
- **Development:** `.env.local` (gitignored)
- **Production:** Vercel environment variables

**Rotation Schedule:**

| Secret | Rotation Frequency | Priority |
|--------|-------------------|----------|
| `SUPABASE_SERVICE_ROLE_KEY` | On compromise | Critical |
| `RAZORPAY_KEY_SECRET` | Quarterly | High |
| `RAZORPAY_WEBHOOK_SECRET` | Quarterly | High |
| `CRON_SECRET` | Monthly | Medium |
| `VAPID_PRIVATE_KEY` | Annually | Medium |
| `RESEND_API_KEY` | On compromise | Medium |

### Secret Access Control

| Secret | Frontend | API Routes | Service Role |
|--------|----------|------------|--------------|
| `NEXT_PUBLIC_*` | ✅ | ✅ | ✅ |
| `SUPABASE_SERVICE_ROLE_KEY` | ❌ | ✅ | ✅ |
| `RAZORPAY_KEY_SECRET` | ❌ | ✅ | ✅ |
| `CRON_SECRET` | ❌ | ✅ | ✅ |

**Rule:** Never use service role key in client-side code.

---

## API Security

### CORS Configuration

**File:** `next.config.mjs`

```javascript
async headers() {
  return [
    {
      source: '/api/:path*',
      headers: [
        { key: 'Access-Control-Allow-Origin', value: process.env.NEXT_PUBLIC_APP_URL },
        { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PATCH,DELETE,OPTIONS' },
        { key: 'Access-Control-Allow-Headers', value: 'Content-Type,Authorization' }
      ]
    }
  ]
}
```

### CSRF Protection

- **SameSite cookies** - Prevents CSRF attacks
- **Origin validation** - Checks request origin
- **Token-based auth** - No session cookies for API

### Content Security Policy

**File:** `src/app/layout.tsx`

```typescript
export const metadata = {
  other: {
    'Content-Security-Policy': `
      default-src 'self';
      script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com;
      style-src 'self' 'unsafe-inline';
      img-src 'self' data: https:;
      font-src 'self' data:;
      connect-src 'self' https://*.supabase.co;
    `
  }
}
```

---

## Data Privacy

### GDPR Compliance

**User Rights:**
1. **Right to Access** - `/api/user/export` endpoint
2. **Right to Deletion** - `/api/user/delete` endpoint
3. **Right to Portability** - JSON export format
4. **Right to Rectification** - Profile update endpoints

**Data Retention:**
- **Active users:** Indefinite
- **Deleted accounts:** 30 days (soft delete)
- **Audit logs:** 90 days
- **API logs:** 30 days

### PII Handling

**Stored PII:**
- Email address (required for auth)
- Full name (optional)
- Avatar URL (optional)

**Not Stored:**
- Payment card details (handled by Razorpay)
- Social security numbers
- Government IDs

**Encryption:**
- **At rest:** Supabase default encryption
- **In transit:** TLS 1.3
- **Passwords:** Bcrypt via Supabase Auth

---

## Audit Logging

### API Request Logging

**Table:** `api_log`

```sql
CREATE TABLE api_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  endpoint TEXT NOT NULL,
  method TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  request_body JSONB,
  response_body JSONB,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Retention:** 30 days

### Audit Trail

**Table:** `audit_log`

```sql
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Retention:** 90 days

**Logged Actions:**
- User account changes
- Admin actions
- Payment transactions
- Subscription changes
- Data exports/deletions

---

## Security Checklist

### Pre-Deployment

- [ ] All environment variables set in production
- [ ] Service role key not exposed to client
- [ ] RLS policies enabled on all tables
- [ ] Rate limiting configured
- [ ] CORS properly configured
- [ ] CSP headers set
- [ ] HTTPS enforced
- [ ] Webhook signatures verified
- [ ] Input validation on all endpoints
- [ ] Error messages don't leak sensitive data

### Post-Deployment

- [ ] Monitor rate limit violations
- [ ] Review audit logs weekly
- [ ] Rotate secrets per schedule
- [ ] Test RLS policies monthly
- [ ] Review API logs for anomalies
- [ ] Update dependencies monthly
- [ ] Security scan with `npm audit`

---

## Incident Response

### Security Incident Procedure

1. **Detect** - Monitor logs, alerts, user reports
2. **Contain** - Disable compromised accounts/keys
3. **Investigate** - Review audit logs, identify scope
4. **Remediate** - Patch vulnerability, rotate secrets
5. **Notify** - Inform affected users if required
6. **Document** - Record incident details and lessons

### Emergency Contacts

- **Security Lead:** support@dailyhabitos.online
- **Supabase Support:** https://supabase.com/support
- **Razorpay Support:** https://razorpay.com/support

### Secret Rotation Procedure

**If service role key is compromised:**

1. Generate new key in Supabase dashboard
2. Update `SUPABASE_SERVICE_ROLE_KEY` in Vercel
3. Redeploy application
4. Revoke old key in Supabase
5. Monitor for unauthorized access

---

## Security Testing

### Manual Testing

```bash
# Test rate limiting
for i in {1..150}; do
  curl -X GET https://dailyhabitos.online/api/health
done

# Test authentication
curl -X GET https://dailyhabitos.online/api/auth/me
# Should return 401

curl -X GET https://dailyhabitos.online/api/auth/me \
  -H "Authorization: Bearer <invalid_token>"
# Should return 401

# Test RLS
# Login as user A, try to access user B's data
# Should return empty or 403
```

### Automated Testing

```bash
# Run security audit
npm audit

# Check for outdated dependencies
npm outdated

# TypeScript strict mode
npm run type-check
```

---

## Threat Model

### Identified Threats

| Threat | Likelihood | Impact | Mitigation |
|--------|-----------|--------|------------|
| **SQL Injection** | Low | Critical | Parameterized queries, RLS |
| **XSS** | Medium | High | CSP, input sanitization |
| **CSRF** | Low | Medium | SameSite cookies, origin validation |
| **Brute Force** | Medium | Medium | Rate limiting, account lockout |
| **Data Breach** | Low | Critical | Encryption, RLS, audit logs |
| **API Abuse** | High | Low | Rate limiting, API keys |
| **Payment Fraud** | Low | High | Webhook verification, idempotency |

### Attack Vectors

1. **Compromised User Account**
   - Mitigation: 2FA (planned), session timeout, suspicious activity detection

2. **Compromised Admin Account**
   - Mitigation: Admin role expiration, audit logging, IP whitelist (planned)

3. **Compromised Service Role Key**
   - Mitigation: Key rotation, access logging, environment isolation

4. **DDoS Attack**
   - Mitigation: Vercel DDoS protection, rate limiting, CDN caching

---

## Compliance

### Standards

- **OWASP Top 10** - Addressed in design
- **GDPR** - User data rights implemented
- **PCI DSS** - No card data stored (Razorpay handles)

### Regular Reviews

- **Security audit:** Quarterly
- **Dependency updates:** Monthly
- **Penetration testing:** Annually (planned)
- **Code review:** Every PR

---

## References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Supabase Security](https://supabase.com/docs/guides/platform/security)
- [Next.js Security](https://nextjs.org/docs/app/building-your-application/configuring/security-headers)
- [Razorpay Security](https://razorpay.com/docs/security/)

---

## Changelog

| Date | Change | Author |
|------|--------|--------|
| 2026-01-19 | Added Bearer token authentication security notes | Kiro |
| 2026-01-19 | Initial security documentation | Kiro |
