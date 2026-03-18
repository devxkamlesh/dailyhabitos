# Subscription Lifecycle Management

## Overview

This document explains how subscriptions are managed throughout their lifecycle, including expiry, renewals, notifications, and automatic downgrades.

## Subscription States

### Active Subscription
- **Status**: `active`
- **Expires At**: Future date (30 days for monthly, 365 days for yearly)
- **Features**: Full access to plan features
- **Auto-renew**: Enabled by default

### Expired Subscription
- **Status**: `expired`
- **Expires At**: Past date
- **Features**: Automatically downgraded to Free plan
- **Action**: User needs to renew

### Cancelled Subscription
- **Status**: `cancelled`
- **Expires At**: Original expiry date (still has access until then)
- **Features**: Full access until expiry, then downgraded to Free
- **Auto-renew**: Disabled

## Automatic Processes

### 1. Subscription Expiry Check (Daily at 1 AM UTC)

**Cron Job**: `/api/cron/process-subscriptions`

**What it does**:
1. Finds all active subscriptions with `expires_at < now()`
2. Updates status to `expired`
3. Sends expiration notification to user
4. User is automatically downgraded to Free plan on next login

**Code Location**: `src/app/api/cron/process-subscriptions/route.ts`

**Notifications Sent**:
- Push notification (if enabled)
- In-app notification
- Email notification (optional)

### 2. Expiry Reminders (Daily at 1 AM UTC)

**Cron Job**: `/api/cron/plan-expiry-notifications`

**Reminder Schedule**:
- **7 days before**: "Your plan expires in 7 days"
- **3 days before**: "Your plan expires in 3 days"
- **1 day before**: "Your plan expires tomorrow"
- **On expiry day**: "Your plan expires today"

**Code Location**: `src/app/api/cron/plan-expiry-notifications/route.ts`

### 3. Automatic Downgrade to Free

**When**: User accesses the app after subscription expires

**Process**:
1. `getUserPlan()` checks if `expires_at < now()`
2. If expired, calls `downgradeToPlan(userId, 'free')`
3. Updates subscription:
   - `plan_key` → `'free'`
   - `status` → `'active'`
   - `expires_at` → `null` (free plan never expires)
4. User continues with Free plan features

**Code Location**: `src/lib/services/billing-service.ts`

## Subscription Flow

### New Subscription Purchase

```
1. User selects plan (Pro/Premium) and billing cycle (monthly/yearly)
2. Optional: Apply coupon code
3. Create Razorpay order → POST /api/billing/create-order
4. User completes payment
5. Verify payment → POST /api/billing/verify
6. Activate subscription:
   - Set plan_key (pro/premium)
   - Set status = 'active'
   - Set expires_at = now() + duration
   - Award plan badge
7. User gets full access immediately
```

### Subscription Renewal

```
1. User clicks "Renew" before or after expiry
2. Same flow as new purchase
3. If expired, status changes from 'expired' to 'active'
4. New expires_at is set
5. Full access restored
```

### Subscription Cancellation

```
1. User clicks "Cancel Subscription"
2. Update subscription:
   - status = 'cancelled'
   - cancelled_at = now()
   - auto_renew = false
   - expires_at remains unchanged
3. User keeps access until expires_at
4. After expires_at, automatically downgraded to Free
```

## Database Schema

### user_subscription table

