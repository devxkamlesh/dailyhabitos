# Security Checklist

**Last Updated:** December 25, 2025  
**Status:** Pre-Launch Security Assessment  
**Total Issues:** 8 remaining (4 Critical P0, 2 High P1, 3 Fixed)

## Overview

Comprehensive security checklist consolidating all identified vulnerabilities across the application. Must be completed before production launch.

**Risk Assessment:** MEDIUM - Some critical vulnerabilities remain but key issues fixed

## Critical Issues (P0) - Must Fix Before Launch

### 1. ~~Payment Verification Race Condition~~ ✅ FIXED
**Location:** `src/app/api/billing/verify/route.ts`  
**Impact:** Revenue loss, double plan activation  
**Status:** ✅ FIXED

**Issue:** ~~Two-step atomic update with gap between order and plan updates allows concurrent verification requests to exploit timing.~~

**Already Implemented:**
- [x] Atomic update with `.eq('status', 'created')` prevents race conditions
- [x] Idempotent - returns success if already processed
- [x] Rollback on plan update failure (sets order to 'failed')

**Related:** [[../04-page-audits/billing#payment-verification-race-condition|Billing Page Audit]]

---

### 2. Signature Verification Bypass ⚠️ CRITICAL
**Location:** `src/app/api/billing/verify/route.ts`  
**Impact:** Payment bypass, revenue loss  
**Status:** ❌ VULNERABLE

**Issue:** Payment verification depends on `RAZORPAY_KEY_SECRET` environment variable that may be missing, allowing potential bypass.

**Fix Required:**
- [ ] Fail hard if `RAZORPAY_KEY_SECRET` is missing
- [ ] Add environment variable validation on startup
- [ ] Implement additional payment verification checks

**Verification:**
- [ ] Test with missing environment variable
- [ ] Verify startup fails without required secrets
- [ ] Test signature verification with invalid signatures

**Related:** [[../04-page-audits/billing#signature-verification-bypass|Billing Page Audit]]

---

### 3. Focus Timer Bypass Vulnerability ⚠️ CRITICAL
**Location:** `src/lib/services/focus-service.ts`  
**Impact:** XP/coin farming, focus discipline bypass  
**Status:** ❌ VULNERABLE

**Issue:** Server-side validation uses 80% threshold instead of 100%, allowing early completion of focus sessions.

**Fix Required:**
- [ ] Change `MIN_ELAPSED_RATIO` from 0.8 to 0.95 (95% minimum)
- [ ] Remove or reduce short session exception
- [ ] Add jitter detection for suspiciously precise timing

**Verification:**
- [ ] Test focus session completion at various percentages
- [ ] Verify 95% minimum is enforced
- [ ] Monitor for suspicious timing patterns

**Related:** [[../04-page-audits/focus#focus-timer-bypass-vulnerability|Focus Page Audit]]

---

### 4. Habit Completion Race Condition ⚠️ CRITICAL
**Location:** `src/app/api/focus/[id]/complete/route.ts`, `src/app/api/habits/[id]/complete/route.ts`  
**Impact:** Double XP/coin rewards  
**Status:** ❌ VULNERABLE

**Issue:** Two-step completion process (focus session + habit completion) allows race conditions and multiple browser tabs to exploit timing.

**Fix Required:**
- [ ] Make habit completion atomic with focus session completion
- [ ] Add unique constraint on `habit_logs.focus_session_id`
- [ ] Implement server-side locking during completion

**Verification:**
- [ ] Test concurrent completion from multiple tabs
- [ ] Verify unique constraint prevents duplicates
- [ ] Test atomic completion rollback

**Related:** [[../04-page-audits/focus#race-condition-in-habit-completion|Focus Page Audit]]

---

### 5. In-Memory Rate Limiting Bypass ⚠️ CRITICAL
**Location:** `src/lib/middleware/rate-limit.ts`  
**Impact:** DoS attacks, API abuse  
**Status:** ❌ VULNERABLE

**Issue:** Rate limiting uses in-memory `Map` which doesn't work across serverless function instances.

**Fix Required:**
- [ ] Replace in-memory storage with Redis
- [ ] Implement distributed rate limiting
- [ ] Add rate limit monitoring and alerting

**Verification:**
- [ ] Test rate limiting across multiple serverless instances
- [ ] Verify Redis-based rate limiting works
- [ ] Load test API endpoints

**Related:** [[vulnerabilities#in-memory-rate-limiting|Known Vulnerabilities]]

---

### 6. Habit Completion XP Farming ⚠️ CRITICAL
**Location:** `src/lib/services/habit-service.ts:complete()`  
**Impact:** Unlimited XP generation  
**Status:** ❌ VULNERABLE

**Issue:** No idempotency check if habit was already completed today before awarding XP.

**Fix Required:**
- [ ] Add idempotency check for daily habit completion
- [ ] Prevent multiple XP awards for same day
- [ ] Add completion timestamp validation

**Verification:**
- [ ] Test multiple completion calls for same habit/day
- [ ] Verify only one XP award per day
- [ ] Test edge cases around midnight

**Related:** [[../04-page-audits/habits#habit-completion-xp-farming|Habits Page Audit]]

---

### 7. Focus Habit Completion Bypass ⚠️ CRITICAL
**Location:** `src/app/api/habits/[id]/complete/route.ts`  
**Impact:** 2x XP + coins without focusing  
**Status:** ❌ VULNERABLE

**Issue:** Client can send `source: 'focus_timer'` without actually completing a focus session.

**Fix Required:**
- [ ] Server-side validation of focus session completion
- [ ] Link habit completion to actual focus session ID
- [ ] Prevent manual source parameter manipulation

**Verification:**
- [ ] Test habit completion without focus session
- [ ] Verify focus session validation works
- [ ] Test with invalid focus session IDs

**Related:** [[../04-page-audits/habits#focus-habit-completion-bypass|Habits Page Audit]]

## High Priority Issues (P1) - Fix Within First Week

### 8. Order Status Manipulation ⚠️ HIGH
**Location:** `src/app/api/billing/create-order/route.ts`  
**Impact:** Fraudulent order completion  
**Status:** ❌ VULNERABLE

**Issue:** Order creation and verification are separate operations with timing vulnerabilities.

**Fix Required:**
- [ ] Store orders only after successful Razorpay creation
- [ ] Add order expiration mechanism
- [ ] Implement order cleanup for abandoned payments

**Verification:**
- [ ] Test order manipulation scenarios
- [ ] Verify order expiration works
- [ ] Monitor abandoned order cleanup

**Related:** [[../04-page-audits/billing#order-status-manipulation|Billing Page Audit]]

---

### 9. ~~Missing Database Constraints~~ ✅ FIXED
**Location:** `supabase/migrations/003_rewards.sql`  
**Impact:** Negative balances, data integrity  
**Status:** ✅ FIXED

**Issue:** ~~No `CHECK (coins >= 0)` or `CHECK (xp >= 0)` constraints allow negative balances.~~

**Already Implemented:**
- [x] `CHECK (xp >= 0)` constraint exists
- [x] `CHECK (total_xp >= 0)` constraint exists
- [x] `CHECK (coins >= 0)` constraint exists
- [x] `CHECK (gems >= 0)` constraint exists

**Related:** [[vulnerabilities#negative-balance-prevention|Known Vulnerabilities]]

---

### 10. ~~Missing is_banned Column~~ ✅ FIXED
**Location:** `supabase/migrations/002_profiles.sql`  
**Impact:** Ban system doesn't work  
**Status:** ✅ FIXED

**Issue:** ~~Code checks `profile.is_banned` but column doesn't exist in database schema.~~

**Already Implemented:**
- [x] `is_banned BOOLEAN DEFAULT FALSE` exists in profiles table
- [x] `ban_reason TEXT` column exists
- [x] `banned_at TIMESTAMPTZ` column exists

**Related:** [[vulnerabilities#missing-is_banned-column|Known Vulnerabilities]]

---

### 11. Duplicate Habit Creation ⚠️ HIGH
**Location:** `src/app/api/habits/route.ts:POST`  
**Impact:** Data integrity, user confusion  
**Status:** ❌ VULNERABLE

**Issue:** Race condition between duplicate name check and insert allows multiple habits with same name.

**Fix Required:**
- [ ] Add unique constraint on (user_id, name) in habits table
- [ ] Handle constraint violation gracefully
- [ ] Add proper error messaging for duplicates

**Verification:**
- [ ] Test concurrent habit creation with same name
- [ ] Verify unique constraint works
- [ ] Test error handling for duplicates

**Related:** [[../04-page-audits/habits#duplicate-habit-creation|Habits Page Audit]]

## Secure Endpoints ✅

### Coin/XP Minting APIs ✅ SECURE
**Location:** `src/app/api/rewards/add-coins/route.ts`, `src/app/api/rewards/add-xp/route.ts`  
**Status:** ✅ SECURE - Admin checks properly implemented

**Verification Complete:**
- ✅ JWT authentication required
- ✅ Admin role verification (`profile.is_admin = true`)
- ✅ Rate limiting (sensitive tier)
- ✅ Input validation and audit logging

**Related:** [[../03-apis/rewards#admin-endpoints|Rewards API]]

## Environment Security

### Required Environment Variables
- [ ] `SUPABASE_URL` - Database connection
- [ ] `SUPABASE_SERVICE_KEY` - Service role access
- [ ] `SUPABASE_ANON_KEY` - Anonymous access
- [ ] `RAZORPAY_KEY_ID` - Payment gateway public key
- [ ] `RAZORPAY_KEY_SECRET` - Payment gateway secret key
- [ ] `NEXTAUTH_SECRET` - Authentication secret
- [ ] `NEXTAUTH_URL` - Authentication callback URL

### Environment Validation
- [ ] Add startup validation for all required variables
- [ ] Fail hard if critical variables are missing
- [ ] Add environment-specific configuration validation

## Database Security

### RLS (Row Level Security)
- [ ] Verify RLS enabled on all user tables
- [ ] Test RLS policies prevent cross-user access
- [ ] Add admin bypass policies where needed

### Constraints and Indexes
- [ ] Add unique constraints where needed
- [ ] Add check constraints for data validation
- [ ] Verify indexes exist for performance-critical queries

### Backup and Recovery
- [ ] Verify automated backups are configured
- [ ] Test backup restoration process
- [ ] Document recovery procedures

## API Security

### Authentication
- [ ] Verify JWT validation on all protected endpoints
- [ ] Test token expiration and refresh
- [ ] Validate admin role checks where required

### Rate Limiting
- [ ] Replace in-memory rate limiting with Redis
- [ ] Configure appropriate limits per endpoint type
- [ ] Add rate limit monitoring and alerting

### Input Validation
- [ ] Verify Zod schema validation on all inputs
- [ ] Test edge cases and malformed data
- [ ] Add sanitization for user-generated content

## Monitoring and Alerting

### Security Monitoring
- [ ] Set up alerts for failed authentication attempts
- [ ] Monitor for suspicious API usage patterns
- [ ] Track payment verification failures

### Performance Monitoring
- [ ] Monitor API response times
- [ ] Track database query performance
- [ ] Set up uptime monitoring

### Business Metrics
- [ ] Monitor payment success rates
- [ ] Track user engagement metrics
- [ ] Monitor revenue and subscription metrics

## Pre-Launch Testing

### Security Testing
- [ ] Penetration testing of critical endpoints
- [ ] Load testing with realistic traffic
- [ ] Vulnerability scanning of deployed application

### Payment Testing
- [ ] Test payment flows with real Razorpay account
- [ ] Verify webhook handling
- [ ] Test payment failure scenarios

### User Acceptance Testing
- [ ] Test complete user journeys
- [ ] Verify all features work as expected
- [ ] Test edge cases and error scenarios

## Launch Readiness Criteria

### Security Requirements
- [ ] All P0 critical issues fixed and verified
- [ ] All P1 high issues fixed or have mitigation plans
- [ ] Security testing completed successfully

### Infrastructure Requirements
- [ ] Production environment configured
- [ ] Monitoring and alerting operational
- [ ] Backup and recovery procedures tested

### Business Requirements
- [ ] Payment processing fully functional
- [ ] User onboarding flow tested
- [ ] Support procedures documented

## Post-Launch Monitoring

### Week 1
- [ ] Daily security monitoring reviews
- [ ] Payment processing health checks
- [ ] User feedback collection and analysis

### Month 1
- [ ] Security audit of production logs
- [ ] Performance optimization based on real usage
- [ ] P2 issue resolution planning

### Ongoing
- [ ] Regular security assessments
- [ ] Dependency updates and security patches
- [ ] Continuous monitoring and improvement

## Sign-off

**Security Review:** ⚠️ In Progress (8 issues remaining, 3 fixed)  
**Infrastructure Review:** ❌ Pending  
**Business Review:** ❌ Pending  

**Final Approval:** ⚠️ CONDITIONAL - Fix remaining P0 issues

---

**Prepared by:** Kiro (Senior Engineering Auditor)  
**Review Date:** December 25, 2025  
**Next Review:** After critical fixes implemented

## Related Documentation

- [[vulnerabilities|Known Vulnerabilities]] - Detailed vulnerability analysis
- [[../04-page-audits/focus|Focus Page Audit]] - Focus timer security issues
- [[../04-page-audits/billing|Billing Page Audit]] - Payment security issues
- [[../04-page-audits/habits|Habits Page Audit]] - Habit system security issues
- [[../06-launch/readiness|Launch Readiness Assessment]] - Overall launch status