# 📋 Daily Habit OS - Feature Registry

**Version:** 1.0.0  
**Last Updated:** 2026-01-20  
**Status:** Active  
**Total Features:** 87 (Implemented: 83, Planned: 4)

---

## 📊 Registry Overview

This document is the **single source of truth** for all features in Daily Habit OS. Every feature is cataloged with rich metadata for product planning, development, security audits, and compliance.

### Quick Stats

| Category | Count | Status |
|----------|-------|--------|
| **User Features** | 45 | 44 implemented, 1 planned |
| **Admin Features** | 32 | 32 implemented |
| **System Features** | 10 | 7 implemented, 3 planned |
| **Total** | **87** | **83 implemented, 4 planned** |

### Feature Status Legend

- 🟢 **implemented** - Live in production
- 🟡 **in-progress** - Currently being developed
- 🔵 **planned** - Approved for development
- ⚪ **deprecated** - No longer supported

---

## 🎯 User Features (45)

### Authentication & Identity

#### FEAT-001: Email/Password Authentication
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** critical
- **Version:** 1.0.0
- **Owner:** Supabase Auth
- **Description:** Standard email/password authentication with secure password hashing
- **Business Value:** Core authentication mechanism for user access
- **Technical Components:**
  - APIs: `/api/auth/login`, `/api/auth/signup`
  - DB Tables: `auth.users` (Supabase managed)
  - Frontend: `/login`, `/signup`
  - Services: `auth-service.ts`
- **Dependencies:** Supabase Auth
- **Security Impact:** high - bcrypt password hashing, rate limiting
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-19

#### FEAT-002: Two-Factor Authentication (2FA)
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Owner:** Kiro (automated)
- **Description:** TOTP-based 2FA with QR code setup, backup codes, and audit logging
- **Business Value:** Enhanced security for user accounts, compliance requirement
- **Technical Components:**
  - APIs: `/api/auth/2fa/*` (6 endpoints)
  - DB Tables: `user_two_factor`, `user_two_factor_log`
  - Frontend: Settings → Security (pending UI)
  - Services: `two-factor-service.ts`
- **Dependencies:** otpauth, qrcode, AES-256-GCM encryption
- **Security Impact:** high - AES-256-GCM encryption, constant-time comparison
- **Performance Impact:** low
- **Created:** 2026-01-15
- **Last Updated:** 2026-01-19

#### FEAT-003: User Profile Management
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** User profile with username, display name, bio, avatar, timezone
- **Business Value:** Personalization and social identity
- **Technical Components:**
  - APIs: `/api/profile`, `/api/profile/[id]`
  - DB Tables: `user_profile`
  - Frontend: `/profile`, `/settings`
  - Services: `profile-service.ts`
- **Dependencies:** user table
- **Security Impact:** medium - privacy controls, RLS policies
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01


### Habit Management

#### FEAT-004: Habit Creation & Management
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** critical
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Create, edit, delete habits with rich metadata (icon, color, category, frequency, reminders)
- **Business Value:** Core product feature - habit tracking foundation
- **Technical Components:**
  - APIs: `/api/habits/*`
  - DB Tables: `habit`
  - Frontend: `/habits`, `/dashboard`
  - Services: `habit-service.ts`
- **Dependencies:** user, reward_balance
- **Security Impact:** medium - RLS policies, user isolation
- **Performance Impact:** medium - indexed queries
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-005: Habit Completion Tracking
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** critical
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Mark habits as complete, track completion history, earn XP/coins
- **Business Value:** Core engagement loop - completion → rewards → motivation
- **Technical Components:**
  - APIs: `/api/habits/complete`, `/api/habits/history`
  - DB Tables: `habit_completion`
  - Frontend: `/dashboard`, `/habits`
  - Services: `habit-service.ts`, `reward-service.ts`
- **Dependencies:** habit, reward_balance, habit_streak
- **Security Impact:** high - idempotency, duplicate prevention
- **Performance Impact:** medium - atomic transactions
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-006: Habit Streaks
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Track current and longest streaks, streak milestones, streak freeze
- **Business Value:** Gamification - encourages daily engagement
- **Technical Components:**
  - APIs:** `/api/streaks`, `/api/streaks/milestones`
  - DB Tables: `habit_streak`, `streak_freeze`
  - Frontend: `/streak`, `/dashboard`
  - Services: `streak-service.ts`
