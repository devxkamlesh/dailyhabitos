# Data Model Documentation

**Last Updated:** December 27, 2025  
**Status:** Production Ready  
**Purpose:** Complete conceptual data model for Daily Habit OS

---

## Overview

This documentation provides a comprehensive, implementation-ready data model covering all entities, relationships, ownership rules, and lifecycle states in the Daily Habit OS system.

---

## Documentation Structure

```
data-model/
├── README.md                    # This file
├── 01-user-core/               # User identity and authentication
│   ├── user.md                 # Core user entity
│   ├── user-profile.md         # Display information
│   ├── user-settings.md        # Preferences
│   └── user-states.md          # Account states and transitions
├── 02-habits/                  # Habit tracking domain
│   ├── habit.md                # Habit definition
│   ├── habit-completion.md     # Completion records
│   ├── habit-streak.md         # Streak tracking
│   └── streak-freeze.md        # Streak protection
├── 03-rewards/                 # Gamification system
│   ├── reward-balance.md       # XP, coins, gems, level
│   ├── reward-transaction.md   # Balance change ledger
│   ├── achievements.md         # Achievement system
│   └── level-system.md         # Level progression
├── 04-focus/                   # Focus timer domain
│   └── focus-session.md        # Pomodoro sessions
├── 05-journal/                 # Journaling domain
│   └── journal-entry.md        # Daily reflections
├── 06-shop/                    # Virtual economy
│   ├── shop-item.md            # Purchasable items
│   ├── user-inventory.md       # Owned items
│   └── shop-transaction.md     # Purchase records
├── 07-social/                  # Social features
│   ├── friendship.md           # Friend relationships
│   └── leaderboard.md          # Rankings
├── 08-billing/                 # Monetization
│   ├── subscription-plan.md    # Plan definitions
│   ├── user-subscription.md    # Active subscriptions
│   └── payment.md              # Payment processing
├── 09-admin/                   # Admin system
│   ├── admin-roles.md          # Role definitions
│   ├── feature-flags.md        # Feature toggles
│   ├── system-config.md        # Runtime config
│   └── user-ban.md             # Ban system
├── 10-notifications/           # Notification system
│   └── notification.md         # User alerts
├── 11-audit/                   # Audit and analytics
│   ├── audit-log.md            # Operation logging
│   └── analytics-event.md      # Behavioral tracking
└── 99-reference/               # Cross-cutting concerns
    ├── data-ownership.md       # Who owns what
    ├── dashboard-data.md       # Dashboard data sources
    ├── entity-relationships.md # Full ER diagram
    ├── table-index.md          # A-Z table list + future suggestions
    └── open-questions.md       # Unresolved items
```

---

## Quick Navigation

### By Domain
- [[data-model/01-user-core/user|User Core]] - Identity, profile, settings
- [[data-model/02-habits/habit|Habits]] - Tracking and streaks
- [[data-model/03-rewards/reward-balance|Rewards]] - Gamification
- [[data-model/04-focus/focus-session|Focus]] - Timer sessions
- [[data-model/05-journal/journal-entry|Journal]] - Daily reflections
- [[data-model/06-shop/shop-item|Shop]] - Virtual economy
- [[data-model/07-social/friendship|Social]] - Friends and leaderboard
- [[data-model/08-billing/subscription-plan|Billing]] - Subscriptions
- [[data-model/09-admin/admin-roles|Admin]] - Administration

### By Concern
- [[data-model/99-reference/data-ownership|Data Ownership]] - Who controls what
- [[data-model/99-reference/dashboard-data|Dashboard Data]] - User vs Admin views
- [[data-model/99-reference/entity-relationships|Entity Relationships]] - Full diagram
- [[data-model/99-reference/table-index|Table Index (A-Z)]] - All tables + future suggestions
- [[data-model/99-reference/open-questions|Open Questions]] - Unresolved items

---

## Key Principles

### 1. Ownership Model
Every entity has a clear owner:
- **User-owned:** User can create, read, update, delete
- **System-owned:** System creates/updates, user can only read
- **Admin-owned:** Only admins can modify

### 2. Immutability
Certain records are append-only:
- All `*_transaction` tables
- `audit_log`
- `user_achievement`
- `habit_completion`

### 3. Soft Delete
User-facing entities use soft delete:
- `habit` - `deleted_at` timestamp
- `user_profile` - `is_active` flag

### 4. Derived Data
Some data is computed, not stored:
- User level (from total_xp)
- Streak counts (from completions)
- Leaderboard rankings (periodic snapshot)

---

## Related Documentation

- [[01-architecture/database-design-v2|Database Design v2]]
- [[01-architecture/data-ownership|Data Ownership]]
- [[01-architecture/system-boundaries|System Boundaries]]
- [[05-security/rls-policies|RLS Policies]]
- [[06-launch/critical-paths|Critical Paths]]
- [[data-model/99-reference/open-questions|Open Questions]]
