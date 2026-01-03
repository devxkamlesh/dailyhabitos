# Focus Session Entity

**Domain:** Focus  
**Ownership:** User  
**Mutability:** Partial (status transitions only)

---

## Purpose

The `focus_session` entity tracks Pomodoro-style focus periods. Users start sessions, and the system validates completion based on elapsed time. Completing sessions earns [[data-model/03-rewards/reward-balance|XP and coins]] and can unlock [[data-model/03-rewards/achievements|achievements]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| duration_minutes | Integer | Yes | - | Planned duration |
| actual_minutes | Integer | No | null | Actual time (on complete) |
| status | Enum | Yes | 'active' | Session state |
| started_at | Timestamp | Yes | NOW() | Session start |
| completed_at | Timestamp | No | null | Session end |
| xp_earned | Integer | No | 0 | XP granted |
| coins_earned | Integer | No | 0 | Coins granted |
| notes | Text | No | null | Session notes |
| created_at | Timestamp | Yes | NOW() | Record creation |

---

## Status Values

| Status | Description |
|--------|-------------|
| active | Session in progress |
| completed | Successfully finished |
| abandoned | User cancelled early |

---

## Status Transitions

```
┌─────────┐
│  Start  │
└────┬────┘
     │
     ▼
┌─────────┐     ┌───────────┐
│ Active  │────▶│ Completed │
└────┬────┘     └───────────┘
     │
     ▼
┌───────────┐
│ Abandoned │
└───────────┘
```

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Owner |
| [[data-model/03-rewards/reward-transaction\|reward_transaction]] | 1:1 | Completion reward |

---

## Lifecycle

### Start Session
1. User initiates focus session
2. Validate no active session exists
3. Create session with status='active'
4. Return session ID for tracking

### Complete Session
1. User marks session complete
2. Server validates:
   - Session exists and is active
   - Elapsed time >= 95% of duration (see [[data-model/09-admin/system-config|system_config]])
3. Update status='completed'
4. Calculate and grant [[data-model/03-rewards/reward-balance|rewards]]
5. Create [[data-model/03-rewards/reward-transaction|reward_transaction]]
6. Check [[data-model/03-rewards/achievements|achievement]] triggers
7. Log to [[data-model/11-audit/analytics-event|analytics]]

### Abandon Session
1. User cancels session
2. Update status='abandoned'
3. No rewards granted

---

## Completion Validation

```
elapsed_time = NOW() - started_at
required_time = duration_minutes * 0.95  // 95% threshold

IF elapsed_time >= required_time THEN
  status = 'completed'
  actual_minutes = elapsed_time
  grant_rewards()
ELSE
  REJECT "Session not complete"
END IF
```

**Why 95%?** Allows for minor timing discrepancies while preventing abuse.

---

## Reward Calculation

| Duration | XP | Coins |
|----------|-----|-------|
| 15 min | 15 | 8 |
| 25 min | 25 | 12 |
| 45 min | 45 | 22 |
| 60 min | 60 | 30 |

Formula: `XP = duration_minutes`, `Coins = floor(duration_minutes / 2)`

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | Yes | Own only | Status only | No |
| User (other) | No | No | No | No |
| Admin | No | All | No | No |
| System | No | All | Yes | No |

---

## Constraints

1. **One active session:** Unique partial index on (user_id) WHERE status='active'
2. **Valid duration:** duration_minutes > 0
3. **Status transitions:** Only valid transitions allowed
4. **Completion time:** completed_at > started_at

---

## Abuse Prevention

- Server validates elapsed time
- 95% threshold prevents timer manipulation
- Rate limiting on session starts
- Cannot have multiple active sessions

---

## Dashboard Usage

### User Dashboard
- Active session timer
- Session history
- Focus statistics

### Admin Dashboard
- Aggregate focus statistics
- Average session duration
- Completion rates

---

## Related Documentation

- [[data-model/01-user-core/user-settings#Focus Settings|Focus Settings]]
- [[data-model/03-rewards/reward-transaction|Reward Transaction]]
- [[data-model/03-rewards/reward-balance|Reward Balance]]
- [[data-model/03-rewards/achievements|Achievements]] - Focus achievements
- [[data-model/11-audit/analytics-event|Analytics Event]]
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
