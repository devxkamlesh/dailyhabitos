# System Config Entity

**Domain:** Admin  
**Ownership:** Admin  
**Mutability:** Admin-controlled

---

## Purpose

The `system_config` entity stores runtime configuration that can be changed without code deployment. Controls [[data-model/03-rewards/reward-balance|reward]] amounts, rate limits, and system behavior. Changes logged in [[data-model/11-audit/audit-log|audit_log]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| key | String(100) | Yes | - | Unique identifier |
| value | JSONB | Yes | - | Configuration value |
| description | Text | No | null | Config description |
| version | Integer | No | 1 | Optimistic locking |
| updated_by | UUID | No | null | Last modifier |
| created_at | Timestamp | Yes | NOW() | Creation time |
| updated_at | Timestamp | Yes | NOW() | Last modification |

---

## Configuration Categories

### Rewards
```json
{
  "key": "rewards.habit_completion",
  "value": {
    "base_xp": 10,
    "base_coins": 5,
    "streak_bonus_7": { "xp": 50, "coins": 25 },
    "streak_bonus_30": { "xp": 200, "coins": 100 }
  }
}
```

### Limits
```json
{
  "key": "limits.rate_limiting",
  "value": {
    "habit_completion_per_minute": 10,
    "focus_start_per_hour": 5,
    "api_requests_per_minute": 100
  }
}
```

### Features
```json
{
  "key": "features.maintenance_mode",
  "value": {
    "enabled": false,
    "message": "System maintenance in progress",
    "allowed_ips": []
  }
}
```

### Notifications
```json
{
  "key": "notifications.defaults",
  "value": {
    "streak_warning_hours": 20,
    "plan_expiry_days": 7,
    "inactive_reminder_days": 3
  }
}
```

---

## Common Configs

| Key | Description |
|-----|-------------|
| rewards.habit_completion | [[data-model/02-habits/habit|Habit]] XP/coin rewards |
| rewards.focus_session | [[data-model/04-focus/focus-session|Focus]] XP/coin rewards |
| rewards.level_formula | [[data-model/03-rewards/level-system|Level]] calculation params |
| limits.rate_limiting | API rate limits |
| limits.free_plan | [[data-model/08-billing/subscription-plan|Free plan]] restrictions |
| features.maintenance_mode | Maintenance toggle |
| features.registration | Registration open/closed |
| notifications.defaults | [[data-model/10-notifications/notification|Notification]] timing |

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Last modifier |

---

## Lifecycle

### Creation
1. Admin creates config key
2. Sets initial value
3. Adds description

### Updates
1. Admin modifies value
2. Version incremented
3. updated_by recorded
4. Changes take effect immediately

### Deletion
- Soft delete (set value to null)
- Hard delete only if unused

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User | No | No | No | No |
| Admin | Yes | All | Yes | Yes |
| System | No | All | No | No |

---

## Constraints

1. **Key uniqueness:** Globally unique
2. **Valid JSON:** value must be valid JSONB
3. **Version consistency:** Optimistic locking

---

## Caching Strategy

```javascript
// Cache config values with TTL
const configCache = new Map()
const CONFIG_TTL = 60000 // 1 minute

function getConfig(key) {
  const cached = configCache.get(key)
  if (cached && cached.expires > Date.now()) {
    return cached.value
  }
  
  const config = fetchConfigFromDB(key)
  configCache.set(key, {
    value: config.value,
    expires: Date.now() + CONFIG_TTL
  })
  
  return config.value
}
```

---

## Dashboard Usage

### Admin Dashboard
- Config management interface
- JSON editor for values
- Change history
- Config search

### System Impact
- Changes apply immediately
- No restart required
- Cached values refresh on TTL

---

## Best Practices

1. **Naming:** Use dot notation (category.subcategory)
2. **Documentation:** Always add description
3. **Defaults:** Code should have fallback defaults
4. **Validation:** Validate value structure
5. **Audit:** Track who changed what

---

## Related Documentation

- [[data-model/09-admin/feature-flags|Feature Flags]]
- [[data-model/09-admin/admin-roles|Admin Roles]]
- [[data-model/03-rewards/reward-balance|Reward Balance]] - Reward config
- [[data-model/11-audit/audit-log|Audit Log]]
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
