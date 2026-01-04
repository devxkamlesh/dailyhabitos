# Billing/Subscription Page Audit

**Route:** `/subscription`  
**File:** `src/app/(app)/subscription/page.tsx`  
**Last Updated:** December 25, 2025  
**Priority:** P1 (Minor Issues Remaining)

## Page Overview

Subscription management page handling plan upgrades, payment processing via Razorpay, and subscription cancellation. Critical revenue-generating page with payment verification vulnerabilities.

## Dependency Graph

```
Frontend: subscription/page.tsx
    ↓
Client API: lib/api/client.ts
    ↓ billing.createOrder()
    ↓ billing.verifyPayment()
    ↓ billing.cancelSubscription()
    ↓
API Routes:
    ↓ POST /api/billing/create-order
    ↓ POST /api/billing/verify
    ↓ POST /api/billing/cancel
    ↓
Services:
    ↓ billing-service.ts
    ↓
External:
    ↓ Razorpay API
    ↓ Razorpay Checkout JS
    ↓
Database:
    ↓ orders table
    ↓ user_plans table
    ↓ user_badges table (plan badges)
```

## API Endpoints Used

| Method | Endpoint | Auth | Purpose | Idempotent |
|--------|----------|------|---------|------------|
| GET | `/api/billing/plan` | ✅ | Get current plan and limits | ✅ |
| POST | `/api/billing/create-order` | ✅ | Create Razorpay payment order | ❌ |
| POST | `/api/billing/verify` | ✅ | Verify payment and activate plan | ⚠️ |
| POST | `/api/billing/cancel` | ✅ | Cancel subscription | ✅ |
| GET | `/api/billing/orders` | ✅ | Get order history | ✅ |

## Database Tables Used

### Read Operations
- `user_plans` - Get current plan, status, expiry
- `orders` - Get order history, verify order ownership
- `user_badges` - Check existing plan badges

### Write Operations
- `orders` - Create order, update status to 'paid'
- `user_plans` - Create/update plan after payment
- `user_badges` - Award plan badges via RPC
- `user_rewards` - Award XP/coins for plan badges

## Normal Issues

### 1. Razorpay Script Loading Dependency
**Issue:** Payment gateway depends on external script loading  
**Impact:** Payment fails if CDN is down or blocked  
**Location:** `loadRazorpayScript()` function  
**Detection:** Monitor script loading failures

### 2. Environment Variable Exposure
**Issue:** Razorpay public key exposed in frontend bundle  
**Impact:** Key visible in source code, potential misuse  
**Location:** `process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID`  
**Detection:** Check bundle for exposed keys

### 3. Payment Modal Dismissal
**Issue:** User can dismiss payment modal without completing  
**Impact:** Order created but not paid, cleanup needed  
**Location:** Razorpay modal `ondismiss` handler  
**Detection:** Monitor unpaid orders

### 4. Page Refresh After Payment
**Issue:** Hard page refresh after successful payment  
**Impact:** Poor UX, potential state loss  
**Location:** `setTimeout(() => window.location.reload(), 1000)`  
**Detection:** User experience feedback

## Deep Issues

### 1. Payment Verification Race Condition ✅ MITIGATED
**Severity:** P0 - Critical (MITIGATED)  
**Status:** Mitigated December 25, 2025

**Mitigations Applied:**
- Atomic order update with `eq('status', 'created')` constraint
- Idempotent response if order already processed
- Plan rollback if plan update fails after order update

**Current Behavior:**
- Only first request can update order from 'created' to 'paid'
- Subsequent requests see order as 'paid' and return existing plan data
- If plan update fails, order status rolled back to 'failed'

**Remaining Risk:**
- Gap between order update and plan update still exists
- Database transaction would be ideal but current mitigation is acceptable

---

### 2. Signature Verification Bypass ✅ FIXED
**Severity:** P0 - Critical (RESOLVED)  
**Status:** Fixed December 25, 2025

**Fix Applied:**
- Returns error if `RAZORPAY_KEY_SECRET` is missing (fails hard)
- Validates signature format (64-char hex string)
- Uses `crypto.timingSafeEqual` for timing-safe comparison

**Current Behavior:**
- Missing secret returns user-friendly error, not silent failure
- Invalid signature format rejected before HMAC comparison
- Timing attacks prevented with constant-time comparison

---

### 3. Order Status Manipulation ⚠️ HIGH
**Severity:** P1 - High  
**Root Cause:** Order creation and verification are separate operations with timing vulnerabilities

**Technical Details:**
- Order created in database before Razorpay processing
- Order ID exposed to frontend before payment completion
- Potential for order status manipulation through timing attacks
- Database order exists even if Razorpay order creation fails

**Exploitation Steps:**
1. User initiates payment, order created in database
2. User cancels payment in Razorpay modal
3. Order remains in 'created' status in database
4. Attacker attempts verification with fabricated payment details
5. If signature verification is bypassed, order could be marked as paid

