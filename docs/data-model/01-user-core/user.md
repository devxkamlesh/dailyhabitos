# User Entity

**Domain:** Identity  
**Ownership:** System  
**Mutability:** Partial (email immutable, status mutable)

---

## Purpose

The `user` entity is the root identity record linking to Supabase Auth. It serves as the foreign key target for all user-related data including [[data-model/02-habits/habit|habits]], [[data-model/03-rewards/reward-balance|rewards]], [[data-model/04-focus/focus-session|focus sessions]], and [[data-model/05-journal/journal-entry|journal entries]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Auth-generated | Primary key, matches auth.users.id |
| email | String(255) | Yes | - | Unique email address |
| is_banned | Boolean | Yes | false | Account access restriction |
| ban_type | Enum | No | null | 'temp' or 'permanent' |
| ban_reason | Text | No | null | Admin-provided reason |
| banned_at | Timestamp | No | null | When ban was applied |
| banned_until | Timestamp | No | null | Temp ban expiry |
| banned_by | UUID | No | null | Admin who issued ban |
| created_at | Timestamp | Yes | NOW() | Account creation time |
| updated_at | Timestamp | Yes | NOW() | Last modification time |

---

## States

```
┌─────────────┐
│   Created   │
└──────┬──────┘
       │
       ▼
┌─────────────┐     ┌─────────────┐
│   Active    │────▶│  Temp Ban   │
└──────┬──────┘     └──────┬──────┘
       │                   │
       │                   │ (auto-expire)
       │                   ▼
       │           ┌─────────────┐
       │◀──────────│   Active    │
       │           └─────────────┘
       │
       ▼
┌─────────────┐
│ Permanent   │
│    Ban      │
└─────────────┘
```

### State Definitions

| State | is_banned | ban_type | Description |
|-------|-----------|----------|-------------|
| Active | false | null | Normal account access |
| Temp Ban | true | 'temp' | Restricted until banned_until |
| Permanent Ban | true | 'permanent' | Indefinitely restricted |

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user-profile\|user_profile]] | 1:1 | Display information |
| [[data-model/01-user-core/user-settings\|user_setting]] | 1:1 | Preferences |
| [[data-model/03-rewards/reward-balance\|reward_balance]] | 1:1 | XP, coins, level |
| [[data-model/02-habits/habit\|habit]] | 1:N | User's habits |
| [[data-model/04-focus/focus-session\|focus_session]] | 1:N | Focus sessions |
| [[data-model/05-journal/journal-entry\|journal_entry]] | 1:N | Journal entries |
| [[data-model/08-billing/user-subscription\|user_subscription]] | 1:1 | Active subscription |
| [[data-model/07-social/friendship\|friendship]] | N:N | Friend relationships |

---

## Lifecycle

### Creation
1. User signs up via Supabase Auth
2. Auth trigger creates `user` record
3. Cascade trigger creates `user_profile`
4. Cascade trigger creates `user_setting`
5. Cascade trigger creates `reward_balance`

### Deletion
- **Soft delete:** Set `is_banned = true` (preserve data)
- **Hard delete:** GDPR request triggers anonymization
- **Cascade:** All related records deleted or anonymized

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | No | Own only | Limited | No |
| User (other) | No | No | No | No |
| Admin | No | All | Ban fields | No |
| System | Yes | All | All | Yes |

### User-Updatable Fields
- None (profile/settings are separate entities)

### Admin-Updatable Fields
- is_banned
- ban_type
- ban_reason
- banned_at
- banned_until
- banned_by

---

## Constraints

1. **Email uniqueness:** Globally unique
2. **Auth linkage:** id must exist in auth.users
3. **Ban consistency:** If is_banned=true, ban_type must be set
4. **Temp ban expiry:** If ban_type='temp', banned_until required

---

## Security Considerations

- Email is PII - handle with care per [[05-security/rls-policies|RLS Policies]]
- Ban status checked on every authenticated request
- Temp bans auto-expire via database trigger
- Ban history logged in [[data-model/09-admin/user-ban#Ban History|user_ban_history]]
- All sensitive operations recorded in [[data-model/11-audit/audit-log|audit_log]]

---

## Related Documentation

- [[data-model/01-user-core/user-profile|User Profile]]
- [[data-model/01-user-core/user-states|User States]]
- [[data-model/09-admin/user-ban|Ban System]]
- [[05-security/rls-policies|RLS Policies]]
