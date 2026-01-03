# Critical Paths

**Last Updated:** December 25, 2025  
**Status:** Launch Priority Guide  
**Purpose:** Define what matters most for launch

## Overview

Not everything is equally important. This document identifies the critical user journeys that MUST work perfectly for launch.

---

## Path 1: Authentication → Dashboard

**Priority:** P0 - BLOCKING  
**Failure Impact:** Users cannot access app

### Flow
```
Login Page → Supabase Auth → Callback → Profile Check → Dashboard
```

### Components Involved
| Layer | Component |
|-------|-----------|
| Pages | `/login`, `/signup`, `/callback`, `/dashboard` |
| APIs | `/api/auth/*`, `/api/profile` |
| Services | Supabase Auth, profileService |
| Tables | `auth.users`, `profiles`, `user_rewards`, `user_settings` |

### Failure Scenarios
| Scenario | Impact | Detection |
|----------|--------|-----------|
| Auth callback fails | Cannot login | Error rate spike |
| Profile not created | Dashboard crashes | 500 errors |
| Rewards not initialized | XP/coins show 0 | User reports |

### Health Checks
- [ ] OAuth login works (Google, GitHub)
- [ ] Email/password login works
- [ ] New user profile auto-created
- [ ] Dashboard loads within 2s

---

## Path 2: Focus Timer → Habit Completion → Rewards

**Priority:** P0 - CORE FEATURE  
**Failure Impact:** Core gamification broken

### Flow
```
Start Focus → Complete Session → Select Habit → Award XP/Coins → Update Streak
```

### Components Involved
| Layer | Component |
|-------|-----------|
| Pages | `/focus`, `/habits` |
| APIs | `/api/focus/*`, `/api/habits/[id]/complete` |
| Services | focusService, habitService, rewardService |
| Tables | `focus_sessions`, `habits`, `habit_logs`, `user_rewards` |

### Failure Scenarios
| Scenario | Impact | Detection |
|----------|--------|-----------|
| Focus session not saved | Lost progress | User reports |
| Double XP awarded | Economy broken | Audit logs |
| Streak not updated | Motivation lost | User reports |
| Focus session reused | XP farming | Constraint violation |

### Health Checks
- [ ] Focus session starts and saves
- [ ] 95% elapsed time enforced
- [ ] Habit completion awards correct XP
- [ ] Focus session can only be used once
- [ ] Streak updates correctly

---

## Path 3: Billing → Plan Activation → Feature Access

**Priority:** P0 - REVENUE  
**Failure Impact:** Revenue loss, user trust broken

### Flow
```
Pricing Page → Create Order → Razorpay Payment → Verify Signature → Activate Plan → Unlock Features
```

### Components Involved
| Layer | Component |
|-------|-----------|
| Pages | `/billing`, `/pricing` |
| APIs | `/api/billing/create-order`, `/api/billing/verify` |
| Services | billingService |
| Tables | `orders`, `user_plans`, `profiles` |

### Failure Scenarios
| Scenario | Impact | Detection |
|----------|--------|-----------|
| Payment not verified | Money taken, no plan | Support tickets |
| Double plan activation | Revenue loss | Audit logs |
| Features not unlocked | User frustration | User reports |
| Signature bypass | Fraud | Security audit |

### Health Checks
- [ ] Order creation works
- [ ] Razorpay integration functional
- [ ] Signature verification strict
- [ ] Plan activates atomically
- [ ] Features unlock immediately

---

## Path 4: Admin → User Moderation

**Priority:** P1 - OPERATIONS  
**Failure Impact:** Cannot moderate abuse

### Flow
```
Admin Login → Admin Panel → Search User → View Details → Ban/Unban → Audit Log
```

### Components Involved
| Layer | Component |
|-------|-----------|
| Pages | `/admin/*` |
| APIs | `/api/admin/*` |
| Services | adminService |
| Tables | `profiles`, `admins`, audit tables |

### Failure Scenarios
| Scenario | Impact | Detection |
|----------|--------|-----------|
| Admin check bypassed | Security breach | Penetration test |
| Ban not enforced | Abuse continues | User reports |
| Audit log missing | No accountability | Compliance audit |

### Health Checks
- [ ] Only admins can access panel
- [ ] User search works
- [ ] Ban immediately blocks user
- [ ] All actions logged

---

## Path 5: Shop → Purchase → Inventory

**Priority:** P1 - ENGAGEMENT  
**Failure Impact:** Gamification broken

### Flow
```
Shop Page → Select Item → Check Balance → Purchase → Add to Inventory → Equip
```

### Components Involved
| Layer | Component |
|-------|-----------|
| Pages | `/shop` |
| APIs | `/api/shop/*`, `/api/inventory/*` |
| Services | shopService |
| Tables | `shop_items`, `user_inventory`, `user_rewards` |

### Failure Scenarios
| Scenario | Impact | Detection |
|----------|--------|-----------|
| Negative balance | Economy broken | Constraint violation |
| Item not added | User frustration | User reports |
| Double purchase | Coin loss | Audit logs |

### Health Checks
- [ ] Balance check before purchase
- [ ] Atomic purchase transaction
- [ ] Item appears in inventory
- [ ] Coins deducted correctly

---

## Launch Blocking Summary

| Path | Status | Blocking Issues |
|------|--------|-----------------|
| Auth → Dashboard | ✅ Ready | None |
| Focus → Rewards | ✅ Fixed | Race conditions fixed |
| Billing → Plan | ✅ Fixed | Signature verification fixed |
| Admin → Moderation | ✅ Ready | None |
| Shop → Purchase | ✅ Ready | None |

---

## Pre-Launch Verification

### Day Before Launch
- [ ] All critical paths tested end-to-end
- [ ] Load test completed (100 concurrent users)
- [ ] Payment test with real Razorpay account
- [ ] Admin panel accessible
- [ ] Monitoring dashboards ready

### Launch Day
- [ ] Monitor error rates (< 1%)
- [ ] Monitor response times (< 500ms)
- [ ] Monitor payment success rate (> 95%)
- [ ] Support team ready

### Post-Launch (24h)
- [ ] Review all error logs
- [ ] Check payment reconciliation
- [ ] Monitor user feedback
- [ ] Address any P0 issues immediately

---

## Related Documentation

- [[checklist|Launch Checklist]]
- [[readiness|Launch Readiness]]
- [[rollback|Rollback Procedures]]
- [[../05-security/checklist|Security Checklist]]
- [[../01-architecture/system-boundaries|System Boundaries]]

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025
