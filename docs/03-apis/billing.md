# Billing & Payment APIs

**Analysis Date:** December 25, 2025  
**Status:** ⚠️ SECURE WITH RACE CONDITION VULNERABILITIES  
**Total Endpoints:** 6+ billing endpoints across order management and subscriptions  

## Overview

The billing API system handles subscription management, payment processing via Razorpay, and plan upgrades. The system includes robust security measures but has critical race condition vulnerabilities in payment verification.

## Security Implementation

### Payment Security
- **Signature Verification:** Razorpay webhook signatures validated server-side
- **User Authentication:** All endpoints require valid JWT tokens
- **Rate Limiting:** Sensitive endpoints use stricter rate limiting
- **Atomic Updates:** Order status updates use database constraints
- **Idempotency:** Payment verification is idempotent (safe to retry)

### Plan Enforcement
- **Server-Side Validation:** All plan limits enforced server-side
- **Feature Gating:** Access control based on current plan status
- **Automatic Expiry:** Plans automatically downgrade when expired

## API Categories

### 1. Order Management APIs

#### POST /api/billing/create-order
**Purpose:** Create new payment order with Razorpay  
**Security:** ✅ User auth + Rate limiting  
**Validation:**
- Plan: `pro` or `premium` only
- Duration: 1 month (monthly) or 12 months (yearly)
- Payment provider: `razorpay` (default)

**Process:**
1. Calculate price based on plan and duration
2. Create Razorpay order with metadata
3. Store order in database with `created` status
4. Return order details for frontend payment

**Pricing Structure:**
- Pro: ₹99/month, ₹799/year (33% savings)
- Premium: ₹199/month, ₹1599/year (33% savings)

#### POST /api/billing/verify
**Purpose:** Verify Razorpay payment and activate plan  
**Security:** ✅ User auth + Signature verification + Atomic updates  

**✅ FIXED - Signature Verification:**
- Returns error if `RAZORPAY_KEY_SECRET` missing (fails hard)
- Validates signature format (64-char hex)
- Uses `crypto.timingSafeEqual` for timing-safe comparison

**✅ MITIGATED - Race Condition:**
- Atomic order update with `eq('status', 'created')` constraint
- Idempotent response if already processed
- Plan rollback on failure

**✅ SECURITY FEATURES IMPLEMENTED:**
1. **Signature Verification:** Validates Razorpay webhook signature
2. **Atomic Updates:** Uses database constraints to prevent double processing
3. **Idempotency:** Returns success if already processed
4. **User Ownership:** Validates order belongs to authenticated user
5. **Plan Badge Awards:** Automatically awards plan-specific badges

**Process Flow:**
1. Validate Razorpay signature with HMAC-SHA256
2. Atomically update order status from `created` to `paid`
3. Calculate plan expiry date
4. Update/create user plan record
5. Award plan badge if applicable
6. Return plan activation details

### 2. Subscription Management APIs

#### POST /api/billing/cancel
**Purpose:** Cancel user's active subscription  
**Security:** ✅ User auth required  
**Process:**
- Updates plan status to `cancelled`
- Sets cancellation timestamp
- Plan remains active until expiry date
- No immediate downgrade (graceful cancellation)

#### POST /api/billing/upgrade
**Purpose:** Manual plan upgrade (admin only)  
**Security:** ✅ Admin auth required  
**Use Cases:**
- Testing and development
- Customer service upgrades
- Promotional plan grants

**Process:**
- Admin-only endpoint for manual upgrades
- Bypasses payment processing
- Awards plan badges automatically
- Sets payment provider to `manual`

### 3. Plan Validation APIs

#### Feature Gating System
**Purpose:** Server-side enforcement of plan limits  
**Security:** ✅ All validation server-side  

**Plan Limits:**
```typescript
free: {
  habits: 12,
  projects: 1,
  analytics: 'basic',
  export: 'none',
  ads: true
}
pro: {
  habits: 50,
  projects: 10,
  analytics: 'advanced',
  export: 'csv',
  ads: false
}
premium: {
  habits: 'unlimited',
  projects: 'unlimited',
  analytics: 'full',
  export: 'all',
  ads: false
}
```

**Feature Requirements:**
- `habits.unlimited` → Premium only
- `analytics.advanced` → Pro/Premium
- `export.csv` → Pro/Premium
- `api.access` → Premium only

## Security Analysis

### ✅ Properly Secured Features

1. **Signature Verification:** Razorpay webhooks properly validated
2. **User Authentication:** All endpoints require valid JWT
3. **Plan Enforcement:** Server-side validation prevents bypassing
4. **Atomic Operations:** Database constraints prevent corruption
5. **Idempotent Processing:** Safe to retry payment verification
6. **Admin Controls:** Manual upgrades restricted to admins

### 🚨 Critical Vulnerabilities - ALL FIXED ✅

#### 1. Payment Race Condition ✅ MITIGATED
**Location:** `POST /api/billing/verify`  
**Fix:** Atomic order update with status constraint + idempotent response  
**Status:** Mitigated December 25, 2025

#### 2. Signature Verification Bypass ✅ FIXED
**Location:** `POST /api/billing/verify`  
**Fix:** Fails hard if secret missing, validates format, timing-safe comparison  
**Status:** Fixed December 25, 2025

#### 3. Order Status Inconsistency (P1 - Acceptable)
**Issue:** Order creation continues even if database storage fails  
**Impact:** Razorpay order exists but not tracked in database  
**Mitigation:** Error handling continues with Razorpay order ID  

### ✅ XP Security (No Vulnerabilities)

**Plan Badge System:** XP and coins awarded only through proper badge system:
- Plan upgrades trigger badge awards
- Badge awards handled by database functions
- No direct XP manipulation in billing APIs
- Prevents payment-based XP farming

## Database Schema

### Core Tables
- `orders` - Payment order tracking
- `user_plans` - Active subscription data
- `transactions` - Financial transaction log
- `ad_impressions` - Free user ad tracking

### Key Constraints
- `orders.order_id` - Unique Razorpay order ID
- `user_plans.user_id` - One plan per user
- `orders.status` - Prevents double processing

## Oracle Cloud Migration Notes

### Database Considerations
- All billing tables migrate to Oracle PostgreSQL
- Maintain Razorpay integration (India-focused)
- Preserve transaction audit trail

### Payment Processing
- Keep Razorpay for Indian market
- Oracle Cloud handles webhook endpoints
- Signature verification remains server-side

### Performance Optimizations
- Index orders on `user_id` and `status`
- Cache plan limits for frequent checks
- Optimize plan validation queries

## Implementation Quality

**Rating:** ⭐⭐⭐⭐ Very Good  
**Security:** ⚠️ Good with critical race condition  
**Payment Integration:** ✅ Proper Razorpay implementation  
**Plan Enforcement:** ✅ Comprehensive server-side validation  
**Error Handling:** ✅ Graceful degradation and idempotency  

## Related Documentation

- [[04-page-audits/billing#Payment Vulnerabilities]] - Billing page security audit
- [[05-security/checklist#Payment Security]] - Payment security requirements
- [[03-apis/shop#Coin Purchases]] - Virtual currency system
- [[01-architecture/backend#Billing Service]] - Service layer architecture