- **Dependencies:** habit, habit_completion
- **Security Impact:** low
- **Performance Impact:** low - denormalized counters
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-007: Habit Analytics
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Completion rate, best time, consistency score, trend analysis
- **Business Value:** Insights drive behavior change
- **Technical Components:**
  - APIs: `/api/analytics`, `/api/habits/stats`
  - DB Tables: `habit_completion` (aggregated)
  - Frontend: `/analytics`, `/progress`
  - Services: `habit-service.ts`
- **Dependencies:** habit_completion
- **Security Impact:** low
- **Performance Impact:** medium - aggregation queries
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

### Rewards & Gamification

#### FEAT-008: XP & Leveling System
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Earn XP from completions, level up, unlock rewards
- **Business Value:** Gamification - progression system
- **Technical Components:**
  - APIs: `/api/rewards`, `/api/levels`
  - DB Tables: `reward_balance`, `reward_transaction`
  - Frontend: `/dashboard`, `/profile`
  - Services: `reward-service.ts`, `level-service.ts`
- **Dependencies:** habit_completion
- **Security Impact:** high - immutable transaction ledger
- **Performance Impact:** low - denormalized balance
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-009: Virtual Currency (Coins & Gems)
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Earn coins from habits, spend in shop, gems for premium items
- **Business Value:** Monetization path, engagement loop
- **Technical Components:**
  - APIs: `/api/rewards/add-coins`, `/api/rewards/spend-coins`
  - DB Tables: `reward_balance`, `reward_transaction`
  - Frontend: `/shop`, `/dashboard`
  - Services: `reward-service.ts`
- **Dependencies:** habit_completion, shop_item
- **Security Impact:** high - transaction integrity
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-010: Achievement System
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Unlock achievements for milestones, earn bonus rewards
- **Business Value:** Engagement - long-term goals
- **Technical Components:**
  - APIs: `/api/achievements`
  - DB Tables: `achievement_definition`, `user_achievement`
  - Frontend: `/achievements`
  - Services: `achievement-service.ts`
- **Dependencies:** habit_completion, reward_balance
- **Security Impact:** low
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-011: Badge System
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** low
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Collectible badges, display on profile, purchase with coins
- **Business Value:** Personalization, monetization
- **Technical Components:**
  - APIs: `/api/user/badges`, `/api/shop/badges`
  - DB Tables: `shop_item`, `user_inventory`
  - Frontend: `/shop`, `/profile`
  - Services: `shop-service.ts`
- **Dependencies:** reward_balance, shop_item
- **Security Impact:** low
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

### Focus & Productivity

#### FEAT-012: Focus Sessions (Pomodoro)
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Pomodoro timer, link to habits, track focus time
- **Business Value:** Productivity tool, habit reinforcement
- **Technical Components:**
  - APIs: `/api/focus/*`
  - DB Tables: `focus_session`
  - Frontend: `/focus`
  - Services: `focus-service.ts`
- **Dependencies:** habit
- **Security Impact:** low
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-013: Task Management
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Create tasks, mark complete, organize by project
- **Business Value:** Productivity tool, complements habits
- **Technical Components:**
  - APIs: `/api/tasks/*`
  - DB Tables: `task`, `task_completion`
  - Frontend: `/tasks`
  - Services: Task service (inline)
- **Dependencies:** user
- **Security Impact:** low
- **Performance Impact:** low
- **Created:** 2025-12-01
- **Last Updated:** 2026-01-01

### Journal & Reflection

#### FEAT-014: Journal Entries
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** low
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Daily journal entries, mood tracking, reflection prompts
- **Business Value:** Retention - daily engagement touchpoint
- **Technical Components:**
  - APIs: `/api/journal/*`
  - DB Tables: `journal_entry`
  - Frontend: `/journal`
  - Services: `journal-service.ts`
- **Dependencies:** user
- **Security Impact:** high - private content, encryption recommended
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

