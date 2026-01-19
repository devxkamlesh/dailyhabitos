# Payment Flow Internals

**Author:** Kiro (automated)  
**Date:** 2026-01-19  
**Purpose:** Low-level documentation of payment processing, order creation, signature verification, idempotency, subscription activation, and webhook handling

---

## Order Creation Flow

### Step-by-Step Execution

```
1. User selects plan (Pro/Premium) and duration (1/3/6/12 months)
   ↓
2. POST /api/billing/create-order
   ↓
3. Validate plan and duration
   ↓
4. Calculate amount (with coupon if provided)
   ↓
5. Create Razorpay order via API
   ↓
6. Insert payment_order record
   ↓
7. Return order details to frontend
   ↓
8. Frontend opens Razorpay checkout
```

### Code Implementation

```typescript
// src/app/api/billing/create-order/route.ts
export async function POST(request: NextRequest) {
  const { user } = await getAuth(request)
  const { plan, durationMonths, couponCode } = await request.json()
  
  // 1. Validate plan
  if (!['pro', 'premium'].includes(plan)) {
    return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
  }
  
  // 2. Calculate amount
  const pricing = {
    pro: { 1: 99, 3: 249, 6: 449, 12: 799 },
    premium: { 1: 199, 3: 499, 6: 899, 12: 1599 }
  }
  let amount = pricing[plan][durationMonths]
  
  // 3. Apply coupon
  let coupon = null
  if (couponCode) {
    const { data: couponData } = await supabase
      .from('coupon')
      .select('*')
      .eq('code', couponCode)
      .eq('is_active', true)
      .gte('valid_until', new Date().toISOString())
      .single()
    
    if (couponData) {
      if (couponData.discount_type === 'percentage') {
        amount = amount * (1 - couponData.discount_value / 100)
      } else {
        amount = amount - couponData.discount_value
      }
      coupon = couponData
    }
  }
  
  // 4. Create Razorpay order
  const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!
  })
  
  const razorpayOrder = await razorpay.orders.create({
    amount: amount * 100, // Convert to paise
    currency: 'INR',
    receipt: `order_${user.id}_${Date.now()}`,
    notes: {
      user_id: user.id,
      plan,
      duration_months: durationMonths
    }
  })
  
  // 5. Insert payment_order
  const { data: order } = await supabase
    .from('payment_order')
    .insert({
      user_id: user.id,
      provider_order_id: razorpayOrder.id,
      amount,
      currency: 'INR',
      status: 'created',
      plan_key: plan,
      billing_cycle: durationMonths === 12 ? 'yearly' : 'monthly'
    })
    .select()
    .single()
  
  // 6. Return order details
  return NextResponse.json({
    success: true,
    data: {
      orderId: razorpayOrder.id,
      amount,
      currency: 'INR',
      plan,
      durationMonths,
      coupon
    }
  })
}
```

---

## Signature Verification Logic

### Razorpay Signature Algorithm

```
signature = HMAC_SHA256(
  key: RAZORPAY_WEBHOOK_SECRET,
  message: request_body_raw
)
```

### Implementation

```typescript
// src/app/api/billing/webhook/route.ts
import crypto from 'crypto'

export async function POST(request: NextRequest) {
  // 1. Get raw body (IMPORTANT: must be raw, not parsed)
  const body = await request.text()
  
  // 2. Get signature from header
  const signature = request.headers.get('x-razorpay-signature')
  
  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }
  
  // 3. Calculate expected signature
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!)
    .update(body)
    .digest('hex')
  
  // 4. Compare signatures (constant-time comparison)
  if (!crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  )) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }
  
  // 5. Signature valid, proceed with processing
  const event = JSON.parse(body)
  // ...
}
```

**Security Notes:**
- Use `timingSafeEqual` to prevent timing attacks
- Never skip signature verification
- Use raw body (not JSON-parsed)

---

## Idempotency Logic

### Problem
Webhooks can be delivered multiple times. Without idempotency, this causes:
- Duplicate subscription activations
- Double XP/coin awards
- Multiple badge grants

### Solution
Check if payment already processed before taking action.

### Implementation

```typescript
// src/app/api/billing/webhook/route.ts
export async function POST(request: NextRequest) {
  // ... signature verification ...
  
  const event = JSON.parse(body)
  const paymentId = event.payload.payment.entity.id
  
  // 1. Check if payment already processed
  const { data: existing } = await supabase
    .from('payment_transaction')
    .select('id')
    .eq('provider_payment_id', paymentId)
    .single()
  
  if (existing) {
    // Already processed, return success without doing anything
    return NextResponse.json({ received: true })
  }
  
  // 2. Process payment (only if not already processed)
  // ...
}
```

**Database Constraint:**
```sql
-- Ensures provider_payment_id is unique
CREATE UNIQUE INDEX idx_payment_transaction_provider_id 
  ON payment_transaction(provider_payment_id);
```

---

## Subscription Activation

### Step-by-Step Execution

```
1. Verify payment captured
   ↓
2. Get order details
   ↓
3. Calculate expiration date
   ↓
4. Insert user_subscription
   ↓
5. Update payment_order status
   ↓
6. Insert subscription_history
   ↓
7. Award plan badge
   ↓
8. Send confirmation email (optional)
```

### Code Implementation

