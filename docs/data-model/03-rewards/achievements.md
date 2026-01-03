# Achievement System

**Domain:** Rewards  
**Entities:** achievement_definition, user_achievement

---

## Overview

The achievement system provides milestone rewards for user accomplishments. Definitions are [[data-model/09-admin/admin-roles|admin]]-controlled; awards are system-controlled and immutable. Achievements grant [[data-model/03-rewards/reward-balance|XP and coins]] and appear on [[data-model/01-user-core/user-profile|user profiles]].

---

## Achievement Definition Entity

**Ownership:** Admin  
**Mutability:** Admin-controlled

### Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| key | String(100) | Yes | - | Unique identifier |
| name | String(200) | Yes | - | Display name |
| description | Text | No | null | How to earn |
| icon | String(50) | No | null | Emoji or icon |
| category | String(50) | Yes | - | Grouping category |
| criteria | JSONB | Yes | - | Unlock conditions |
| xp_reward | Integer | No | 0 | XP granted |
| coin_reward | Integer | No | 0 | Coins granted |
| is_hidden | Boolean | No | false | Hidden until earned |
| is_active | Boolean | No | true | Available to earn |
| sort_order | Integer | No | 0 | Display order |
| created_at | Timestamp | Yes | NOW() | Creation time |

### Categories

| Category | Description |
|----------|-------------|
| habits | Habit-related achievements |
| streaks | Streak milestones |
| focus | Focus session achievements |
| social | Friend and community |
| collection | Item collection |
| special | Limited-time or rare |

### Criteria Structure

```json
{
  "type": "habit_streak",
  "habit_count": null,
  "streak_length": 7,
  "comparison": "gte"
}
```

```json
{
  "type": "total_completions",
  "count": 100,
  "comparison": "gte"
}
```

```json
{
  "type": "focus_minutes",
  "minutes": 1000,
  "comparison": "gte"
}
```

---

## User Achievement Entity

**Ownership:** System  
**Mutability:** Immutable

### Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| achievement_key | String(100) | Yes | - | FK to achievement_definition.key |
| earned_at | Timestamp | Yes | NOW() | When earned |

### Immutability

- Once earned, cannot be removed
- No UPDATE or DELETE operations
- Represents permanent accomplishment

---

## Relationships

```
achievement_definition (1) ──── (N) user_achievement (N) ──── (1) user
```

---

## Lifecycle

### Definition Creation (Admin)
1. Admin creates achievement_definition
2. Sets criteria, rewards, category
3. Activates when ready

### Award Process (System)
1. User action triggers check (e.g., [[data-model/02-habits/habit-completion|habit completion]], [[data-model/04-focus/focus-session|focus session]])
2. System evaluates criteria
3. If met and not already earned:
   - Creates user_achievement
   - Creates [[data-model/03-rewards/reward-transaction|reward_transaction]] for XP/coins
   - Sends [[data-model/10-notifications/notification|notification]]
   - May grant [[data-model/06-shop/user-inventory|inventory items]]

### No Revocation
- Achievements are permanent
- Deactivating definition doesn't remove awards

---

## Access Rules

### achievement_definition

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User | No | Active only | No | No |
| Admin | Yes | All | Yes | No |
| System | No | All | No | No |

### user_achievement

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | No | Own only | No | No |
| User (other) | No | Public profiles | No | No |
| Admin | No | All | No | No |
| System | Yes | All | No | No |

---

## Achievement Examples

| Key | Name | Criteria | Rewards |
|-----|------|----------|---------|
| first_habit | First Step | Create first habit | 50 XP, 25 coins |
| streak_7 | Week Warrior | 7-day streak | 100 XP, 50 coins |
| streak_30 | Monthly Master | 30-day streak | 500 XP, 200 coins |
| focus_100 | Deep Worker | 100 focus sessions | 200 XP, 100 coins |
| perfect_week | Perfect Week | 7 perfect days | 300 XP, 150 coins |

---

## Dashboard Usage

### User Dashboard
- Achievement showcase
- Progress toward locked achievements
- Recent unlocks

### Admin Dashboard
- Achievement management
- Unlock statistics
- Create/edit definitions

---

## Related Documentation

- [[data-model/03-rewards/reward-balance|Reward Balance]]
- [[data-model/03-rewards/reward-transaction|Reward Transaction]]
- [[data-model/03-rewards/level-system|Level System]]
- [[data-model/02-habits/habit|Habit]] - Habit achievements
- [[data-model/02-habits/habit-streak|Habit Streak]] - Streak achievements
- [[data-model/04-focus/focus-session|Focus Session]] - Focus achievements
- [[data-model/06-shop/user-inventory|User Inventory]] - Achievement rewards
- [[data-model/10-notifications/notification|Notification]]
- [[data-model/99-reference/data-ownership|Data Ownership]]