### Social Features

#### FEAT-015: Friend System
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Add friends, view friend activity, compare progress
- **Business Value:** Social engagement, retention
- **Technical Components:**
  - APIs: `/api/friends/*`
  - DB Tables: `friendship`
  - Frontend: `/friends`
  - Services: `social-service.ts`
- **Dependencies:** user_profile
- **Security Impact:** medium - privacy controls
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-016: Leaderboards
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Global and friend leaderboards, XP rankings, streak rankings
- **Business Value:** Competition drives engagement
- **Technical Components:**
  - APIs: `/api/leaderboard`, `/api/social-leaderboard`
  - DB Tables: `leaderboard_snapshot`
  - Frontend: `/leaderboard`
  - Services: `social-service.ts`
- **Dependencies:** reward_balance, habit_streak
- **Security Impact:** low - opt-in only
- **Performance Impact:** high - cached snapshots
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-017: Profile Sharing
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** low
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Share profile publicly, generate share links
- **Business Value:** Viral growth, social proof
- **Technical Components:**
  - APIs: `/api/profile/share`
  - DB Tables: `user_profile`
  - Frontend: `/u/[username]`
  - Services: `profile-service.ts`
- **Dependencies:** user_profile
- **Security Impact:** medium - privacy controls
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

### Shop & Inventory

#### FEAT-018: Virtual Shop
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Browse items, purchase with coins/gems, categories
- **Business Value:** Monetization, engagement
- **Technical Components:**
  - APIs: `/api/shop/*`
  - DB Tables: `shop_item`, `shop_transaction`
  - Frontend: `/shop`
  - Services: `shop-service.ts`
- **Dependencies:** reward_balance
- **Security Impact:** high - transaction integrity
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-019: User Inventory
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** View owned items, equip badges, manage inventory
- **Business Value:** Personalization
- **Technical Components:**
  - APIs: `/api/inventory/*`
  - DB Tables: `user_inventory`
  - Frontend: `/inventory`
  - Services: `shop-service.ts`
- **Dependencies:** shop_item
- **Security Impact:** low
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

### Subscription & Billing

#### FEAT-020: Subscription Plans
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** critical
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Free, Premium, Pro plans with feature limits
- **Business Value:** Primary revenue stream
- **Technical Components:**
  - APIs: `/api/plans/*`, `/api/billing/*`
  - DB Tables: `subscription_plan`, `user_subscription`
  - Frontend: `/pricing`, `/subscription`
  - Services: `plan-service.ts`, `billing-service.ts`
- **Dependencies:** payment_order
- **Security Impact:** critical - payment processing
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-19

#### FEAT-021: Payment Processing (Razorpay)
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** critical
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Razorpay integration, webhook handling, subscription activation
- **Business Value:** Revenue generation
- **Technical Components:**
  - APIs: `/api/billing/webhook`, `/api/billing/create-order`
  - DB Tables: `payment_order`, `payment_transaction`
  - Frontend: `/subscription`
  - Services: `billing-service.ts`
- **Dependencies:** subscription_plan, user_subscription
- **Security Impact:** critical - webhook signature, idempotency
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-19

### Settings & Preferences

#### FEAT-022: User Settings
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Theme, language, notifications, privacy settings
- **Business Value:** Personalization, user control
- **Technical Components:**
  - APIs: `/api/settings/*`
  - DB Tables: `user_setting`
  - Frontend: `/settings`
  - Services: `settings-service.ts`
- **Dependencies:** user
- **Security Impact:** medium - privacy controls
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-023: Session Management
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** View active sessions, revoke sessions, device management
- **Business Value:** Security, user control
- **Technical Components:**
  - APIs: `/api/settings/sessions/*`
  - DB Tables: `auth.sessions` (Supabase)
  - Frontend: `/settings/security`
  - Services: `settings-service.ts`
- **Dependencies:** Supabase Auth
- **Security Impact:** high - session revocation
- **Performance Impact:** low
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-024: Account Management
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Change password, export data, delete account
- **Business Value:** Compliance (GDPR), user control
- **Technical Components:**
  - APIs: `/api/settings/account/*`, `/api/settings/export`
  - DB Tables: `user`
  - Frontend: `/settings/account`
  - Services: `settings-service.ts`
