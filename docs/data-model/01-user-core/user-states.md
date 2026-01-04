# User States and Transitions

## Purpose

Define all possible [[data-model/01-user-core/user|user]] account states and valid transitions. States affect access to [[data-model/02-habits/habit|habits]], [[data-model/04-focus/focus-session|focus]], [[data-model/06-shop/shop-item|shop]], and all other features.

---

## State Diagram

```
                    ┌──────────────────────────────────────────┐
                    │                                          │
                    ▼                                          │
┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐      │
│ Created │───▶│ Active  │───▶│ Temp    │───▶│ Active  │──────┘
└─────────┘    └────┬────┘    │ Banned  │    └─────────┘
                    │         └─────────┘
                    │
                    ▼
               ┌─────────┐
               │Permanent│
               │ Banned  │
               └────┬────┘
                    │
                    ▼
               ┌─────────┐
               │ Deleted │
               │ (GDPR)  │
               └─────────┘
```

---

## State Definitions

### Created
- **Entry:** User completes signup
- **Duration:** Milliseconds (auto-transitions)
- **Capabilities:** None
- **Exit:** Automatic to Active

### Active
- **Entry:** Account creation complete OR temp ban expired OR admin unban
- **Duration:** Indefinite
- **Capabilities:** Full app access
- **Exit:** Admin ban OR GDPR deletion

### Temp Banned
- **Entry:** Admin applies temporary ban
- **Duration:** 1 hour to 30 days
- **Capabilities:** None (blocked at auth layer)
- **Exit:** Auto-expire to Active OR admin unban OR escalate to Permanent

### Permanent Banned
- **Entry:** Admin applies permanent ban
- **Duration:** Indefinite
- **Capabilities:** None
- **Exit:** Admin unban (rare) OR GDPR deletion

### Deleted (GDPR)
- **Entry:** User requests account deletion
- **Duration:** Terminal state
- **Capabilities:** None
- **Exit:** None (irreversible)

---

## State Transitions

| From | To | Trigger | Actor |
|------|-----|---------|-------|
| Created | Active | Auto | System |
| Active | Temp Banned | Ban action | Admin |
| Active | Permanent Banned | Ban action | Admin |
| Temp Banned | Active | Time expiry | System |
| Temp Banned | Active | Unban action | Admin |
| Temp Banned | Permanent Banned | Escalation | Admin |
| Permanent Banned | Active | Unban action | Admin |
| Any | Deleted | GDPR request | User/System |

---

## State Detection Logic

```
IF user.is_banned = false THEN
  state = 'active'
ELSE IF user.ban_type = 'temp' AND user.banned_until > NOW() THEN
  state = 'temp_banned'
ELSE IF user.ban_type = 'temp' AND user.banned_until <= NOW() THEN
  state = 'active' (auto-unban pending)
ELSE IF user.ban_type = 'permanent' THEN
  state = 'permanent_banned'
END IF
```

---

## Capabilities by State

| Capability | Active | Temp Ban | Perm Ban |
|------------|--------|----------|----------|
| Login | ✅ | ❌ | ❌ |
| View dashboard | ✅ | ❌ | ❌ |
| Complete habits | ✅ | ❌ | ❌ |
| Start focus | ✅ | ❌ | ❌ |
| Make purchases | ✅ | ❌ | ❌ |
| Send messages | ✅ | ❌ | ❌ |
| View public profile | ✅ | ✅ | ✅ |
| Request GDPR deletion | ✅ | ✅ | ✅ |

---

## Ban Enforcement Points

| Point | Action |
|-------|--------|
| Login | Reject if banned |
| API middleware | Check ban status |
| WebSocket | Disconnect if banned |
| Session refresh | Invalidate if banned |

All state transitions are logged in [[data-model/11-audit/audit-log|audit_log]] for compliance.

---

## Audit Trail

All state transitions are logged in:
- [[data-model/09-admin/user-ban#Ban History|user_ban_history]] - Ban/unban actions
- [[data-model/11-audit/audit-log|audit_log]] - All sensitive operations

---

## Related Documentation

- [[data-model/01-user-core/user|User Entity]]
- [[data-model/01-user-core/user-profile|User Profile]]
- [[data-model/09-admin/user-ban|Ban System]]
- [[data-model/11-audit/audit-log|Audit Log]]
- [[data-model/99-reference/data-ownership|Data Ownership]]
