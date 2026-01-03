# Data Ownership Reference

## Purpose

Define who owns and controls each data entity. See [[05-security/rls-policies|RLS Policies]] for enforcement and [[data-model/99-reference/entity-relationships|Entity Relationships]] for structure.

---

## Ownership Categories

### User-Owned
User can create, read, update, delete their own data.

| Entity | Create | Read | Update | Delete |
|--------|--------|------|--------|--------|
| [[data-model/01-user-core/user-profile\|user_profile]] | Auto | Own | Own | No |
| [[data-model/01-user-core/user-settings\|user_setting]] | Auto | Own | Own | No |
| [[data-model/02-habits/habit\|habit]] | Yes | Own | Own | Soft |
| [[data-model/05-journal/journal-entry\|journal_entry]] | Yes | Own | Own | Yes |
| [[data-model/07-social/friendship\|friendship]] | Yes | Own | Own | Yes |

### System-Owned (User-Triggered)
System creates based on user actions. User can only read.

| Entity | Trigger | User Access |
|--------|---------|-------------|
| [[data-model/02-habits/habit-completion\|habit_completion]] | Complete habit | Read own |
| [[data-model/02-habits/habit-streak\|habit_streak]] | Completion calc | Read own |
| [[data-model/03-rewards/reward-balance\|reward_balance]] | Auto-created | Read own |
| [[data-model/03-rewards/reward-transaction\|reward_transaction]] | Rewards/purchases | Read own |
| [[data-model/04-focus/focus-session\|focus_session]] | Start focus | Read own |
| [[data-model/06-shop/user-inventory\|user_inventory]] | Purchase | Read own |
| [[data-model/06-shop/shop-transaction\|shop_transaction]] | Purchase | Read own |
| [[data-model/03-rewards/achievements#User Achievement\|user_achievement]] | Achievement earned | Read own |
| [[data-model/10-notifications/notification\|notification]] | System events | Read own |

### System-Owned (Autonomous)
System creates and manages without direct user action.

| Entity | Purpose |
|--------|---------|
| [[data-model/07-social/leaderboard\|leaderboard_snapshot]] | Periodic rankings |
| [[data-model/11-audit/audit-log\|audit_log]] | Security logging |
| [[data-model/11-audit/analytics-event\|analytics_event]] | Usage tracking |

### Admin-Owned
Only admins can create and modify.

| Entity | Admin Access | User Access |
|--------|--------------|-------------|
| [[data-model/03-rewards/achievements#Achievement Definition\|achievement_definition]] | Full CRUD | Read active |
| [[data-model/06-shop/shop-item\|shop_item]] | Full CRUD | Read active |
| [[data-model/08-billing/subscription-plan\|subscription_plan]] | Full CRUD | Read active |
| [[data-model/09-admin/admin-roles\|admin_role]] | Full CRUD | None |
| [[data-model/09-admin/feature-flags\|feature_flag]] | Full CRUD | None |
| [[data-model/09-admin/system-config\|system_config]] | Full CRUD | None |

---

## Immutable Data

These entities cannot be modified after creation:

| Entity | Reason |
|--------|--------|
| habit_completion | Audit trail |
| reward_transaction | Financial integrity |
| shop_transaction | Financial integrity |
| user_achievement | Permanent accomplishment |
| audit_log | Security compliance |
| analytics_event | Data integrity |
| payment_transaction | Financial compliance |

---

## Soft Delete vs Hard Delete

### Soft Delete (Preserve Data)
| Entity | Method |
|--------|--------|
| habit | deleted_at timestamp |
| user_profile | is_active flag |

### Hard Delete (Remove Data)
| Entity | Condition |
|--------|-----------|
| journal_entry | User request |
| friendship | User action |
| notification | Expiration/dismiss |

### Never Delete
| Entity | Reason |
|--------|--------|
| reward_transaction | Audit trail |
| payment_transaction | Financial compliance |
| audit_log | Security compliance |
| user_achievement | Permanent record |

---

## GDPR Considerations

### On Deletion Request
1. Anonymize [[data-model/01-user-core/user|user]] record (keep ID, remove email)
2. Delete [[data-model/01-user-core/user-profile|user_profile]] content
3. Delete [[data-model/05-journal/journal-entry|journal_entry]] content
4. Anonymize [[data-model/11-audit/audit-log|audit_log]] actor_id
5. Delete [[data-model/11-audit/analytics-event|analytics_event]] user_id
6. Preserve [[data-model/03-rewards/reward-transaction|transaction]] records (anonymized)

### Data Export
User can export:
- [[data-model/01-user-core/user-profile|Profile]] information
- [[data-model/02-habits/habit|Habit]] definitions and [[data-model/02-habits/habit-completion|completions]]
- [[data-model/05-journal/journal-entry|Journal]] entries
- [[data-model/03-rewards/achievements|Achievement]] list
- [[data-model/03-rewards/reward-transaction|Transaction]] history

---

## Cross-Entity Ownership

### User → Habit → Completion
```
user (owns) → habit (owns) → habit_completion (system-created)
```

### User → Subscription → Payment
```
user (owns) → user_subscription (system-managed) → payment_order (system-created)
```

### Admin → Shop Item → User Inventory
```
admin (owns) → shop_item (defines) → user_inventory (user-purchased)
```

---

## Related Documentation

- [[data-model/99-reference/dashboard-data|Dashboard Data]]
- [[data-model/99-reference/entity-relationships|Entity Relationships]]
- [[data-model/01-user-core/user|User Entity]]
- [[data-model/11-audit/audit-log|Audit Log]]
- [[05-security/rls-policies|RLS Policies]]