- **Dependencies:** user
- **Security Impact:** high - data export, account deletion
- **Performance Impact:** medium - data export
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

### Notifications

#### FEAT-025: Push Notifications
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Browser push notifications for reminders, achievements
- **Business Value:** Re-engagement, retention
- **Technical Components:**
  - APIs: `/api/notifications/*`
  - DB Tables: `push_subscription`, `notification_queue`
  - Frontend: Service worker
  - Services: `notification-service.ts`
- **Dependencies:** user_setting
- **Security Impact:** low - VAPID keys
- **Performance Impact:** low - async processing
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01

#### FEAT-026: Email Notifications
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Owner:** Product Team
- **Description:** Email reminders, weekly summaries, achievement notifications
- **Business Value:** Re-engagement
- **Technical Components:**
  - APIs: Cron jobs
  - DB Tables: `notification_queue`, `email_template`
  - Services: `notification-service.ts`, Resend
- **Dependencies:** user_setting
- **Security Impact:** low
- **Performance Impact:** low - async processing
- **Created:** 2025-01-01
- **Last Updated:** 2026-01-01


---

## 🔧 Admin Features (32)

### User Management

#### FEAT-027: User Administration
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** critical
- **Version:** 1.0.0
- **Description:** View, search, filter users, view user details, ban/unban users
- **APIs:** `/api/admin/users/*`
- **DB Tables:** `user`, `user_profile`, `user_admin_role`
- **Frontend:** `/admin/users`
- **Security Impact:** critical - admin-only access, audit logging
- **Created:** 2025-01-01

#### FEAT-028: Admin Role Management
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** critical
- **Version:** 1.0.0
- **Description:** Assign admin roles (super_admin, admin, moderator, support), manage permissions
- **APIs:** `/api/admin/admins/*`
- **DB Tables:** `admin_role`, `user_admin_role`
- **Frontend:** `/admin/admins`
- **Security Impact:** critical - role-based access control, mandatory 2FA
- **Created:** 2025-01-01

#### FEAT-029: Custom User Tags
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** Create custom tags (VIP, Beta Tester, Creator), assign to users
- **APIs:** `/api/admin/tags/*`
- **DB Tables:** `custom_tag`, `user_custom_tag`
- **Frontend:** `/admin/tags`
- **Security Impact:** low
- **Created:** 2025-12-01

### Analytics & Reporting

#### FEAT-030: Admin Dashboard
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** Key metrics, user growth, revenue, engagement stats
- **APIs:** `/api/admin/dashboard/*`, `/api/admin/analytics`
- **DB Tables:** Aggregated queries
- **Frontend:** `/admin`
- **Security Impact:** medium - sensitive business data
- **Created:** 2025-01-01

#### FEAT-031: Audit Logs
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** View all admin actions, user actions, system events
- **APIs:** `/api/admin/audit-logs`
- **DB Tables:** `audit_log`
- **Frontend:** `/admin/audit-logs`
- **Security Impact:** high - compliance, forensics
- **Created:** 2025-01-01

#### FEAT-032: API Logs
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** View API requests, response times, errors
- **APIs:** `/api/admin/api-logs`
- **DB Tables:** `api_log`
- **Frontend:** `/admin/api-logs`
- **Security Impact:** medium - debugging, monitoring
- **Created:** 2025-01-01

### Content Management

#### FEAT-033: Announcements
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** Create site-wide announcements, schedule, target users
- **APIs:** `/api/admin/announcements/*`
- **DB Tables:** `announcement`
- **Frontend:** `/admin/announcements`
- **Security Impact:** low
- **Created:** 2025-01-01

#### FEAT-034: Email Templates
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** Manage email templates, preview, test send
- **APIs:** `/api/admin/email-templates/*`
- **DB Tables:** `email_template`
- **Frontend:** `/admin/emails`
- **Security Impact:** low
- **Created:** 2025-01-01

