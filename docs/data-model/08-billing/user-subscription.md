# User Subscription Entity

**Domain:** Billing  
**Ownership:** System  
**Mutability:** System-controlled

---

## Purpose

The `user_subscription` entity tracks a [[data-model/01-user-core/user|user's]] active subscription status, including [[data-model/08-billing/subscription-plan|plan]], billing cycle, and expiration. Subscription status affects access to features and [[data-model/09-admin/feature-flags|feature flags]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| plan_key | String(50) | Yes | 'free' | FK to subscription_plan.key |
| status | Enum | Yes | 'active' | Subscription status |
| billing_cycle | Enum | No | null | Monthly or yearly |
| current_period_start | Timestamp | No | null | Period start |
| current_period_end | Timestamp | No | null | Period end |
| cancel_at_period_end | Boolean | No | false | Scheduled cancellation |
| cancelled_at | Timestamp | No | null | When cancelled |
| provider | String(50) | No | null | Payment provider |
| provider_subscription_id | String(255) | No | null | External ID |
| created_at | Timestamp | Yes | NOW() | Record creation |
| updated_at | Timestamp | Yes | NOW() | Last modification |

---

## Status Values

| Status | Description |
|--------|-------------|
| active | Subscription is active |
| cancelled | User cancelled, still active until period end |
| expired | Period ended, not renewed |
| past_due | Payment failed, grace period |

---

## Billing Cycles

| Value | Description |
|-------|-------------|
| monthly | Billed every month |
| yearly | Billed every year |

---

## Status Transitions

```
┌─────────┐
│  (new)  │
└────┬────┘
     │ subscribe
     ▼
┌─────────┐     ┌───────────┐
│ Active  │────▶│ Cancelled │
└────┬────┘     └─────┬─────┘
     │                │ period ends
     │                ▼
     │          ┌───────────┐
     │          │  Expired  │
     │          └───────────┘
     │
     │ payment fails
     ▼
┌──────────┐
│ Past Due │
└────┬─────┘
     │ payment succeeds
     ▼
┌─────────┐
│ Active  │
└─────────┘
```

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | 1:1 | Subscriber |
| [[data-model/08-billing/subscription-plan\|subscription_plan]] | N:1 | Plan details |
| [[data-model/08-billing/payment\|payment_order]] | 1:N | Payment records |

---

## Lifecycle

### Subscribe
1. User selects plan and cycle
2. Payment processed
3. Create/update subscription record
4. Grant plan features

### Renew
1. Period end approaches
2. Charge payment method
3. Extend current_period_end
4. Continue features

### Cancel
1. User requests cancellation
2. Set cancel_at_period_end = true
3. Features continue until period end
4. Status changes to 'expired' at period end
5. Send [[data-model/10-notifications/notification|notification]] reminders
6. Log to [[data-model/11-audit/audit-log|audit_log]]

### Upgrade/Downgrade
1. User selects new plan
2. Prorate charges/credits
3. Update plan_key
4. Apply new features immediately

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | Via payment | Own only | Cancel only | No |
| User (other) | No | No | No | No |
| Admin | Yes | All | Yes | No |
| System | Yes | All | Yes | No |

---

## Constraints

1. **One active per user:** Unique (user_id) WHERE status IN ('active', 'cancelled', 'past_due')
2. **Valid plan:** plan_key must exist
3. **Period consistency:** current_period_end > current_period_start

---

## Feature Access Check

```javascript
function hasFeature(userId, featureName) {
  const subscription = getActiveSubscription(userId)
  const plan = getPlan(subscription.plan_key)
  return plan.features[featureName] === true
}

function getLimit(userId, limitName) {
  const subscription = getActiveSubscription(userId)
  const plan = getPlan(subscription.plan_key)
  return plan.limits[limitName]
}
```

---

## Dashboard Usage

### User Dashboard
- Current plan display
- Billing cycle info
- Upgrade/cancel options
- Payment history

### Admin Dashboard
- Subscriber management
- Plan distribution
- Revenue metrics
- Manual plan changes

---

## Related Documentation

- [[data-model/08-billing/subscription-plan|Subscription Plan]]
- [[data-model/08-billing/payment|Payment]]
- [[data-model/10-notifications/notification|Notification]] - Expiry alerts
- [[data-model/09-admin/feature-flags|Feature Flags]] - Plan-based targeting
- [[data-model/99-reference/data-ownership|Data Ownership]]
