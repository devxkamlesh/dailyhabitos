# Entity Relationships

## Purpose

Complete [[data-model/99-reference/data-ownership|entity]] relationship diagram and reference. Shows how all entities connect via foreign keys.

---

## Core Relationship Diagram

```
                                    ┌─────────────────┐
                                    │   auth.users    │
                                    │   (Supabase)    │
                                    └────────┬────────┘
                                             │ 1:1
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                                    user                                      │
│  id, email, is_banned, ban_type, banned_at, banned_until                    │
└─────────────────────────────────────────────────────────────────────────────┘
         │              │              │              │              │
         │ 1:1          │ 1:1          │ 1:1          │ 1:N          │ 1:N
         ▼              ▼              ▼              ▼              ▼
┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────┐  ┌───────────┐
│user_profile │  │user_setting │  │reward_balance│  │  habit  │  │friendship │
└─────────────┘  └─────────────┘  └─────────────┘  └────┬────┘  └───────────┘
                                         │              │
                                         │ 1:N          │ 1:N
                                         ▼              ▼
                                  ┌─────────────┐  ┌─────────────────┐
                                  │reward_trans │  │habit_completion │
                                  └─────────────┘  └────────┬────────┘
                                                            │ 1:1
                                                            ▼
                                                   ┌─────────────┐
                                                   │habit_streak │
                                                   └─────────────┘
```

---

## Domain Relationships

### Identity Domain
```
user (1) ─────── (1) user_profile
user (1) ─────── (1) user_setting
user (1) ─────── (1) reward_balance
```

### Habits Domain
```
user (1) ─────── (N) habit
habit (1) ────── (N) habit_completion
habit (1) ────── (1) habit_streak
user (1) ─────── (N) streak_freeze
```

### Rewards Domain
```
user (1) ─────── (1) reward_balance
user (1) ─────── (N) reward_transaction
user (1) ─────── (N) user_achievement
achievement_definition (1) ── (N) user_achievement
```

### Focus Domain
```
user (1) ─────── (N) focus_session
```

### Journal Domain
```
user (1) ─────── (N) journal_entry
```

### Shop Domain
```
shop_item (1) ── (N) user_inventory
shop_item (1) ── (N) shop_transaction
user (1) ─────── (N) user_inventory
user (1) ─────── (N) shop_transaction
```

### Social Domain
```
user (1) ─────── (N) friendship ─────── (1) user
user (1) ─────── (N) leaderboard_snapshot
```

### Billing Domain
```
subscription_plan (1) ── (N) user_subscription
user (1) ─────── (1) user_subscription
user (1) ─────── (N) payment_order
payment_order (1) ── (N) payment_transaction
```

### Admin Domain
```
admin_role (1) ── (N) user_admin_role
user (1) ─────── (N) user_admin_role
user (1) ─────── (N) user_ban_history
```

### Notifications Domain
```
user (1) ─────── (N) notification
```

### Audit Domain
```
user (1) ─────── (N) audit_log
user (1) ─────── (N) analytics_event
```

---

## Foreign Key Reference

| Table | Column | References |
|-------|--------|------------|
| user | id | auth.users(id) |
| user_profile | user_id | user(id) |
| user_setting | user_id | user(id) |
| reward_balance | user_id | user(id) |
| reward_transaction | user_id | user(id) |
| habit | user_id | user(id) |
| habit_completion | habit_id | habit(id) |
| habit_completion | user_id | user(id) |
| habit_streak | habit_id | habit(id) |
| habit_streak | user_id | user(id) |
| streak_freeze | user_id | user(id) |
| streak_freeze | habit_id | habit(id) |
| focus_session | user_id | user(id) |
| journal_entry | user_id | user(id) |
| user_inventory | user_id | user(id) |
| user_inventory | item_key | shop_item(key) |
| shop_transaction | user_id | user(id) |
| shop_transaction | item_key | shop_item(key) |
| user_achievement | user_id | user(id) |
| user_achievement | achievement_key | achievement_definition(key) |
| friendship | user_id | user(id) |
| friendship | friend_id | user(id) |
| leaderboard_snapshot | user_id | user(id) |
| user_subscription | user_id | user(id) |
| user_subscription | plan_key | subscription_plan(key) |
| payment_order | user_id | user(id) |
| payment_transaction | order_id | payment_order(id) |
| payment_transaction | user_id | user(id) |
| user_admin_role | user_id | user(id) |
| user_admin_role | role_key | admin_role(key) |
| user_admin_role | granted_by | user(id) |
| user_ban_history | user_id | user(id) |
| user_ban_history | performed_by | user(id) |
| notification | user_id | user(id) |
| audit_log | actor_id | user(id) |
| analytics_event | user_id | user(id) |

---

## Cascade Rules

### ON DELETE CASCADE
- user → user_profile
- user → user_setting
- user → reward_balance
- user → habit
- habit → habit_completion
- habit → habit_streak
- user → focus_session
- user → journal_entry
- user → user_inventory
- user → friendship
- user → notification

### ON DELETE SET NULL
- user_admin_role.granted_by
- user_ban_history.performed_by
- audit_log.actor_id

### ON DELETE RESTRICT
- shop_item (if user_inventory exists)
- subscription_plan (if user_subscription exists)
- achievement_definition (if user_achievement exists)

---

## Unique Constraints

| Table | Columns | Condition |
|-------|---------|-----------|
| user | email | - |
| user_profile | user_id | - |
| user_profile | username | WHERE username IS NOT NULL |
| user_setting | user_id | - |
| reward_balance | user_id | - |
| habit | (user_id, name) | WHERE deleted_at IS NULL |
| habit_completion | (habit_id, completion_date) | - |
| habit_streak | habit_id | - |
| focus_session | user_id | WHERE status = 'active' |
| journal_entry | (user_id, entry_date) | - |
| user_inventory | (user_id, item_key) | - |
| user_achievement | (user_id, achievement_key) | - |
| friendship | (user_id, friend_id) | - |
| user_subscription | user_id | WHERE status IN ('active', 'cancelled') |
| user_admin_role | (user_id, role_key) | - |

---

## Related Documentation

- [[data-model/99-reference/data-ownership|Data Ownership]]
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
- [[data-model/01-user-core/user|User Entity]]
- [[01-architecture/database-design-v2|Database Design v2]]
