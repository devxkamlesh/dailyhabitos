# Sentry Setup Guide

**Purpose:** Error tracking, performance monitoring, and alerting for production  
**Status:** ✅ Configuration Complete | ⚠️ Account Setup Required  
**Last Updated:** 2026-01-19

---

## Why Sentry?

Sentry provides:
- **Error Tracking** - Catch and debug production errors
- **Performance Monitoring** - Identify slow API routes and pages
- **Session Replay** - See what users experienced before errors
- **Alerts** - Get notified of critical issues immediately
- **Release Tracking** - Track errors by deployment

---

## Setup Steps

### 1. Create Sentry Account

1. Go to [sentry.io](https://sentry.io)
2. Sign up (free tier available)
3. Create new project:
   - **Platform:** Next.js
   - **Project Name:** daily-habit-os
   - **Alert Frequency:** Real-time

### 2. Get DSN

After creating project:
1. Go to **Settings** → **Projects** → **daily-habit-os**
2. Click **Client Keys (DSN)**
3. Copy the DSN (looks like: `https://abc123@o123.ingest.sentry.io/456`)

### 3. Get Auth Token

For source maps and releases:
1. Go to **Settings** → **Account** → **API** → **Auth Tokens**
2. Click **Create New Token**
3. **Scopes:** Select:
   - `project:read`
   - `project:releases`
   - `org:read`
4. Copy the token

### 4. Configure Environment Variables

#### Local Development (.env.local)
```bash
# Sentry
NEXT_PUBLIC_SENTRY_DSN=https://your-dsn@sentry.io/your-project-id
SENTRY_ORG=your-org-name
SENTRY_PROJECT=daily-habit-os
SENTRY_AUTH_TOKEN=your-auth-token
```

#### Vercel Production
1. Go to Vercel Dashboard → Project → Settings → Environment Variables
2. Add variables:
   - `NEXT_PUBLIC_SENTRY_DSN` (Production)
   - `SENTRY_ORG` (Production)
   - `SENTRY_PROJECT` (Production)
   - `SENTRY_AUTH_TOKEN` (Production, Sensitive)

### 5. Install Dependencies

```bash
npm install
```

The `@sentry/nextjs` package is already in `package.json`.

### 6. Verify Setup

Run the security verification script:
```bash
npm run verify:security
```

Should show:
```
✅ NEXT_PUBLIC_SENTRY_DSN: Set
```

---

## Configuration Files

### Created Files

1. **sentry.client.config.ts** - Browser error tracking
2. **sentry.server.config.ts** - Server/API error tracking
3. **sentry.edge.config.ts** - Edge runtime error tracking
4. **src/lib/utils/sentry.ts** - Helper functions

### Features Configured

#### Client (Browser)
- Error tracking
- Performance monitoring (10% sample rate)
- Session replay (10% of sessions, 100% with errors)
- Filters browser extension errors
- Filters network errors

#### Server (API Routes)
- Error tracking
- Performance monitoring (10% sample rate)
- Sanitizes sensitive headers (Authorization, Cookie, X-API-Key)
- Sanitizes query parameters (token, key, secret)
- Filters expected errors (Unauthorized, Rate Limit)

#### Edge (Middleware)
- Error tracking
- Performance monitoring (5% sample rate)
- Lightweight configuration for edge runtime

---

## Usage

### Automatic Error Capture

Errors are automatically captured:
```typescript
// This error will be sent to Sentry
throw new Error('Something went wrong')
```

### Manual Error Capture

```typescript
import { captureException, captureMessage } from '@/lib/utils/sentry'

// Capture exception with context
try {
  await riskyOperation()
} catch (error) {
  captureException(error as Error, {
    operation: 'riskyOperation',
    userId: user.id,
  })
}

// Capture message
captureMessage('User completed onboarding', 'info', {
  userId: user.id,
  plan: 'premium',
})
```

### Set User Context

```typescript
import { setUser } from '@/lib/utils/sentry'

// After login
setUser({
  id: user.id,
  email: user.email,
  username: user.username,
})

// After logout
setUser(null)
```

### Add Breadcrumbs

```typescript
import { addBreadcrumb } from '@/lib/utils/sentry'

addBreadcrumb('User clicked checkout', 'user-action', {
  plan: 'premium',
  amount: 999,
})
```

### Specialized Capture Functions

```typescript
import {
  capturePaymentFailure,
  capture2FAFailure,
  captureAdminAccessAttempt,
  captureRateLimitExceeded,
  captureWebhookFailure,
  captureDatabaseError,
  captureSecurityEvent,
} from '@/lib/utils/sentry'

// Payment failure
capturePaymentFailure(orderId, amount, 'Card declined', {
  userId: user.id,
  paymentMethod: 'card',
})

// 2FA failure
capture2FAFailure(userId, 'validate', 'Invalid code', {
  ipAddress: req.ip,
})

// Admin access denied
captureAdminAccessAttempt(userId, false, 'No 2FA', {
  role: 'admin',
})

// Rate limit exceeded
captureRateLimitExceeded(userId, 'auth', '/api/auth/login', {
  attempts: 25,
})

// Webhook failure
captureWebhookFailure('razorpay', 'Invalid signature', {
  orderId: order.id,
})

// Database error
captureDatabaseError('insert', 'user_subscription', error, {
  userId: user.id,
})

// Security event
captureSecurityEvent('Brute Force Attempt', 'high', {
  userId: user.id,
  ipAddress: req.ip,
  attempts: 50,
})
```

---

## Alerts Configuration

### Recommended Alerts

#### 1. Payment Failures
- **Condition:** Error contains "Payment Failure"
- **Frequency:** Real-time
- **Notification:** Email + Slack
- **Priority:** High

#### 2. Admin Access Denied
- **Condition:** Message contains "Admin Access Denied"
- **Frequency:** Real-time
- **Notification:** Email + Slack
- **Priority:** Medium

#### 3. Security Events
- **Condition:** Message contains "Security Event"
- **Frequency:** Real-time
- **Notification:** Email + Slack + PagerDuty
- **Priority:** Critical

#### 4. Database Errors
- **Condition:** Error contains "database" or "Supabase"
- **Frequency:** Real-time
- **Notification:** Email + Slack
- **Priority:** High

#### 5. Rate Limit Exceeded (Spike)
- **Condition:** >100 "Rate Limit Exceeded" in 5 minutes
- **Frequency:** Once per hour
- **Notification:** Email
- **Priority:** Medium

### Setup Alerts

1. Go to **Alerts** → **Create Alert**
2. Choose **Issues**
3. Set conditions (see above)
4. Configure notifications:
   - Email: your-team@example.com
   - Slack: #alerts channel
   - PagerDuty: For critical alerts

---

## Performance Monitoring

### Configured Transactions

Sentry automatically tracks:
- Page loads
- API route performance
- Database queries (via Supabase integration)
- External API calls

### Custom Transactions

```typescript
import { startTransaction } from '@/lib/utils/sentry'

const transaction = startTransaction('process-payment', 'payment')

try {
  // Your code here
  await processPayment()
  transaction?.setStatus('ok')
} catch (error) {
  transaction?.setStatus('internal_error')
  throw error
} finally {
  transaction?.finish()
}
```

### Performance Thresholds

Set up alerts for slow operations:
- **API Routes:** >2 seconds
- **Database Queries:** >500ms
- **Page Loads:** >3 seconds

---

## Session Replay

### What Gets Recorded
- User interactions (clicks, scrolls, inputs)
- Network requests
- Console logs
- DOM changes

### Privacy
- All text is masked by default
- All media is blocked by default
- No sensitive data captured

### Viewing Replays
1. Go to **Issues** → Click on error
2. Click **Replays** tab
3. Watch what user did before error

---

## Release Tracking

### Automatic Release Tracking

Sentry automatically tracks releases using:
- Git commit SHA (from Vercel)
- Environment (production, staging)

### View Releases
1. Go to **Releases**
2. See errors by deployment
3. Compare error rates between releases

### Rollback Detection

If error rate spikes after deployment:
1. Sentry will alert you
2. Review new errors in release
3. Rollback if needed: `vercel rollback`

---

## Troubleshooting

### Issue: No errors appearing in Sentry

**Causes:**
- DSN not set
- Development mode (errors not sent)
- Errors filtered out

**Solutions:**
```bash
# Check DSN
echo $NEXT_PUBLIC_SENTRY_DSN

# Test in production mode
NODE_ENV=production npm run build
NODE_ENV=production npm start

# Trigger test error
# Add to any page: throw new Error('Test Sentry')
```

### Issue: Too many errors

**Causes:**
- Not filtering expected errors
- Browser extension errors
- Network errors

**Solutions:**
- Update `ignoreErrors` in sentry configs
- Add `beforeSend` filters
- Adjust sample rates

### Issue: Source maps not uploading

**Causes:**
- Missing `SENTRY_AUTH_TOKEN`
- Wrong org/project name
- Build errors

**Solutions:**
```bash
# Verify token
echo $SENTRY_AUTH_TOKEN

# Check org/project
echo $SENTRY_ORG
echo $SENTRY_PROJECT

# Manual upload
npx @sentry/cli sourcemaps upload --org=$SENTRY_ORG --project=$SENTRY_PROJECT .next
```

---

## Best Practices

### ✅ Do
- Set user context after login
- Add breadcrumbs for important actions
- Use specialized capture functions
- Configure alerts for critical errors
- Review errors daily
- Set up Slack integration
- Use session replay for debugging

### ❌ Don't
- Send errors in development
- Capture expected errors (validation, auth)
- Send sensitive data (passwords, tokens)
- Ignore error rate spikes
- Let errors pile up without review
- Disable Sentry in production

---

## Integration with Other Tools

### Slack
1. Go to **Settings** → **Integrations** → **Slack**
2. Click **Add to Slack**
3. Choose channel: #alerts
4. Configure alert rules

### PagerDuty (for critical alerts)
1. Go to **Settings** → **Integrations** → **PagerDuty**
2. Enter PagerDuty integration key
3. Configure escalation policy

### Jira (for issue tracking)
1. Go to **Settings** → **Integrations** → **Jira**
2. Connect Jira account
3. Auto-create tickets for errors

---

## Monitoring Checklist

Before going to production:

- [ ] Sentry account created
- [ ] DSN configured in Vercel
- [ ] Auth token configured
- [ ] Test error sent successfully
- [ ] Alerts configured (payment, security, database)
- [ ] Slack integration set up
- [ ] Team members added to Sentry project
- [ ] Performance thresholds configured
- [ ] Session replay tested
- [ ] Release tracking verified

---

## Cost Estimation

### Free Tier
- 5,000 errors/month
- 10,000 performance transactions/month
- 50 session replays/month
- 1 team member

### Team Plan ($26/month)
- 50,000 errors/month
- 100,000 performance transactions/month
- 500 session replays/month
- Unlimited team members

### Recommendation
Start with **Free Tier**, upgrade if needed.

---

## Support

### Sentry Support
- Docs: https://docs.sentry.io
- Community: https://forum.sentry.io
- Email: support@sentry.io

### Internal Support
- Check `docs/SENTRY_SETUP.md` (this file)
- Review error patterns in Sentry dashboard
- Ask team in #engineering channel

---

**Next Steps:**
1. Create Sentry account
2. Get DSN and auth token
3. Add to Vercel environment variables
4. Deploy and test
5. Configure alerts
6. Set up Slack integration