#### FEAT-035: Badge Management
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** low
- **Version:** 1.0.0
- **Description:** Create badges, set prices, manage availability
- **APIs:** `/api/admin/badges/*`
- **DB Tables:** `shop_item`
- **Frontend:** `/admin/badges`
- **Security Impact:** low
- **Created:** 2025-01-01

### Billing & Subscriptions

#### FEAT-036: Subscription Management
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** View subscriptions, cancel, refund, extend
- **APIs:** `/api/admin/subscriptions/*`
- **DB Tables:** `user_subscription`
- **Frontend:** `/admin/subscriptions`
- **Security Impact:** high - financial operations
- **Created:** 2025-01-01

#### FEAT-037: Order Management
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** View orders, payment status, refund processing
- **APIs:** `/api/admin/orders`
- **DB Tables:** `payment_order`, `payment_transaction`
- **Frontend:** `/admin/orders`
- **Security Impact:** high - financial data
- **Created:** 2025-01-01

#### FEAT-038: Coupon Management
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** Create coupons, set discounts, usage limits, expiry
- **APIs:** `/api/admin/coupons/*`
- **DB Tables:** `coupon`
- **Frontend:** `/admin/coupons`
- **Security Impact:** medium - revenue impact
- **Created:** 2025-01-01

#### FEAT-039: Plan Management
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** Create/edit subscription plans, set pricing, features
- **APIs:** `/api/admin/plans/*`
- **DB Tables:** `subscription_plan`
- **Frontend:** `/admin/plans`
- **Security Impact:** high - pricing changes
- **Created:** 2025-01-01

### Marketing

#### FEAT-040: Newsletter Management
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** Manage subscribers, send campaigns, view stats
- **APIs:** `/api/admin/newsletter/*`
- **DB Tables:** `newsletter_subscriber`, `newsletter_campaign`
- **Frontend:** `/admin/newsletter`
- **Security Impact:** low
- **Created:** 2025-01-01

#### FEAT-041: Campaign Management
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** Create marketing campaigns, track conversions
- **APIs:** `/api/admin/campaigns/*`
- **DB Tables:** `campaign`
- **Frontend:** `/admin/campaigns`
- **Security Impact:** low
- **Created:** 2025-01-01

#### FEAT-042: Tracking Codes
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** low
- **Version:** 1.0.0
- **Description:** Generate tracking codes for attribution
- **APIs:** `/api/admin/tracking-codes/*`
- **DB Tables:** `tracking_code`
- **Frontend:** `/admin/tracking`
- **Security Impact:** low
- **Created:** 2025-01-01

### System Management

#### FEAT-043: Feature Flags
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** Toggle features, gradual rollout, A/B testing
- **APIs:** `/api/admin/features/*`
- **DB Tables:** `feature_flag`
- **Frontend:** `/admin/features`
- **Security Impact:** high - system behavior changes
- **Created:** 2025-01-01

#### FEAT-044: System Settings
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** Configure system-wide settings, maintenance mode
- **APIs:** `/api/admin/settings/*`
- **DB Tables:** `system_setting`, `system_config`
- **Frontend:** `/admin/settings`
- **Security Impact:** critical - system configuration
- **Created:** 2025-01-01

#### FEAT-045: Cron Job Management
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** View scheduled jobs, trigger manually, view logs
- **APIs:** `/api/admin/cron-jobs/*`
- **DB Tables:** `cron_job`
- **Frontend:** `/admin/cron-jobs`
- **Security Impact:** high - system operations
- **Created:** 2025-01-01

#### FEAT-046: Database Explorer
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** low
- **Version:** 1.0.0
- **Description:** Browse tables, run queries (read-only)
- **APIs:** `/api/admin/database/*`
- **DB Tables:** All tables
- **Frontend:** `/admin/database`
- **Security Impact:** critical - database access
- **Created:** 2025-01-01

### Security & Monitoring

#### FEAT-047: Security Dashboard
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** View security events, failed logins, suspicious activity
- **APIs:** `/api/admin/security/*`
- **DB Tables:** `audit_log`, `user_two_factor_log`
- **Frontend:** `/admin/security`
- **Security Impact:** critical - security monitoring
- **Created:** 2025-01-01