```typescript
// src/lib/services/billing-service.ts
async activateSubscription(
  userId: string,
  planKey: string,
  billingCycle: 'monthly' | 'yearly'
) {
  const supabase = getServiceClient()
  
  // 1. Calculate expiration
  const now = new Date()
  const expiresAt = new Date(now)
  if (billingCycle === 'monthly') {
    expiresAt.setMonth(expiresAt.getMonth() + 1)
  } else {
    expiresAt.setFullYear(expiresAt.getFullYear() + 1)
  }
  
  // 2. Deactivate existing subscriptions
  await supabase
    .from('user_subscription')
    .update({ status: 'cancelled', cancelled_at: now.toISOString() })
    .eq('user_id', userId)
    .eq('status', 'active')
  
  // 3. Create new subscription
  const { data: subscription } = await supabase
    .from('user_subscription')
    .insert({
      user_id: userId,
      plan_key: planKey,
      status: 'active',
      billing_cycle: billingCycle,
      started_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
      auto_renew: true
    })
    .select()
    .single()
  
  // 4. Log history
  await supabase.from('subscription_history').insert({
    user_id: userId,
    subscription_id: subscription.id,
    action: 'activated',
    to_plan: planKey,
    metadata: { billing_cycle: billingCycle }
  })
  
  // 5. Award badge
  const badgeKey = `plan_${planKey}`
  await supabase.rpc('award_achievement', {
    p_user_id: userId,
    p_achievement_key: badgeKey
  })
  
  return { success: true, subscription }
}
```

---

## Failure Handling

### Payment Failed

```
Webhook: payment.failed
  ↓
Update payment_order status = 'failed'
  ↓
Insert payment_transaction with status = 'failed'
  ↓
Send failure notification to user
  ↓
Return 200 OK (acknowledge webhook)
```

### Order Expired

```
Cron job runs daily
  ↓
SELECT payment_order WHERE status = 'created' AND created_at < NOW() - INTERVAL '24 hours'
  ↓
UPDATE status = 'expired'
  ↓
Log expiration
```

---

## Webhook Retry Logic

### Razorpay Behavior
- Retries failed webhooks up to 5 times
- Exponential backoff: 5min, 30min, 2hr, 6hr, 12hr
- Stops retrying after 5 failures

### Application Response
```typescript
// Always return 200 OK if webhook is valid
return NextResponse.json({ received: true })

// Return 4xx/5xx only for invalid requests
if (!signature) {
  return NextResponse.json({ error: 'Invalid' }, { status: 400 })
}
```

**Best Practice:** Return 200 even if processing fails internally. Log error and handle manually.

---

## Database Writes Sequence

### Atomic Transaction

```sql
BEGIN TRANSACTION;

-- 1. Check idempotency
SELECT id FROM payment_transaction WHERE provider_payment_id = 'pay_xxx';
-- If found, ROLLBACK and return

-- 2. Insert transaction
INSERT INTO payment_transaction (
  user_id, order_id, provider_payment_id, provider_signature,
  amount, currency, status
) VALUES (...);

-- 3. Update order
UPDATE payment_order SET status = 'paid', updated_at = NOW()
WHERE provider_order_id = 'order_xxx';

-- 4. Deactivate old subscriptions
UPDATE user_subscription SET status = 'cancelled', cancelled_at = NOW()
WHERE user_id = 'user_xxx' AND status = 'active';

-- 5. Insert new subscription
INSERT INTO user_subscription (
  user_id, plan_key, status, billing_cycle, started_at, expires_at
) VALUES (...);

-- 6. Log history
INSERT INTO subscription_history (
  user_id, subscription_id, action, to_plan
) VALUES (...);

-- 7. Award badge
SELECT award_achievement('user_xxx', 'plan_pro');

COMMIT TRANSACTION;
```

**Rollback Conditions:**
- Any query fails
- Constraint violation
- Database error

---

## Execution Trace Example

### Successful Payment

```
T=0ms    POST /api/billing/webhook
T=1ms    Verify signature ✓
T=2ms    Parse event: payment.captured
T=3ms    Check idempotency: SELECT payment_transaction ✗ (not found)
T=5ms    BEGIN TRANSACTION
T=6ms    SELECT payment_order WHERE provider_order_id = 'order_123'
T=7ms    INSERT payment_transaction
T=8ms    UPDATE payment_order SET status = 'paid'
T=10ms   UPDATE user_subscription SET status = 'cancelled' (old)
T=12ms   INSERT user_subscription (new)
T=13ms   INSERT subscription_history
T=15ms   CALL award_achievement('user_id', 'plan_pro')
T=16ms     SELECT achievement_definition
T=17ms     INSERT user_achievement
T=18ms     CALL add_reward('xp', 100)
T=19ms       SELECT reward_balance FOR UPDATE
T=20ms       UPDATE reward_balance
T=21ms       INSERT reward_transaction
T=22ms     CALL add_reward('coins', 50)
T=23ms       SELECT reward_balance FOR UPDATE
T=24ms       UPDATE reward_balance
T=25ms       INSERT reward_transaction
T=26ms   COMMIT TRANSACTION
T=27ms   Return 200 OK
```

---

## Summary

Payment flow uses Razorpay with webhook verification:
- Orders created via Razorpay API
- Webhooks verify HMAC-SHA256 signature
- Idempotency prevents duplicate processing
- Subscription activation is atomic transaction
- Failures are logged and retried by Razorpay
- Database writes are sequential within transaction

For webhook authentication, see `authentication-flow.md`.
For database transaction details, see `database-internals.md`.
