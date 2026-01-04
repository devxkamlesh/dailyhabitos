# Level System

**Domain:** Rewards  
**Type:** Derived calculation  
**Storage:** reward_balance.level (cached)

---

## Overview

The level system provides progression feedback based on accumulated XP. Level is calculated from `total_xp` and cached in `reward_balance.level`.

---

## Formula

```
XP_BASE = 500
XP_MULTIPLIER = 0.1

XP required for level N:
xp_for_level(n) = XP_BASE * n * (1 + n * XP_MULTIPLIER)

Cumulative XP to reach level N:
cumulative_xp(n) = sum(xp_for_level(1..n-1))
```

---

## Level Thresholds

| Level | XP for Level | Cumulative XP |
|-------|--------------|---------------|
| 1 | 0 | 0 |
| 2 | 550 | 550 |
| 3 | 1,100 | 1,650 |
| 4 | 1,800 | 3,450 |
| 5 | 2,625 | 6,075 |
| 10 | 5,500 | 30,250 |
| 20 | 12,000 | 126,500 |
| 50 | 32,500 | 845,625 |
| 100 | 67,500 | 3,434,375 |

---

## Level Calculation

```javascript
function calculateLevel(totalXp) {
  const XP_BASE = 500
  const XP_MULTIPLIER = 0.1
  
  let level = 1
  let cumulativeXp = 0
  
  while (true) {
    const xpForNextLevel = XP_BASE * level * (1 + level * XP_MULTIPLIER)
    if (cumulativeXp + xpForNextLevel > totalXp) {
      break
    }
    cumulativeXp += xpForNextLevel
    level++
  }
  
  return level
}
```

---

## XP Sources

| Source | Base XP | Notes |
|--------|---------|-------|
| [[data-model/02-habits/habit-completion|Habit completion]] | 10 | Per completion |
| [[data-model/04-focus/focus-session|Focus session]] (25min) | 25 | Scales with duration |
| [[data-model/02-habits/habit-streak|Streak bonus]] (7 days) | 50 | One-time per milestone |
| [[data-model/02-habits/habit-streak|Streak bonus]] (30 days) | 200 | One-time per milestone |
| [[data-model/03-rewards/achievements|Achievement]] | Varies | Defined per achievement |
| Perfect day | 20 | All [[data-model/02-habits/habit|habits]] completed |

---

## Level-Up Process

1. User earns XP via action ([[data-model/02-habits/habit-completion|habit]], [[data-model/04-focus/focus-session|focus]], etc.)
2. [[data-model/03-rewards/reward-transaction|reward_transaction]] created
3. [[data-model/03-rewards/reward-balance|reward_balance]].total_xp updated
4. System checks if level threshold crossed
5. If level up:
   - Update reward_balance.level
   - Grant level-up bonus (coins)
   - Create [[data-model/10-notifications/notification|notification]]
   - Trigger [[data-model/03-rewards/achievements|achievement]] check

---

## Level-Up Rewards

| Level | Coin Bonus |
|-------|------------|
| 5 | 100 |
| 10 | 250 |
| 25 | 500 |
| 50 | 1,000 |
| 100 | 2,500 |

---

## Current XP vs Total XP

| Field | Description |
|-------|-------------|
| xp | XP toward next level (resets on level up) |
| total_xp | Lifetime XP (never decreases) |

```
xp = total_xp - cumulative_xp(current_level)
```

---

## Dashboard Usage

### User Dashboard
- Level badge display
- XP progress bar
- XP to next level

### Admin Dashboard
- Level distribution chart
- Average level statistics

### Public Profile
- Level displayed on profile card
- Calculated from total_xp for display

---

## Constraints

1. **Level minimum:** level >= 1
2. **XP non-negative:** total_xp >= 0
3. **Consistency:** level matches total_xp calculation

---

## Related Documentation

- [[data-model/03-rewards/reward-balance|Reward Balance]]
- [[data-model/03-rewards/reward-transaction|Reward Transaction]]
- [[data-model/03-rewards/achievements|Achievements]]
- [[data-model/01-user-core/user-profile|User Profile]] - Level display
- [[data-model/07-social/leaderboard|Leaderboard]] - Level in rankings
- [[data-model/10-notifications/notification|Notification]] - Level-up alerts
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