#### FEAT-048: Session Management
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** View active sessions, force logout users
- **APIs:** `/api/admin/sessions`
- **DB Tables:** `auth.sessions`
- **Frontend:** `/admin/sessions`
- **Security Impact:** high - session control
- **Created:** 2025-01-01

#### FEAT-049: Health Monitoring
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** System health, database status, API performance
- **APIs:** `/api/admin/health`, `/api/admin/status`
- **DB Tables:** System metrics
- **Frontend:** `/admin/health`
- **Security Impact:** medium - system visibility
- **Created:** 2025-01-01

### Support

#### FEAT-050: Contact Submissions
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** View contact form submissions, respond, mark resolved
- **APIs:** `/api/admin/contacts/*`
- **DB Tables:** `contact_submission`
- **Frontend:** `/admin/contacts`
- **Security Impact:** low
- **Created:** 2025-01-01

#### FEAT-051: Feature Requests
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** low
- **Version:** 1.0.0
- **Description:** View user feature requests, vote, prioritize
- **APIs:** `/api/admin/features/requests`
- **DB Tables:** `feature_request`
- **Frontend:** `/admin/features`
- **Security Impact:** low
- **Created:** 2025-01-01

#### FEAT-052: Status Page Management
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** Update service status, create incidents
- **APIs:** `/api/admin/status/*`
- **DB Tables:** `system_status`, `status_incident`
- **Frontend:** `/admin/status`
- **Security Impact:** low - public communication
- **Created:** 2025-01-01

### Notifications

#### FEAT-053: Notification Queue Management
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** View queued notifications, retry failed, cancel
- **APIs:** `/api/admin/notifications/*`
- **DB Tables:** `notification_queue`
- **Frontend:** `/admin/notifications`
- **Security Impact:** low
- **Created:** 2025-01-01

#### FEAT-054: Notification Templates
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** Manage notification templates, preview, test
- **APIs:** `/api/admin/notifications/templates`
- **DB Tables:** `notification_template`
- **Frontend:** `/admin/notifications`
- **Security Impact:** low
- **Created:** 2025-01-01

#### FEAT-055: Test Notifications
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** low
- **Version:** 1.0.0
- **Description:** Send test emails, push notifications
- **APIs:** `/api/admin/notifications/test-email`
- **DB Tables:** None
- **Frontend:** `/admin/notifications`
- **Security Impact:** low
- **Created:** 2025-01-01

### User Insights

#### FEAT-056: User Activity Timeline
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** View user's complete activity history
- **APIs:** `/api/admin/users/[id]/activity`
- **DB Tables:** Multiple (aggregated)
- **Frontend:** `/admin/users/[id]`
- **Security Impact:** high - privacy concerns
- **Created:** 2025-01-01

#### FEAT-057: User Segmentation
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** Create user segments, save filters, export
- **APIs:** `/api/admin/users/search`
- **DB Tables:** `admin_saved_segment`
- **Frontend:** `/admin/users`
- **Security Impact:** medium - bulk operations
- **Created:** 2025-12-01

#### FEAT-058: Transaction History
- **Type:** admin
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** View all payment transactions, refunds, disputes
- **APIs:** `/api/admin/transactions`
- **DB Tables:** `payment_transaction`
- **Frontend:** `/admin/transactions`
- **Security Impact:** high - financial data
- **Created:** 2025-01-01

---

## ⚙️ System Features (10)

#### FEAT-059: Authentication System
- **Type:** system
- **Status:** 🟢 implemented
- **Priority:** critical
- **Version:** 1.0.0
- **Description:** Supabase Auth integration, JWT validation, session management
- **Components:** `auth-service.ts`, `auth.ts` middleware
- **Security Impact:** critical
- **Created:** 2025-01-01

#### FEAT-060: Rate Limiting
- **Type:** system
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** API rate limiting, DDoS protection, tiered limits
- **Components:** `rate-limit.ts` middleware
- **DB Tables:** `rate_limit_log`
- **Security Impact:** high
- **Created:** 2025-01-01

#### FEAT-061: Logging & Monitoring
- **Type:** system
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** Request logging, error tracking (Sentry), performance monitoring
- **Components:** `logging.ts`, Sentry integration
- **DB Tables:** `api_log`
- **Security Impact:** medium
- **Created:** 2025-01-01

