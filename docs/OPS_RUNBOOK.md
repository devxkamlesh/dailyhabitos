# Operations Runbook

**Project:** Daily Habit OS  
**Last Updated:** 2026-01-19  
**Audience:** DevOps, SRE, On-Call Engineers

---

## Quick Reference

### Health Checks
```bash
# Health check (basic)
curl https://dailyhabitos.online/api/health

# Readiness check (detailed)
curl https://dailyhabitos.online/api/ready
```

### Emergency Contacts
- **Supabase:** support@supabase.io
- **Vercel:** support@vercel.com
- **Razorpay:** support@razorpay.com
- **Sentry:** support@sentry.io

### Critical URLs
- **Production:** https://dailyhabitos.online
- **Vercel Dashboard:** https://vercel.com/dashboard
- **Supabase Dashboard:** https://supabase.com/dashboard
- **Sentry Dashboard:** https://sentry.io
- **Razorpay Dashboard:** https://dashboard.razorpay.com

---

## System Architecture

### Components
1. **Frontend:** Next.js 16 (React 19) on Vercel
2. **Database:** Supabase (PostgreSQL)
3. **Authentication:** Supabase Auth + Custom 2FA
4. **Payments:** Razorpay
5. **Monitoring:** Sentry
6. **CDN:** Vercel Edge Network

### Data Flow
```
User → Vercel Edge → Next.js App → Supabase → PostgreSQL
                                  → Razorpay (payments)
                                  → Sentry (errors)
```

---

## Monitoring

### Health Endpoints

#### `/api/health` - Basic Health Check
**Purpose:** Quick health status  
**Response Time:** <100ms  
**Use:** Load balancer health checks

**Healthy Response (200):**
```json
{
  "status": "healthy",
  "timestamp": "2026-01-19T10:00:00Z",
  "version": "abc1234",
  "checks": {
    "database": "up",
    "environment": "ok"
  },
  "uptime": 3600
}
```

**Unhealthy Response (503):**
```json
{
  "status": "unhealthy",
  "checks": {
    "database": "down",
    "environment": "ok"
  }
}
```

#### `/api/ready` - Readiness Check
**Purpose:** Detailed readiness status  
**Response Time:** <500ms  
**Use:** Deployment verification

**Ready Response (200):**
```json
{
  "ready": true,
  "timestamp": "2026-01-19T10:00:00Z",
  "version": "abc1234",
  "environment": "production",
  "checks": {
    "database": {
      "status": "ready",
      "latency": 45
    },
    "environment": {
      "status": "ready"
    },
    "services": {
      "supabase": "ready",
      "razorpay": "ready"
    }
  },
  "totalLatency": 120
}
```

### Sentry Monitoring

**Dashboard:** https://sentry.io/organizations/your-org/projects/daily-habit-os/

**Key Metrics:**
- Error rate
- Performance (API response times)
- Session replay
- Release tracking

**Alerts Configured:**
- Payment failures (real-time)
- Admin access denied (real-time)
- Security events (real-time)
- Database errors (real-time)
- Rate limit spikes (hourly)

---

## Common Issues

### Issue 1: Database Connection Errors

**Symptoms:**
- `/api/health` returns 503
- Errors in Sentry: "Failed to connect to database"
- Users cannot login or load data

**Diagnosis:**
```bash
# Check health endpoint
curl https://dailyhabitos.online/api/health

# Check Supabase status
curl https://status.supabase.com/api/v2/status.json

# Check database from Supabase dashboard
# Dashboard → Project → Database → Query Editor
SELECT 1;
```

**Resolution:**
1. Check Supabase status page
2. Verify connection pooling limits
3. Check for long-running queries
4. Restart Supabase connection (if needed)
5. Contact Supabase support if persistent

**Prevention:**
- Monitor connection pool usage
- Set up alerts for connection errors
- Regular database maintenance

---

### Issue 2: Payment Webhook Failures

**Symptoms:**
- Sentry alert: "Payment Failure"
- Orders stuck in "pending" status
- Users report payment deducted but subscription not activated

**Diagnosis:**
```bash
# Check recent webhook logs
# Supabase Dashboard → Database → api_log table
SELECT * FROM api_log 
WHERE endpoint = '/api/billing/webhook' 
ORDER BY created_at DESC 
LIMIT 10;

# Check payment transactions
SELECT * FROM payment_transaction 
WHERE created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC;
```

