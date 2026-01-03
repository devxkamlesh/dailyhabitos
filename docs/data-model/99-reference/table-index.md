# Table Index (A-Z)

**Last Updated:** December 27, 2025  
**Total Tables:** 28  
**Purpose:** Complete alphabetical index of all database tables with quick reference

---

## All Tables (A-Z)

| # | Table Name | Domain | Type | Documentation |
|---|------------|--------|------|---------------|
| 1 | achievement_definition | Rewards | Admin-owned | [[data-model/03-rewards/achievements|Achievements]] |
| 2 | admin_role | Admin | System | [[data-model/09-admin/admin-roles|Admin Roles]] |
| 3 | analytics_event | Audit | Immutable | [[data-model/11-audit/analytics-event|Analytics Event]] |
| 4 | audit_log | Audit | Immutable | [[data-model/11-audit/audit-log|Audit Log]] |
| 5 | feature_flag | Admin | Admin-owned | [[data-model/09-admin/feature-flags|Feature Flags]] |
| 6 | focus_session | Focus | User-owned | [[data-model/04-focus/focus-session|Focus Session]] |
| 7 | friendship | Social | User-owned | [[data-model/07-social/friendship|Friendship]] |
| 8 | habit | Habits | User-owned | [[data-model/02-habits/habit|Habit]] |
| 9 | habit_completion | Habits | Immutable | [[data-model/02-habits/habit-completion|Habit Completion]] |
| 10 | habit_streak | Habits | System-derived | [[data-model/02-habits/habit-streak|Habit Streak]] |
| 11 | journal_entry | Journal | User-owned | [[data-model/05-journal/journal-entry|Journal Entry]] |
| 12 | leaderboard_snapshot | Social | System-derived | [[data-model/07-social/leaderboard|Leaderboard]] |
| 13 | notification | Notifications | System-owned | [[data-model/10-notifications/notification|Notification]] |
| 14 | payment_order | Billing | System-owned | [[data-model/08-billing/payment|Payment]] |
| 15 | payment_transaction | Billing | Immutable | [[data-model/08-billing/payment|Payment]] |
| 16 | reward_balance | Rewards | System-owned | [[data-model/03-rewards/reward-balance|Reward Balance]] |
| 17 | reward_transaction | Rewards | Immutable | [[data-model/03-rewards/reward-transaction|Reward Transaction]] |
| 18 | shop_item | Shop | Admin-owned | [[data-model/06-shop/shop-item|Shop Item]] |
| 19 | shop_transaction | Shop | Immutable | [[data-model/06-shop/shop-transaction|Shop Transaction]] |
| 20 | streak_freeze | Habits | User-owned | [[data-model/02-habits/streak-freeze|Streak Freeze]] |
| 21 | subscription_plan | Billing | Admin-owned | [[data-model/08-billing/subscription-plan|Subscription Plan]] |
| 22 | system_config | Admin | Admin-owned | [[data-model/09-admin/system-config|System Config]] |
| 23 | user | Identity | System | [[data-model/01-user-core/user|User]] |
| 24 | user_achievement | Rewards | Immutable | [[data-model/03-rewards/achievements|Achievements]] |
| 25 | user_admin_role | Admin | System | [[data-model/09-admin/admin-roles|Admin Roles]] |
| 26 | user_ban_history | Admin | Immutable | [[data-model/09-admin/user-ban|User Ban]] |
| 27 | user_inventory | Shop | System-owned | [[data-model/06-shop/user-inventory|User Inventory]] |
| 28 | user_profile | Identity | User-owned | [[data-model/01-user-core/user-profile|User Profile]] |
| 29 | user_setting | Identity | User-owned | [[data-model/01-user-core/user-settings|User Settings]] |
| 30 | user_subscription | Billing | System-owned | [[data-model/08-billing/user-subscription|User Subscription]] |

---

## Tables by Domain

### Identity (3 tables)
- [[data-model/01-user-core/user|user]] - Root identity
- [[data-model/01-user-core/user-profile|user_profile]] - Display info
- [[data-model/01-user-core/user-settings|user_setting]] - Preferences

### Habits (4 tables)
- [[data-model/02-habits/habit|habit]] - Habit definitions
- [[data-model/02-habits/habit-completion|habit_completion]] - Completion records
- [[data-model/02-habits/habit-streak|habit_streak]] - Streak cache
- [[data-model/02-habits/streak-freeze|streak_freeze]] - Streak protection

### Rewards (4 tables)
- [[data-model/03-rewards/reward-balance|reward_balance]] - XP, coins, gems, level
- [[data-model/03-rewards/reward-transaction|reward_transaction]] - Balance ledger
- [[data-model/03-rewards/achievements|achievement_definition]] - Achievement definitions
- [[data-model/03-rewards/achievements|user_achievement]] - Earned achievements