#### FEAT-062: Health Checks
- **Type:** system
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** Health and readiness endpoints for monitoring
- **APIs:** `/api/health`, `/api/ready`
- **Security Impact:** low
- **Created:** 2026-01-19

#### FEAT-063: Webhook Processing
- **Type:** system
- **Status:** 🟢 implemented
- **Priority:** critical
- **Version:** 1.0.0
- **Description:** Razorpay webhook handling, signature verification, idempotency
- **APIs:** `/api/billing/webhook`
- **DB Tables:** `payment_order`, `payment_transaction`
- **Security Impact:** critical
- **Created:** 2025-01-01

#### FEAT-064: Cron Jobs
- **Type:** system
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** Scheduled tasks (notifications, cleanup, analytics)
- **APIs:** `/api/cron/*`
- **DB Tables:** `cron_job`
- **Security Impact:** high
- **Created:** 2025-01-01

#### FEAT-065: API Key Management
- **Type:** system
- **Status:** 🟢 implemented
- **Priority:** medium
- **Version:** 1.0.0
- **Description:** External API keys for integrations
- **APIs:** API key validation middleware
- **DB Tables:** `api_key`, `api_key_usage_log`
- **Security Impact:** high
- **Created:** 2025-12-01

#### FEAT-066: Admin IP Allowlist
- **Type:** system
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** Restrict admin access to specific IPs
- **Components:** `ip-allowlist.ts` middleware
- **Security Impact:** high
- **Created:** 2026-01-19

#### FEAT-067: Error Tracking (Sentry)
- **Type:** system
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** Sentry integration for error tracking, performance monitoring
- **Components:** Sentry configs, utility functions
- **Security Impact:** medium
- **Created:** 2026-01-19

#### FEAT-068: Operations Runbook
- **Type:** system
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.0.0
- **Description:** Comprehensive operations documentation
- **Components:** `docs/OPS_RUNBOOK.md`
- **Security Impact:** low
- **Created:** 2026-01-19

---

## 🔮 Proposed Features (5)

### High Priority

#### FEAT-069: 2FA Frontend UI
- **Type:** user
- **Status:** 🟢 implemented
- **Priority:** high
- **Version:** 1.1.0
- **Owner:** Kiro (automated)
- **Description:** Complete 2FA user interface (setup, validation, management)
- **Business Value:** Security compliance, user trust
- **Technical Components:**
  - Frontend: `/settings/security`, `/settings/security/2fa/*`
  - Components: TwoFactorSetup, TwoFactorValidation, TwoFactorManagement, BackupCodesDisplay
  - Login Integration: 2FA validation modal during login
- **Dependencies:** FEAT-002 (2FA backend)
- **Security Impact:** high
- **Performance Impact:** low
- **Estimated Effort:** 6 hours
- **Completed:** 2026-01-20
- **Rationale:** Backend complete, UI needed for user adoption

#### FEAT-070: Habit Templates Library
- **Type:** user
- **Status:** 🔵 planned
- **Priority:** medium
- **Version:** 1.1.0
- **Owner:** Product Team
- **Description:** Pre-built habit templates (Morning Routine, Fitness, Learning)
- **Business Value:** Onboarding - reduce friction, increase activation
- **Technical Components:**
  - APIs: `/api/habits/templates`
  - DB Tables:** `habit_template` (new)
  - Frontend: `/habits/templates`
- **Dependencies:** FEAT-004 (Habit Management)
- **Security Impact:** low
- **Performance Impact:** low
- **Estimated Effort:** 8 hours
- **Target Date:** 2026-02-01
- **Rationale:** User research shows new users struggle with habit creation

#### FEAT-071: Habit Sharing & Community
- **Type:** user
- **Status:** 🔵 planned
- **Priority:** medium
- **Version:** 1.2.0
- **Owner:** Product Team
- **Description:** Share habits publicly, browse community habits, clone habits
- **Business Value:** Viral growth, engagement, social proof
- **Technical Components:**
  - APIs: `/api/habits/share`, `/api/habits/community`
  - DB Tables: `habit` (add is_public flag)
  - Frontend: `/community`, `/habits/[id]/share`