**Resolution:**
1. Check Sentry for webhook error details
2. Verify webhook signature secret matches Razorpay
3. Check if webhook URL is accessible
4. Manually verify payment in Razorpay dashboard
5. Manually activate subscription if payment confirmed:
```sql
-- Get order details
SELECT * FROM payment_order WHERE razorpay_order_id = 'order_xxx';

-- Manually activate subscription (if payment confirmed)
UPDATE user_subscription 
SET status = 'active', 
    activated_at = NOW()
WHERE user_id = 'user_id_here' 
  AND plan_id = 'plan_id_here';
```

**Prevention:**
- Monitor webhook success rate
- Set up Razorpay webhook retry
- Alert on webhook failures

---

### Issue 3: High Error Rate After Deployment

**Symptoms:**
- Sentry alert: "Error rate spike"
- Multiple errors in new release
- Users reporting issues

**Diagnosis:**
```bash
# Check Sentry release
# Sentry → Releases → Latest

# Check Vercel deployment logs
# Vercel Dashboard → Deployments → Latest → Logs

# Check health endpoint
curl https://dailyhabitos.online/api/health
```

**Resolution:**
1. Review errors in Sentry for new release
2. Check if errors are critical or minor
3. If critical, rollback deployment:
```bash
# Rollback to previous deployment
vercel rollback <previous-deployment-url>
```
4. Fix issues in code
5. Redeploy with fix

**Prevention:**
- Run tests before deployment
- Use staging environment
- Gradual rollout (canary deployment)
- Monitor error rate after deployment

---

### Issue 4: Admin Cannot Access Dashboard

**Symptoms:**
- Admin gets "2FA_REQUIRED" error
- Admin gets "IP not authorized" error
- Admin gets "Admin access required" error

**Diagnosis:**
```bash
# Check admin role
# Supabase Dashboard → Database → Query Editor
SELECT * FROM user_admin_role WHERE user_id = 'user_id_here';

# Check 2FA status
SELECT * FROM user_two_factor WHERE user_id = 'user_id_here';

# Check audit log
SELECT * FROM audit_log 
WHERE actor_id = 'user_id_here' 
  AND action = 'admin_auth_attempt'
ORDER BY created_at DESC 
LIMIT 10;
```

**Resolution:**

**Case 1: 2FA Required**
- Admin needs to setup 2FA
- Direct admin to `/settings/security/2fa/setup`
- Verify 2FA is enabled after setup

**Case 2: IP Not Authorized**
- Check admin's IP address
- Add IP to allowlist:
```bash
# Vercel Dashboard → Environment Variables
# Update ADMIN_IP_ALLOWLIST
# Add: existing_ips,new_ip_address
```
- Redeploy

**Case 3: No Admin Role**
- Grant admin role:
```sql
INSERT INTO user_admin_role (user_id, role_key, granted_by)
VALUES ('user_id_here', 'admin', 'super_admin_id_here');
```

**Prevention:**
- Document admin onboarding process
- Maintain list of admin IPs
- Regular audit of admin roles

---

### Issue 5: Rate Limiting Issues

**Symptoms:**
- Users getting 429 errors
- Sentry alert: "Rate Limit Exceeded"
- Legitimate users blocked

**Diagnosis:**
```bash
# Check rate limit logs
# Supabase Dashboard → Database → api_log table
SELECT identifier, COUNT(*) as attempts
FROM api_log
WHERE created_at > NOW() - INTERVAL '1 minute'
  AND status_code = 429
GROUP BY identifier
ORDER BY attempts DESC;
```

**Resolution:**
1. Identify if it's attack or legitimate traffic
2. If attack, block IP at Vercel level
3. If legitimate, temporarily increase rate limits:
```typescript
// Update src/lib/middleware/rate-limit.ts
// Increase limits for specific tier
```
4. Redeploy

**Prevention:**
- Monitor rate limit metrics
- Adjust limits based on usage patterns
- Use Vercel DDoS protection

---

## Deployment Procedures

### Standard Deployment

```bash
# 1. Run tests locally
npm run test:all

# 2. Verify security
npm run verify:security

# 3. Build locally
npm run build

# 4. Push to main branch
git push origin main

# 5. Vercel auto-deploys

# 6. Monitor deployment
# Vercel Dashboard → Deployments → Latest

# 7. Verify health
curl https://dailyhabitos.online/api/health

# 8. Monitor Sentry for errors
# Sentry Dashboard → Issues
```

### Emergency Rollback