**Code Evidence:**
```typescript
// billing/create-order/route.ts lines 65-75
// Store order in database BEFORE Razorpay confirmation
const { error: dbError } = await supabase.from('orders').insert({
  user_id: userId,
  order_id: razorpayOrder.id,
  amount,
  currency: 'INR',
  status: 'created', // Order exists before payment
  plan,
  duration_months: durationMonths,
  payment_provider: 'razorpay',
})

if (dbError) {
  console.error('Error storing order:', dbError)
  // Continue anyway - order is created in Razorpay
}
```

**Impact:**
- Potential for fraudulent order completion
- Database pollution with unpaid orders
- Revenue tracking inconsistencies

**Detection Signals:**
- High ratio of 'created' to 'paid' orders
- Orders with suspicious timing patterns
- Verification attempts on old orders

**Recommended Fix:**
- Store orders only after successful Razorpay creation
- Add order expiration mechanism
- Implement order cleanup for abandoned payments

---

### 4. Plan Badge Duplication ⚠️ MEDIUM
**Severity:** P2 - Medium  
**Root Cause:** Badge awarding happens after plan activation without proper deduplication

**Technical Details:**
- Plan badges awarded via RPC after plan update
- RPC call happens outside main transaction
- If verification is called multiple times, badges may be awarded multiple times
- Badge RPC has some protection but may not be foolproof

**Exploitation Steps:**
1. Complete legitimate payment
2. Rapidly call verification endpoint multiple times
3. Each call may trigger badge award RPC
4. Potential for multiple badge rewards (XP/coins)

**Code Evidence:**
```typescript
// billing/verify/route.ts lines 220-235
// Award plan badge AFTER plan update (separate operation)
let badgeAwarded = null
try {
  const { data: badgeResult } = await supabase.rpc('award_plan_badge', {
    p_user_id: userId,
    p_plan_type: planData.plan_type,
  })
  // Badge awarding logic...
} catch (badgeError) {
  console.error('Error awarding plan badge:', badgeError)
  // Don't fail the payment verification if badge award fails
}
```

**Impact:**
- XP/coin farming through badge duplication
- Unfair advantage for exploiting users
- Badge system integrity issues

**Detection Signals:**
- Multiple plan badges for same user
- Unusual XP/coin spikes after plan upgrades
- Badge award errors in logs

**Recommended Fix:**
- Include badge awarding in main transaction
- Add unique constraints on user_badges
- Implement idempotency keys for badge awards

## Edge Cases

### 1. Network Failure During Verification
**Scenario:** Network fails between order update and plan update  
**Result:** Order marked as paid but plan not activated  
**Impact:** User paid but didn't receive plan benefits

### 2. Razorpay Webhook vs Frontend Verification
**Scenario:** Both webhook and frontend try to verify same payment  
**Result:** Race condition between two verification sources  
**Impact:** Potential double processing or conflicts

### 3. Plan Expiry During Payment
**Scenario:** User's current plan expires while payment is processing  
**Result:** Plan status inconsistency  
**Impact:** Confusing user experience

### 4. Currency Mismatch
**Scenario:** Order created in INR but payment processed in different currency  
**Result:** Amount validation may fail  
**Impact:** Payment rejection or incorrect processing

## Security Recommendations

### Immediate (P0)
1. **Fix payment verification race condition** - Use database transactions
2. **Harden signature verification** - Fail hard on missing secrets
3. **Implement request deduplication** - Prevent concurrent verification
4. **Add payment verification logging** - Comprehensive audit trail

### Short-term (P1)
1. **Order lifecycle management** - Add expiration and cleanup
2. **Enhanced fraud detection** - Monitor suspicious patterns
3. **Webhook verification** - Implement Razorpay webhooks as backup
4. **Environment validation** - Check required variables on startup

### Long-term (P2)
1. **Payment provider abstraction** - Support multiple payment gateways
2. **Advanced monitoring** - Real-time payment anomaly detection
3. **Automated testing** - Payment flow integration tests
4. **Compliance audit** - PCI DSS and financial regulations

## Monitoring Metrics

### Security Metrics
- Payment verification success/failure rates
- Signature verification failures
- Concurrent verification attempts
- Order status transition anomalies

### Business Metrics
- Payment completion rates
- Plan upgrade success rates
- Revenue per payment method
- Subscription churn rates

### Technical Metrics
- API response times for payment endpoints
- Database transaction success rates
- External service (Razorpay) availability
- Error rates in payment processing

## Status

**Current State:** P0 vulnerabilities fixed, minor risks remain  
**Risk Level:** MEDIUM - Race condition mitigated, signature verification hardened  
**Recommended Action:** Monitor for abuse patterns

## Related Documentation

- [[../03-apis/rewards#admin-endpoints|Rewards API - Admin Security]]
- [[../01-architecture/backend#billing-service|Backend Architecture - Billing Service]]
- [[../05-security/vulnerabilities#payment-verification-race-condition|Security Vulnerabilities]]
- [[dashboard|Dashboard Page]] - Shows plan status
- [[../06-launch/readiness|Launch Readiness]] - Payment security requirements

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025  
**Next Review:** After payment security fixes implemented