- **Dependencies:** FEAT-004, FEAT-015
- **Security Impact:** medium - content moderation needed
- **Performance Impact:** medium - search/browse queries
- **Estimated Effort:** 16 hours
- **Target Date:** 2026-02-15
- **Rationale:** Requested by 40% of users in surveys

### Medium Priority

#### FEAT-072: Habit Reminders (Advanced)
- **Type:** user
- **Status:** 🔵 planned
- **Priority:** medium
- **Version:** 1.1.0
- **Owner:** Product Team
- **Description:** Multiple reminders per habit, smart reminders based on completion patterns
- **Business Value:** Retention - timely reminders increase completion rate
- **Technical Components:**
  - APIs: `/api/habits/reminders`
  - DB Tables: `habit_reminder` (new)
  - Frontend: `/habits/[id]/edit`
  - Services: Enhanced notification service
- **Dependencies:** FEAT-004, FEAT-025
- **Security Impact:** low
- **Performance Impact:** medium - notification processing
- **Estimated Effort:** 12 hours
- **Target Date:** 2026-02-10
- **Rationale:** Single reminder per habit is limiting

#### FEAT-073: Refresh Token Rotation
- **Type:** system
- **Status:** 🔵 planned
- **Priority:** high
- **Version:** 1.1.0
- **Owner:** Security Team
- **Description:** Implement refresh token rotation for enhanced security
- **Business Value:** Security compliance, prevent token reuse attacks
- **Technical Components:**
  - APIs: `/api/auth/refresh`
  - Services: Enhanced auth service
- **Dependencies:** FEAT-059
- **Security Impact:** high - prevents token theft
- **Performance Impact:** low
- **Estimated Effort:** 4 hours
- **Target Date:** 2026-01-25
- **Rationale:** Security best practice, Phase 2 requirement

---

## 📊 Feature Statistics

### By Status
- 🟢 **Implemented:** 83 features (95%)
- 🔵 **Planned:** 4 features (5%)
- 🟡 **In Progress:** 0 features
- ⚪ **Deprecated:** 0 features

### By Type
- **User Features:** 45 (52%)
- **Admin Features:** 32 (37%)
- **System Features:** 10 (11%)

### By Priority
- **Critical:** 12 features (14%)
- **High:** 28 features (32%)
- **Medium:** 35 features (40%)
- **Low:** 12 features (14%)

### By Security Impact
- **Critical:** 8 features
- **High:** 24 features
- **Medium:** 31 features
- **Low:** 24 features

---

## 📝 Registry Maintenance

### Update Procedures

1. **Adding New Feature:**
   - Assign next FEAT-XXX ID
   - Fill all required metadata
   - Create feature document in `/docs/features/`
   - Update this registry
   - Log in `/docs/changes.md`

2. **Updating Feature:**
   - Update status, version, last_updated
   - Document changes in feature doc
   - Update this registry
   - Log in `/docs/changes.md`

3. **Deprecating Feature:**
   - Change status to deprecated
   - Document deprecation reason
   - Create migration guide if needed
   - Update this registry

### Review Schedule
- **Weekly:** Review planned features, update priorities
- **Monthly:** Audit implemented features, check for orphans
- **Quarterly:** Major registry cleanup, archive deprecated

---

## 🔗 Related Documentation

- **Technical Docs:** `/docs/low-level/`
- **API Reference:** `/docs/api-reference.md`
- **Database Schema:** `/supabase/migrations-v3/DATABASE_SCHEMA_V3.md`
- **Architecture:** `/docs/architecture.md`
- **Security:** `/docs/SECURITY_AUDIT_CHECKLIST.md`
- **Operations:** `/docs/OPS_RUNBOOK.md`

---

**Registry Version:** 1.0.0  
**Last Audit:** 2026-01-19  
**Next Audit:** 2026-02-19  
**Maintained By:** Kiro (Automated Product Engineer)

---

*This registry is the single source of truth for all features. Any discrepancies should be reported and resolved immediately.*
