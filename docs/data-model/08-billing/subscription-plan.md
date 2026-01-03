# Subscription Plan Entity

**Domain:** Billing  
**Ownership:** Admin  
**Mutability:** Admin-controlled

---

## Purpose

The `subscription_plan` entity defines available subscription tiers with their features, limits, and pricing. Plans control access to [[data-model/02-habits/habit|habits]], [[data-model/02-habits/streak-freeze|streak freezes]], and [[data-model/03-rewards/reward-balance|reward]] multipliers. Managed by [[data-model/09-admin/admin-roles|admins]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| key | String(50) | Yes | - | Unique identifier |
| name | String(100) | Yes | - | Display name |
| description | Text | No | null | Plan description |
| price_monthly | Decimal | No | null | Monthly price (INR) |
| price_yearly | Decimal | No | null | Yearly price (INR) |
| features | JSONB | Yes | {} | Feature flags |
| limits | JSONB | Yes | {} | Usage limits |
| badge_key | String(50) | No | null | Associated badge |
| is_active | Boolean | No | true | Available for purchase |
| sort_order | Integer | No | 0 | Display order |
| created_at | Timestamp | Yes | NOW() | Creation time |

---

## Plan Tiers

| Key | Name | Monthly | Yearly |
|-----|------|---------|--------|
| free | Free | ₹0 | ₹0 |
| pro | Pro | ₹99 | ₹999 |
| premium | Premium | ₹199 | ₹1,999 |

---

## Features Structure

```json
{
  "ads_free": false,
  "custom_themes": false,
  "advanced_analytics": false,
  "priority_support": false,
  "streak_freeze_monthly": 0,
  "xp_multiplier": 1.0,
  "coin_multiplier": 1.0
}
```

---

## Limits Structure

```json
{
  "max_habits": 5,
  "max_goals": 3,
  "max_focus_sessions_daily": 10,
  "journal_history_days": 30
}
```

---

## Plan Comparison

| Feature | Free | Pro | Premium |
|---------|------|-----|---------|
| Max [[data-model/02-habits/habit|habits]] | 5 | 20 | Unlimited |
| Max goals | 3 | 10 | Unlimited |
| Ads | Yes | No | No |
| Custom themes | No | Yes | Yes |
| [[data-model/11-audit/analytics-event|Analytics]] | Basic | Advanced | Advanced |
| [[data-model/02-habits/streak-freeze|Streak freezes]]/month | 0 | 2 | 5 |
| [[data-model/03-rewards/reward-balance|XP]] multiplier | 1.0x | 1.25x | 1.5x |
| Support | Community | Email | Priority |

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/08-billing/user-subscription\|user_subscription]] | 1:N | Active subscriptions |

---

## Lifecycle

### Creation (Admin)
1. Admin defines plan
2. Sets pricing, features, limits
3. Activates when ready

### Updates (Admin)
- Can modify name, description, features
- Price changes don't affect existing subscriptions
- Deactivating hides from purchase options

### Deletion
- Soft delete via is_active = false
- Cannot delete if active subscriptions exist

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User | No | Active only | No | No |
| Admin | Yes | All | Yes | Soft only |
| System | No | All | No | No |

---

## Constraints

1. **Key uniqueness:** Globally unique
2. **Price validity:** Prices >= 0
3. **Feature consistency:** Valid feature keys

---

## Dashboard Usage

### User Dashboard
- Billing page shows available plans
- Current plan highlighted
- Upgrade/downgrade options

### Admin Dashboard
- Plan management
- Subscriber counts per plan
- Revenue analytics

---

## Related Documentation

- [[data-model/08-billing/user-subscription|User Subscription]]
- [[data-model/08-billing/payment|Payment]]
- [[data-model/06-shop/user-inventory|User Inventory]] - Plan benefits
- [[data-model/02-habits/streak-freeze|Streak Freeze]] - Plan includes freezes
- [[data-model/09-admin/admin-roles|Admin Roles]] - Plan management
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