```bash
# 1. Get previous deployment URL
# Vercel Dashboard → Deployments → Previous

# 2. Rollback
vercel rollback <previous-deployment-url>

# 3. Verify health
curl https://dailyhabitos.online/api/health

# 4. Notify team
# Post in #engineering channel
```

### Database Migration

```bash
# 1. Backup database
# Supabase Dashboard → Database → Backups → Create Backup

# 2. Test migration locally
# Run migration on local Supabase instance

# 3. Apply migration to production
# Supabase Dashboard → Database → Migrations → Run

# 4. Verify migration
# Check tables and data

# 5. Monitor for errors
# Sentry Dashboard → Issues
```

---

## Backup & Recovery

### Database Backups

**Automatic Backups:**
- Supabase performs daily backups
- Retention: 7 days (free tier), 30 days (pro tier)
- Location: Supabase managed

**Manual Backup:**
```bash
# Supabase Dashboard → Database → Backups → Create Backup
```

### Restore Procedure

**From Supabase Backup:**
1. Supabase Dashboard → Database → Backups
2. Select backup to restore
3. Click "Restore"
4. Confirm restoration
5. Wait for completion (5-30 minutes)
6. Verify data integrity

**From SQL Dump:**
```bash
# 1. Download backup
# Supabase Dashboard → Database → Backups → Download

# 2. Restore
psql $DATABASE_URL < backup.sql

# 3. Verify
psql $DATABASE_URL -c "SELECT COUNT(*) FROM user;"
```

### Recovery Time Objectives (RTO/RPO)

- **RTO (Recovery Time Objective):** 1 hour
- **RPO (Recovery Point Objective):** 24 hours (daily backups)

---

## Security Incidents

### Suspected Breach

**Immediate Actions:**
1. Rotate all secrets:
   - Supabase service role key
   - Razorpay keys
   - 2FA encryption key
   - Sentry auth token
2. Force logout all users
3. Enable IP allowlist for admins
4. Review audit logs
5. Contact security team

**Investigation:**
```sql
-- Check recent admin access
SELECT * FROM audit_log 
WHERE action = 'admin_auth_attempt'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- Check failed login attempts
SELECT * FROM user_two_factor_log
WHERE success = false
  AND created_at > NOW() - INTERVAL '24 hours'
GROUP BY user_id
HAVING COUNT(*) > 10;

-- Check payment anomalies
SELECT * FROM payment_transaction
WHERE created_at > NOW() - INTERVAL '24 hours'
  AND status = 'failed'
ORDER BY created_at DESC;
```

### Brute Force Attack

**Detection:**
- Sentry alert: "Rate Limit Exceeded"
- Multiple failed login attempts from same IP

**Response:**
1. Block IP at Vercel level
2. Increase rate limits temporarily
3. Monitor for continued attacks
4. Contact Vercel support if DDoS

---

## Performance Optimization

### Slow API Responses

**Diagnosis:**
```bash
# Check Sentry performance
# Sentry → Performance → Transactions

# Check database slow queries
# Supabase Dashboard → Database → Query Performance
```

**Resolution:**
1. Identify slow queries
2. Add missing indexes
3. Optimize query logic
4. Add caching (if needed)
5. Monitor improvement

### High Database Load

**Diagnosis:**
```bash
# Check connection pool
# Supabase Dashboard → Database → Connection Pooling

# Check active queries
SELECT * FROM pg_stat_activity 
WHERE state = 'active';
```

**Resolution:**
1. Kill long-running queries (if safe)
2. Increase connection pool size
3. Optimize queries
4. Add read replicas (if needed)

---

## Maintenance Windows

### Scheduled Maintenance

**Procedure:**
1. Announce maintenance 24 hours in advance
2. Create maintenance banner on site
3. Perform maintenance during low-traffic hours (2-4 AM UTC)
4. Monitor health endpoints during maintenance
5. Verify functionality after maintenance
6. Remove maintenance banner

**Rollback Plan:**
- Keep previous deployment ready
- Have database backup ready
- Monitor error rate closely

---

## Runbook Maintenance

**Update Frequency:** Monthly or after major changes

**Review Checklist:**
- [ ] Health endpoints still accurate
- [ ] Contact information current
- [ ] Procedures tested and working
- [ ] New issues documented
- [ ] Recovery procedures verified

---

**Last Reviewed:** 2026-01-19  
**Next Review:** 2026-02-19  
**Owner:** DevOps Team