### Focus (1 table)
- [[data-model/04-focus/focus-session|focus_session]] - Pomodoro sessions

### Journal (1 table)
- [[data-model/05-journal/journal-entry|journal_entry]] - Daily reflections

### Shop (3 tables)
- [[data-model/06-shop/shop-item|shop_item]] - Item catalog
- [[data-model/06-shop/user-inventory|user_inventory]] - Owned items
- [[data-model/06-shop/shop-transaction|shop_transaction]] - Purchase records

### Social (2 tables)
- [[data-model/07-social/friendship|friendship]] - Friend relationships
- [[data-model/07-social/leaderboard|leaderboard_snapshot]] - Rankings

### Billing (4 tables)
- [[data-model/08-billing/subscription-plan|subscription_plan]] - Plan definitions
- [[data-model/08-billing/user-subscription|user_subscription]] - Active subscriptions
- [[data-model/08-billing/payment|payment_order]] - Payment intents
- [[data-model/08-billing/payment|payment_transaction]] - Payment completions

### Admin (5 tables)
- [[data-model/09-admin/admin-roles|admin_role]] - Role definitions
- [[data-model/09-admin/admin-roles|user_admin_role]] - Role assignments
- [[data-model/09-admin/feature-flags|feature_flag]] - Feature toggles
- [[data-model/09-admin/system-config|system_config]] - Runtime config
- [[data-model/09-admin/user-ban|user_ban_history]] - Ban audit trail

### Notifications (1 table)
- [[data-model/10-notifications/notification|notification]] - User alerts

### Audit (2 tables)
- [[data-model/11-audit/audit-log|audit_log]] - Security logging
- [[data-model/11-audit/analytics-event|analytics_event]] - Usage tracking

---

## Tables by Type

### Immutable (Append-Only) - 8 tables
These tables never allow UPDATE or DELETE:
| Table | Purpose |
|-------|---------|
| analytics_event | Usage tracking |
| audit_log | Security compliance |
| habit_completion | Habit audit trail |
| payment_transaction | Financial compliance |
| reward_transaction | Balance integrity |
| shop_transaction | Purchase integrity |
| user_achievement | Permanent accomplishments |
| user_ban_history | Ban audit trail |

### User-Owned - 6 tables
Users can CRUD their own data:
| Table | Operations |
|-------|------------|
| habit | Create, Read, Update, Soft Delete |
| journal_entry | Create, Read, Update, Delete |
| friendship | Create, Read, Update, Delete |
| focus_session | Create, Read, Update (status) |
| user_profile | Read, Update |
| user_setting | Read, Update |

### Admin-Owned - 5 tables
Only admins can modify:
| Table | Purpose |
|-------|---------|
| achievement_definition | Achievement catalog |
| feature_flag | Feature rollout |
| shop_item | Shop catalog |
| subscription_plan | Plan definitions |
| system_config | Runtime settings |

### System-Owned - 6 tables
System creates/manages automatically:
| Table | Trigger |
|-------|---------|
| notification | System events |
| payment_order | Checkout flow |
| reward_balance | User creation |
| user_inventory | Purchases/grants |
| user_subscription | Subscription flow |
| leaderboard_snapshot | Cron job |

### System-Derived - 2 tables
Computed from other data:
| Table | Source |
|-------|--------|
| habit_streak | habit_completion |
| leaderboard_snapshot | reward_balance |

---

## High-Volume Tables (Monitor These)

| Table | Expected Volume | Partition Strategy |
|-------|-----------------|-------------------|
| analytics_event | 500K/day | By day |
| habit_completion | 100K/day | By month |
| audit_log | 50K/day | By month |
| notification | 50K/day | By month |
| reward_transaction | 200K/day | By month |

---

## Critical Tables (High Priority)

These tables are essential for core functionality:

| Priority | Table | Why Critical |
|----------|-------|--------------|
| P0 | user | Root identity, all FKs depend on it |
| P0 | reward_balance | Gamification core, displayed everywhere |
| P0 | habit | Core feature, user's main interaction |
| P0 | habit_completion | Drives rewards, streaks, achievements |
| P1 | user_profile | Public identity, social features |
| P1 | user_subscription | Monetization, feature access |
| P1 | payment_transaction | Revenue, financial compliance |
| P1 | audit_log | Security, compliance |

---

## Suggested New Tables for Future

### High Priority (Recommended)

