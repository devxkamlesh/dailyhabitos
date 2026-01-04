# Risk Register

**Last Updated:** December 25, 2025  
**Status:** Systemic Risk Awareness  
**Purpose:** Track known risks that require ongoing attention

## Overview

This is NOT a bug list. This is a register of systemic risks that could cause problems at scale or under specific conditions.

---

## Risk Categories

| Category | Description |
|----------|-------------|
| **Technical** | Architecture, performance, reliability |
| **Security** | Vulnerabilities, abuse vectors |
| **Business** | Revenue, user trust, compliance |
| **Operational** | Deployment, monitoring, support |

---

## Active Risks

### RISK-001: Race Conditions in Rewards

**Category:** Technical / Security  
**Probability:** Medium  
**Impact:** High  
**Status:** Mitigated (not eliminated)

**Description:**  
Concurrent requests can exploit timing gaps between check and update operations, potentially awarding double XP/coins.

**Mitigations Applied:**
- Unique constraint on `focus_session_id`
- Idempotency checks in habit completion
- Atomic order status updates

**Residual Risk:**  
Edge cases in high-concurrency scenarios may still exist.

**Detection Signals:**
- Audit logs showing duplicate rewards
- User reports of unexpected XP
- Database constraint violations

**Monitoring:**
- [ ] Alert on constraint violations
- [ ] Weekly audit of reward transactions

---

### RISK-002: Multi-Tab Focus Abuse

**Category:** Security  
**Probability:** Low  
**Impact:** Medium  
**Status:** Mitigated

**Description:**  
Users could open multiple browser tabs to start multiple focus sessions simultaneously, potentially gaming the system.

**Mitigations Applied:**
- Only one active session per user
- Previous session auto-cancelled on new start
- Focus session linked to habit completion

**Residual Risk:**  
Sophisticated users might find timing exploits.

**Detection Signals:**
- Multiple sessions started within seconds
- Unusual session patterns
- High session abandonment rate

**Monitoring:**
- [ ] Alert on rapid session creation
- [ ] Track session abandonment rate

---

### RISK-003: Billing Webhook Delays

**Category:** Business / Technical  
**Probability:** Medium  
**Impact:** High  
**Status:** Accepted

**Description:**  
Payment gateway webhooks may be delayed, causing users to see "payment pending" even after successful payment.

**Mitigations Applied:**
- Client-side verification endpoint
- Idempotent payment processing
- Order status polling

**Residual Risk:**  
Users may contact support during delays.

**Detection Signals:**
- Support tickets about payment status
- Long gaps between payment and plan activation
- Webhook delivery failures

**Monitoring:**
- [ ] Track webhook delivery times
- [ ] Alert on payment-to-activation delays > 5min

---

### RISK-004: Oracle Single-VM Failure

**Category:** Operational  
**Probability:** Low  
**Impact:** Critical  
**Status:** Accepted (for MVP)

**Description:**  
All services run on a single Oracle VM. VM failure = complete outage.

**Mitigations Applied:**
- Automated backups
- Documented recovery procedures
- Health monitoring

**Residual Risk:**  
Recovery time of 30-120 minutes during failure.

**Detection Signals:**
- Health check failures
- Uptime monitoring alerts
- User reports of downtime

**Monitoring:**
- [ ] External uptime monitoring
- [ ] Automated health checks every minute
- [ ] Alert on any downtime

**Future Mitigation:**
- Add standby VM (when budget allows)
- Implement auto-failover

---

### RISK-005: In-Memory Rate Limit Bypass

**Category:** Security  
**Probability:** Medium  
**Impact:** Medium  
**Status:** Mitigated

**Description:**  
Serverless environments spawn new instances, resetting in-memory rate limits.

**Mitigations Applied:**
- Database-backed rate limiting (migration 029)
- Fallback to in-memory with warning
- Rate limit table with atomic checks

**Residual Risk:**  
If database is slow, falls back to in-memory.

**Detection Signals:**
- Logs showing "falling back to in-memory"
- Unusual API traffic patterns
- Rate limit table not being updated

**Monitoring:**
- [ ] Alert on in-memory fallback in production
- [ ] Track rate limit hits per endpoint

---

### RISK-006: XP Economy Inflation

**Category:** Business  
**Probability:** Low  
**Impact:** Medium  
**Status:** Monitoring

**Description:**  
If XP is too easy to earn, levels become meaningless. If too hard, users disengage.

**Mitigations Applied:**
- Fixed XP per habit (10 base, 20 for focus)
- Streak bonuses capped
- Level curve increases exponentially

**Residual Risk:**  
May need rebalancing based on user data.

**Detection Signals:**
- Average level increasing too fast
- Users reaching max level quickly
- Low engagement despite high levels

**Monitoring:**
- [ ] Track average level over time
- [ ] Monitor XP distribution
- [ ] User engagement vs level correlation

---

### RISK-007: Data Migration Failure

**Category:** Operational  
**Probability:** Medium (during migration)  
**Impact:** Critical  
**Status:** Future Risk

**Description:**  
Migration from Supabase to Oracle PostgreSQL could fail or corrupt data.

**Mitigations Planned:**
- Test migration on copy of production data
- Rollback procedures documented
- Zero-downtime migration strategy

**Residual Risk:**  
Unknown edge cases in data transformation.

**Detection Signals:**
- Data integrity check failures
- User reports of missing data
- Foreign key violations

**Monitoring:**
- [ ] Pre-migration data checksums
- [ ] Post-migration validation scripts
- [ ] User data spot checks

---

### RISK-008: Third-Party Service Outage

**Category:** Operational  
**Probability:** Low  
**Impact:** High  
**Status:** Accepted

**Description:**  
Supabase Auth or Razorpay outage would block login or payments.

**Mitigations Applied:**
- Graceful error handling
- User-friendly error messages
- Status page monitoring

**Residual Risk:**  
Cannot process logins/payments during outage.

**Detection Signals:**
- Auth callback failures
- Payment creation failures
- Third-party status page alerts

**Monitoring:**
- [ ] Monitor Supabase status
- [ ] Monitor Razorpay status
- [ ] Alert on auth/payment failure spikes

---

## Risk Summary

| Risk ID | Risk | Probability | Impact | Status |
|---------|------|-------------|--------|--------|
| RISK-001 | Race conditions | Medium | High | Mitigated |
| RISK-002 | Multi-tab abuse | Low | Medium | Mitigated |
| RISK-003 | Webhook delays | Medium | High | Accepted |
| RISK-004 | Single VM failure | Low | Critical | Accepted |
| RISK-005 | Rate limit bypass | Medium | Medium | Mitigated |
| RISK-006 | XP inflation | Low | Medium | Monitoring |
| RISK-007 | Migration failure | Medium | Critical | Future |
| RISK-008 | Third-party outage | Low | High | Accepted |

---

## Risk Review Schedule

| Frequency | Action |
|-----------|--------|
| Weekly | Review detection signals |
| Monthly | Update risk status |
| Quarterly | Full risk assessment |
| Post-incident | Add new risks discovered |

---

## Adding New Risks

When adding a risk:
1. Assign unique ID (RISK-XXX)
2. Categorize (Technical/Security/Business/Operational)
3. Assess probability and impact
4. Document mitigations
5. Define detection signals
6. Set up monitoring

---

## Related Documentation

- [[checklist|Security Checklist]]
- [[vulnerabilities|Known Vulnerabilities]]
- [[../06-launch/critical-paths|Critical Paths]]
- [[../06-launch/rollback|Rollback Procedures]]
- [[../02-infrastructure/monitoring|Monitoring Setup]]

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025
