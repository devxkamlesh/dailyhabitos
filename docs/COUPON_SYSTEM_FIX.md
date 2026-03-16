# Coupon System Bug Fixes

## Issues Fixed

### 1. **Coupon Usage Not Tracked Per User** ✅
**Problem**: Users could reuse the same coupon multiple times even with `max_uses_per_user` limit.

**Root Cause**: 
- Only global `uses_count` was incremented via `increment_coupon_usage` RPC
- No records created in `coupon_usage` table to track individual user usage

**Fix**:
- Added user-specific usage check before applying coupon
- Insert record into `coupon_usage` table after order creation
- Both global and per-user tracking now work correctly

### 2. **Field Name Inconsistency** ✅
**Problem**: Validation and order creation used different field names.

**Mismatch**:
- `validate/route.ts` used: `starts_at`, `expires_at`
- `create-order/route.ts` used: `valid_from`, `valid_until`

**Fix**:
- Standardized to use `starts_at` and `expires_at` everywhere
- Matches database schema in migrations

### 3. **Missing Plan & Cycle Validation** ✅
**Problem**: Coupons could be applied to wrong plans or billing cycles.

**Fix**:
- Added `applicable_plans` check (e.g., only for 'pro' or 'premium')
- Added `applicable_cycles` check (e.g., only for 'yearly' or 'monthly')
- Validation now matches the `/api/coupons/validate` endpoint

### 4. **"Order Not Found" Error** ✅
**Problem**: Payment verification failed with unclear error message.

**Root Causes**:
- Order creation could fail silently
- No validation that order belongs to requesting user
- Poor error messages

**Fix**:
- Order creation now returns error if database insert fails
- Added explicit user ownership check
- Added detailed logging for debugging
- Improved error messages for users

### 5. **Coupon Usage Timing Issue** ✅
**Problem**: Coupon usage incremented even if order creation failed.

**Fix**:
- Coupon usage only tracked AFTER successful order creation
- Returns error immediately if order creation fails
- Prevents coupon usage loss on failures

## Files Modified

1. `src/app/api/billing/create-order/route.ts`
   - Fixed field names (`starts_at`, `expires_at`)
   - Added user-specific usage check
   - Added plan and cycle validation
   - Insert `coupon_usage` record
   - Return error if order creation fails

2. `src/app/api/billing/verify/route.ts`
   - Added order existence check before update
   - Added user ownership validation
   - Improved error messages
   - Better logging for debugging

## Testing Checklist

### Coupon Validation
- [ ] Valid coupon applies discount correctly
- [ ] Expired coupon is rejected
- [ ] Coupon with max uses reached is rejected
- [ ] User who already used coupon (max_uses_per_user) is rejected
- [ ] Coupon restricted to specific plan is validated
- [ ] Coupon restricted to specific billing cycle is validated

### Order Creation
- [ ] Order created successfully with valid coupon
- [ ] Order created successfully without coupon
- [ ] Order creation fails gracefully with invalid coupon
- [ ] Coupon usage tracked in both `coupon.uses_count` and `coupon_usage` table
- [ ] Order not created if database insert fails

### Payment Verification
- [ ] Payment verified successfully
- [ ] "Order not found" error shows helpful message
- [ ] User cannot verify another user's order
- [ ] Already processed payment returns success
- [ ] Plan activated correctly after payment

## Database Schema

### coupon table
```sql
- id (uuid)
- code (text, unique)
- discount_type (text: 'percentage' | 'fixed')
- discount_value (numeric)
- starts_at (timestamptz)
- expires_at (timestamptz)
- max_uses (integer, nullable)
- uses_count (integer, default 0)
- max_uses_per_user (integer, default 1)
- applicable_plans (text[], nullable)
- applicable_cycles (text[], nullable)
- is_active (boolean, default true)
```

### coupon_usage table
```sql
- id (uuid)
- coupon_id (uuid, FK to coupon)
- user_id (uuid, FK to user)
- order_id (uuid, FK to payment_order)
- created_at (timestamptz)
```

### payment_order table
```sql
- id (uuid)
- user_id (uuid)
- provider_order_id (text)
- amount (numeric)
- status (text: 'created' | 'paid' | 'failed')
- plan_key (text)
- billing_cycle (text)
- coupon_id (uuid, nullable)
```

## API Endpoints

### POST /api/coupons/validate
Validates coupon before order creation.

**Request**:
```json
{
  "code": "SAVE20",
  "plan_key": "pro",
  "billing_cycle": "yearly",
  "amount": 1999
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "coupon_id": "...",
    "code": "SAVE20",
    "discount_type": "percentage",
    "discount_value": 20,
    "discount_amount": 400,
    "description": "20% off yearly plans"
  }
}
```

### POST /api/billing/create-order
Creates Razorpay order with optional coupon.

**Request**:
```json
{
  "plan": "pro",
  "durationMonths": 12,
  "couponCode": "SAVE20"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "orderId": "order_...",
    "amount": 1599,
    "currency": "INR",
    "plan": "pro",
    "durationMonths": 12,
    "coupon": {
      "id": "...",
      "code": "SAVE20",
      "discount_type": "percentage",
      "discount_value": 20
    }
  }
}
```

### POST /api/billing/verify
Verifies payment and activates plan.

**Request**:
```json
{
  "orderId": "order_...",
  "paymentId": "pay_...",
  "signature": "..."
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "plan": "pro",
    "status": "active",
    "expiresAt": "2027-01-23T...",
    "badgeAwarded": {
      "name": "Pro Member",
      "icon": "⭐",
      "xp_reward": 100,
      "coin_reward": 50
    }
  }
}
```

## Error Messages

| Error | Cause | User Message |
|-------|-------|--------------|
| Invalid coupon | Code doesn't exist or inactive | "Invalid coupon code" |
| Expired coupon | Past `expires_at` date | "Coupon has expired" |
| Max uses reached | Global limit hit | "Coupon usage limit reached" |
| User already used | Per-user limit hit | "You have already used this coupon" |
| Wrong plan | Not in `applicable_plans` | "Coupon not valid for this plan" |
| Wrong cycle | Not in `applicable_cycles` | "Coupon only valid for yearly billing" |
| Order not found | Order doesn't exist | "Order not found. Please contact support if payment was deducted." |
| Order mismatch | Wrong user | "Order verification failed" |

## Admin Panel

Admins can view coupon usage in:
- `/admin/coupons` - List all coupons with usage stats
- `/admin/coupons/[id]` - View specific coupon details and user usage history

## Future Improvements

1. Add coupon usage reversal for failed payments
2. Add coupon expiry notifications
3. Add bulk coupon generation
4. Add referral coupon system
5. Add automatic coupon application based on user segments
