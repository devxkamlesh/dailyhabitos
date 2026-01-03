# Feature Flags Entity

**Domain:** Admin  
**Ownership:** Admin  
**Mutability:** Admin-controlled

---

## Purpose

The `feature_flag` entity enables gradual rollout and A/B testing of features without code deployment. Can target by [[data-model/08-billing/subscription-plan|subscription plan]] or specific [[data-model/01-user-core/user|users]]. Changes logged in [[data-model/11-audit/audit-log|audit_log]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| key | String(100) | Yes | - | Unique identifier |
| name | String(200) | Yes | - | Display name |
| description | Text | No | null | Flag description |
| is_enabled | Boolean | No | false | Global enable |
| rollout_percentage | Integer | No | 0 | Percentage rollout |
| target_plans | Text[] | No | null | Plan-based targeting |
| target_users | UUID[] | No | null | User-based targeting |
| created_at | Timestamp | Yes | NOW() | Creation time |
| updated_at | Timestamp | Yes | NOW() | Last modification |

---

## Targeting Rules

Flags can be enabled based on:

1. **Global:** is_enabled = true (all users)
2. **Percentage:** Random % of users
3. **Plan-based:** Specific subscription plans
4. **User-based:** Specific user IDs

Evaluation order: User → Plan → Percentage → Global

---

## Flag Evaluation

```javascript
function isFeatureEnabled(userId, flagKey) {
  const flag = getFlag(flagKey)
  
  if (!flag) return false
  
  // Check user targeting
  if (flag.target_users?.includes(userId)) {
    return true
  }
  
  // Check plan targeting
  if (flag.target_plans?.length > 0) {
    const userPlan = getUserPlan(userId)
    if (flag.target_plans.includes(userPlan)) {
      return true
    }
  }
  
  // Check percentage rollout
  if (flag.rollout_percentage > 0) {
    const hash = hashUserId(userId, flagKey)
    if (hash % 100 < flag.rollout_percentage) {
      return true
    }
  }
  
  // Check global enable
  return flag.is_enabled
}
```

---

## Common Flags

| Key | Description |
|-----|-------------|
| new_dashboard | New [[data-model/99-reference/dashboard-data|dashboard]] UI |
| dark_mode_v2 | Updated dark theme |
| social_features | [[data-model/07-social/friendship|Friend]] system |
| challenges | Challenge system |
| ai_suggestions | AI [[data-model/02-habits/habit|habit]] suggestions |

---

## Relationships

None (standalone configuration)

---

## Lifecycle

### Creation
1. Admin creates flag with key
2. Initially disabled
3. Add targeting rules

### Rollout
1. Enable for target_users (testing)
2. Increase rollout_percentage gradually
3. Monitor metrics
4. Set is_enabled = true for full rollout

### Deprecation
1. Set is_enabled = false
2. Remove from codebase
3. Delete flag record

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
2. **Percentage range:** 0-100
3. **Valid plans:** target_plans must be valid plan keys
4. **Valid users:** target_users must be valid user IDs

---

## Dashboard Usage

### Admin Dashboard
- Flag management CRUD
- Rollout percentage slider
- User/plan targeting
- Flag status overview

### Feature Access
- Frontend checks flags before rendering
- Backend checks flags before processing
- Graceful fallback when disabled

---

## Best Practices

1. **Naming:** Use descriptive, consistent keys
2. **Documentation:** Always add description
3. **Cleanup:** Remove flags after full rollout
4. **Monitoring:** Track flag-related metrics
5. **Gradual rollout:** Start small, increase slowly

---

## Related Documentation

- [[data-model/09-admin/admin-roles|Admin Roles]]
- [[data-model/09-admin/system-config|System Config]]
- [[data-model/08-billing/subscription-plan|Subscription Plan]] - Plan targeting
- [[data-model/11-audit/audit-log|Audit Log]]
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