```sql
CREATE TABLE user_subscription (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  plan_key VARCHAR(50) NOT NULL,  -- 'free', 'pro', 'premium'
  status VARCHAR(20) NOT NULL,     -- 'active', 'expired', 'cancelled'
  billing_cycle VARCHAR(20),       -- 'monthly', 'yearly'
  price_paid INTEGER,
  started_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ,          -- NULL for free plan
  cancelled_at TIMESTAMPTZ,
  payment_provider VARCHAR(50),
  auto_renew BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## API Endpoints

### Check Current Plan
```
GET /api/billing/plan
```

**Response**:
```json
{
  "success": true,
  "data": {
    "plan": "pro",
    "status": "active",
    "expires_at": "2026-02-23T12:00:00Z",
    "cancelled_at": null,
    "payment_provider": "razorpay"
  }
}
```

### Create Order (Purchase/Renew)
```
POST /api/billing/create-order
```

**Request**:
```json
{
  "plan": "pro",
  "durationMonths": 12,
  "couponCode": "SAVE20"
}
```

### Verify Payment
```
POST /api/billing/verify
```

**Request**:
```json
{
  "orderId": "order_...",
  "paymentId": "pay_...",
  "signature": "..."
}
```

### Cancel Subscription
```
POST /api/billing/cancel
```

**Response**:
```json
{
  "success": true,
  "message": "Subscription cancelled. You'll have access until Feb 23, 2026"
}
```

## Cron Job Configuration

### Vercel Cron (Recommended)

Add to `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/cron/process-subscriptions",
      "schedule": "0 1 * * *"
    },
    {
      "path": "/api/cron/plan-expiry-notifications",
      "schedule": "0 1 * * *"
    }
  ]
}
```

### Supabase pg_cron (Alternative)

```sql
-- Enable extension
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule job
SELECT cron.schedule(
  'process-subscriptions',
  '0 1 * * *',
  $$
  SELECT net.http_post(
    url := 'https://dailyhabitos.online/api/cron/process-subscriptions',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer YOUR_CRON_SECRET"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
```

## Testing Checklist

### Subscription Purchase
- [ ] Can purchase Pro plan (monthly)
- [ ] Can purchase Pro plan (yearly)
- [ ] Can purchase Premium plan (monthly)
- [ ] Can purchase Premium plan (yearly)
- [ ] Coupon applies correctly
- [ ] Plan badge is awarded
- [ ] expires_at is set correctly (30 days or 365 days)

### Subscription Expiry
- [ ] Cron job finds expired subscriptions
- [ ] Status updated to 'expired'
- [ ] Expiry notification sent
- [ ] User downgraded to Free on next login
- [ ] Free plan features work correctly

### Expiry Reminders
- [ ] 7-day reminder sent
- [ ] 3-day reminder sent
- [ ] 1-day reminder sent
- [ ] Same-day reminder sent
- [ ] No duplicate reminders sent

### Subscription Cancellation
- [ ] Can cancel active subscription
- [ ] Status changed to 'cancelled'
- [ ] cancelled_at timestamp set
- [ ] User keeps access until expires_at
- [ ] Auto-downgrade to Free after expires_at

### Subscription Renewal
- [ ] Can renew before expiry
- [ ] Can renew after expiry
- [ ] expires_at extended correctly
- [ ] Status changed from 'expired' to 'active'
- [ ] Full access restored immediately

## Monitoring

### Key Metrics to Track

1. **Subscription Churn Rate**
   - Track cancelled subscriptions
   - Monitor expired subscriptions not renewed

2. **Renewal Rate**
   - Track renewals within 7 days of expiry
   - Track late renewals (after expiry)

3. **Notification Delivery**
   - Track expiry reminder delivery rate
   - Track expiry notification delivery rate

4. **Cron Job Health**
   - Monitor cron job execution
   - Track errors in subscription processing

### Admin Dashboard

View subscription metrics at:
- `/admin/subscriptions` - All subscriptions
- `/admin/analytics` - Subscription analytics
- `/admin/cron-jobs` - Cron job status

## Troubleshooting

### Subscription Not Expiring

**Check**:
1. Is cron job running? Check `/admin/cron-jobs`
2. Is `expires_at` in the past?
3. Check cron job logs for errors

**Fix**:
```sql
-- Manually expire subscription
UPDATE user_subscription
SET status = 'expired'
WHERE expires_at < NOW() AND status = 'active';
```

### User Not Downgraded to Free

**Check**:
1. User needs to log in again for downgrade to trigger
2. Check `getUserPlan()` function is being called

**Fix**:
```sql
-- Manually downgrade to free
UPDATE user_subscription
SET plan_key = 'free', status = 'active', expires_at = NULL
WHERE user_id = 'USER_ID' AND status = 'expired';
```

### Expiry Notifications Not Sent

**Check**:
1. Is notification system enabled?
2. Check notification logs in database
3. Verify cron job is running

**Fix**:
- Manually trigger: `POST /api/cron/plan-expiry-notifications`
- Check notification service configuration

## Future Improvements

1. **Auto-renewal with saved payment method**
   - Store payment method securely
   - Charge automatically before expiry
   - Send receipt after successful renewal

2. **Grace period**
   - Give 3-day grace period after expiry
   - Allow continued access during grace period
   - Send urgent renewal reminders

3. **Subscription pause**
   - Allow users to pause subscription
   - Extend expires_at by pause duration
   - Resume subscription later

4. **Prorated upgrades**
   - Calculate prorated amount when upgrading mid-cycle
   - Credit unused time from current plan
   - Apply credit to new plan

5. **Subscription analytics**
   - Track MRR (Monthly Recurring Revenue)
   - Track ARR (Annual Recurring Revenue)
   - Cohort analysis
   - Churn prediction