#### 1. `habit_template`
**Purpose:** Pre-defined habit templates for quick setup
```
habit_template
├── id (UUID)
├── key (String) - unique identifier
├── name (String) - "Morning Routine"
├── description (Text)
├── category (String) - "health", "productivity"
├── icon (String)
├── color (String)
├── frequency (Enum)
├── is_active (Boolean)
├── usage_count (Integer) - popularity tracking
└── created_at (Timestamp)
```
**Benefits:**
- Faster onboarding
- Better habit suggestions
- Reduced user friction
- Analytics on popular habits

**Links to:** [[data-model/02-habits/habit|habit]]

---

#### 2. `challenge`
**Purpose:** Time-limited challenges between friends or global
```
challenge
├── id (UUID)
├── creator_id (UUID) - FK to user
├── type (Enum) - 'friend', 'global', 'group'
├── title (String)
├── description (Text)
├── goal_type (Enum) - 'habit_count', 'streak', 'xp'
├── goal_value (Integer)
├── start_date (Date)
├── end_date (Date)
├── reward_xp (Integer)
├── reward_coins (Integer)
├── status (Enum) - 'active', 'completed', 'cancelled'
└── created_at (Timestamp)

challenge_participant
├── id (UUID)
├── challenge_id (UUID)
├── user_id (UUID)
├── progress (Integer)
├── completed_at (Timestamp)
├── rank (Integer)
└── joined_at (Timestamp)
```
**Benefits:**
- Social engagement
- Retention boost
- Competitive motivation
- Viral growth potential

**Links to:** [[data-model/07-social/friendship|friendship]], [[data-model/03-rewards/reward-balance|reward_balance]]

---

#### 3. `activity_feed`
**Purpose:** Social activity stream for friends
```
activity_feed
├── id (UUID)
├── user_id (UUID) - who did it
├── activity_type (Enum) - 'habit_complete', 'achievement', 'level_up', 'streak'
├── entity_type (String) - 'habit', 'achievement'
├── entity_id (UUID)
├── metadata (JSONB) - activity details
├── visibility (Enum) - 'friends', 'public'
├── created_at (Timestamp)
└── expires_at (Timestamp)
```
**Benefits:**
- Social proof
- Friend engagement
- Motivation from peers
- Community building

**Links to:** [[data-model/07-social/friendship|friendship]], [[data-model/02-habits/habit-completion|habit_completion]]

---

#### 4. `user_goal`
**Purpose:** Long-term goals that habits contribute to
```
user_goal
├── id (UUID)
├── user_id (UUID)
├── title (String) - "Run a marathon"
├── description (Text)
├── target_date (Date)
├── status (Enum) - 'active', 'achieved', 'abandoned'
├── progress_type (Enum) - 'percentage', 'count', 'habit_based'
├── progress_value (Integer)
├── target_value (Integer)
├── linked_habits (UUID[]) - habits that contribute
├── created_at (Timestamp)
└── achieved_at (Timestamp)
```
**Benefits:**
- Purpose-driven habits
- Long-term engagement
- Better habit context
- Achievement satisfaction

**Links to:** [[data-model/02-habits/habit|habit]], [[data-model/03-rewards/achievements|achievements]]

---

### Medium Priority (Nice to Have)

#### 5. `content_report`
**Purpose:** User-generated content moderation
```
content_report
├── id (UUID)
├── reporter_id (UUID)
├── reported_user_id (UUID)
├── content_type (Enum) - 'profile', 'username', 'bio'
├── content_id (UUID)
├── reason (Enum) - 'spam', 'inappropriate', 'harassment'
├── description (Text)
├── status (Enum) - 'pending', 'reviewed', 'actioned', 'dismissed'
├── reviewed_by (UUID)
├── reviewed_at (Timestamp)
└── created_at (Timestamp)
```
**Benefits:**
- Community safety
- Scalable moderation
- Trust & safety compliance

**Links to:** [[data-model/09-admin/user-ban|user_ban]], [[data-model/11-audit/audit-log|audit_log]]

---

#### 6. `push_subscription`
**Purpose:** Web push notification subscriptions
```
push_subscription
├── id (UUID)
├── user_id (UUID)
├── endpoint (Text) - push service URL
├── keys (JSONB) - p256dh, auth keys
├── device_type (String) - 'web', 'android', 'ios'
├── device_name (String)
├── is_active (Boolean)
├── created_at (Timestamp)
└── last_used_at (Timestamp)
```
**Benefits:**
- Real push notifications
- Better engagement
- Habit reminders
- Re-engagement campaigns

**Links to:** [[data-model/10-notifications/notification|notification]], [[data-model/01-user-core/user-settings|user_settings]]

---

#### 7. `user_session`
**Purpose:** Active session management
```
user_session
├── id (UUID)
├── user_id (UUID)
├── session_token (String)
├── device_type (String)
├── device_name (String)
├── ip_address (String)
├── user_agent (Text)
├── is_active (Boolean)
├── created_at (Timestamp)
├── last_active_at (Timestamp)
└── expires_at (Timestamp)
```
**Benefits:**
- Multi-device management
- Security (force logout)
- Session limits
- Activity tracking

**Links to:** [[data-model/01-user-core/user|user]], [[data-model/11-audit/audit-log|audit_log]]

---

### Low Priority (Future Consideration)

#### 8. `group`
**Purpose:** User groups/communities
```
group
├── id (UUID)
├── name (String)
├── description (Text)
├── avatar_config (JSONB)
├── privacy (Enum) - 'public', 'private', 'invite_only'
├── owner_id (UUID)
├── member_count (Integer)
├── created_at (Timestamp)

group_member
├── id (UUID)
├── group_id (UUID)
├── user_id (UUID)
├── role (Enum) - 'owner', 'admin', 'member'
├── joined_at (Timestamp)
```
**Benefits:**
- Community features
- Group challenges
- Accountability partners
- Viral growth

---

#### 9. `habit_note`
**Purpose:** Notes attached to habit completions
```
habit_note
├── id (UUID)
├── completion_id (UUID) - FK to habit_completion
├── user_id (UUID)
├── content (Text)
├── mood (Integer) - 1-5
├── tags (Text[])
├── created_at (Timestamp)
```
**Benefits:**
- Richer completion data
- Reflection support
- Pattern recognition
- Journal integration

**Links to:** [[data-model/02-habits/habit-completion|habit_completion]], [[data-model/05-journal/journal-entry|journal_entry]]

---

#### 10. `referral`
**Purpose:** User referral tracking
```
referral
├── id (UUID)
├── referrer_id (UUID)
├── referred_id (UUID)
├── referral_code (String)
├── status (Enum) - 'pending', 'completed', 'rewarded'
├── reward_granted_at (Timestamp)
├── created_at (Timestamp)
```
**Benefits:**
- Viral growth
- User acquisition
- Reward program
- Marketing analytics

**Links to:** [[data-model/01-user-core/user|user]], [[data-model/03-rewards/reward-transaction|reward_transaction]]

---

## Implementation Priority Matrix

| Table | Impact | Effort | Priority |
|-------|--------|--------|----------|
| habit_template | High | Low | 🟢 Do First |
| challenge | High | Medium | 🟢 Do First |
| activity_feed | Medium | Medium | 🟡 Do Second |
| user_goal | Medium | Medium | 🟡 Do Second |
| content_report | Medium | Low | 🟡 Do Second |
| push_subscription | High | Medium | 🟡 Do Second |
| user_session | Medium | Low | 🟡 Do Second |
| group | Medium | High | 🟠 Do Later |
| habit_note | Low | Low | 🟠 Do Later |
| referral | Medium | Low | 🟠 Do Later |

---

## Architecture Recommendations

### 1. Partitioning Strategy
Implement table partitioning when:
- `analytics_event` > 10M rows → Partition by day
- `habit_completion` > 10M rows → Partition by month
- `audit_log` > 5M rows → Partition by month
- `notification` > 5M rows → Partition by month

### 2. Read Replica Candidates
Move these queries to read replica:
- [[data-model/07-social/leaderboard|Leaderboard]] calculations
- [[data-model/11-audit/analytics-event|Analytics]] aggregations
- [[data-model/99-reference/dashboard-data|Admin dashboard]] reports
- Search queries

### 3. Caching Strategy
| Data | Cache | TTL |
|------|-------|-----|
| user_profile | Redis | 5 min |
| reward_balance | Redis | 1 min |
| shop_item | Redis | 10 min |
| subscription_plan | Redis | 1 hour |
| feature_flag | Memory | 1 min |
| leaderboard_snapshot | Redis | 5 min |

### 4. Archive Strategy
Move old data to cold storage:
| Table | Archive After | Retention |
|-------|---------------|-----------|
| analytics_event | 90 days | 2 years |
| audit_log | 90 days | 7 years |
| notification (read) | 30 days | 1 year |
| habit_completion | Never | Forever |

---

## Related Documentation

- [[data-model/README|Data Model Overview]]
- [[data-model/99-reference/entity-relationships|Entity Relationships]]
- [[data-model/99-reference/data-ownership|Data Ownership]]
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
- [[data-model/99-reference/open-questions|Open Questions]]
- [[06-launch/critical-paths|Critical Paths]]
