# Audit Logs

## Purpose

Provide a complete, immutable record of all administrative actions for security, compliance, and accountability. Audit logs answer "who did what, when, and why" for any admin operation.

## Data Displayed

### Log Entry Fields

| Field | Description |
|-------|-------------|
| ID | Unique log entry identifier |
| Admin ID | User ID of admin who performed action |
| Admin Email | Email for quick identification |
| Action | What was done (ban_user, update_setting, etc.) |
| Target Type | Category of affected entity (user, badge, setting) |
| Target ID | Specific entity affected |
| Details | JSON with action-specific data |
| IP Address | Admin's IP (if captured) |
| Created At | Timestamp of action |

## Actions Available

### View Audit Logs

**Endpoint:** `GET /api/admin/audit-logs`

**Query Parameters:**
- `page` - Page number (default: 1)
- `pageSize` - Results per page (default: 50, max: 100)
- `adminId` - Filter by specific admin
- `action` - Filter by action type
- `targetType` - Filter by target type
- `startDate` - Filter from date (ISO 8601)
- `endDate` - Filter to date (ISO 8601)

**Response:**
```json
{
  "success": true,
  "data": {
    "data": [
      {
        "id": "uuid",
        "admin_id": "admin-uuid",
        "admin_email": "admin@example.com",
        "action": "ban_user",
        "target_type": "user",
        "target_id": "user-uuid",
        "details": {
          "reason": "Terms of service violation"
        },
        "ip_address": "192.168.1.1",
        "created_at": "2025-12-25T10:00:00Z"
      }
    ],
    "total": 1000,
    "page": 1,
    "pageSize": 50,
    "totalPages": 20
  }
}
```

**Required Role:** admin, analyst (read-only)

## Logged Actions

### User Management

| Action | Target Type | Details |
|--------|-------------|---------|
| `ban_user` | user | reason, duration |
| `unban_user` | user | - |
| `update_plan` | user | old_plan, new_plan, expires_at |
| `grant_rewards` | user | coins, gems, xp |
| `award_badge` | user | badge_id |

### Badge Management

| Action | Target Type | Details |
|--------|-------------|---------|
| `create_badge` | badge | name, rarity, category |
| `update_badge` | badge | changed fields |
| `delete_badge` | badge | name |

### Feature Flags

| Action | Target Type | Details |
|--------|-------------|---------|
| `create_flag` | feature_flag | feature_key |
| `update_flag` | feature_flag | field, old_value, new_value |
| `delete_flag` | feature_flag | feature_key, reason |

### System Settings

| Action | Target Type | Details |
|--------|-------------|---------|
| `update_setting` | setting | old_value, new_value |
| `create_setting` | setting | initial_value, category |

### Content Moderation

| Action | Target Type | Details |
|--------|-------------|---------|
| `review_report` | report | action_taken, notes |

### Announcements

| Action | Target Type | Details |
|--------|-------------|---------|
| `send_announcement` | announcement | title, target |

## Error Handling

| Error | Cause | Response |
|-------|-------|----------|
| Invalid date range | End before start | 400 with message |
| Invalid action filter | Unknown action type | 400 with valid options |
| Query timeout | Large result set | 504 with partial data |

## Security Boundaries

- Audit logs are append-only (no modification or deletion)
- Moderators see limited log types (no admin-on-admin actions)
- Analysts have read-only access
- Super admin actions on other admins are logged separately
- IP addresses may be masked for privacy compliance

## Audit Log Retention

| Log Type | Retention Period |
|----------|------------------|
| User actions | 2 years |
| Security events | 5 years |
| Financial actions | 7 years |
| General admin | 1 year |

## Log Integrity

Audit logs should be:

1. **Immutable** - Cannot be modified after creation
2. **Complete** - Every admin action is logged
3. **Timestamped** - Server-side timestamps only
4. **Attributable** - Always linked to admin ID
5. **Detailed** - Sufficient context to understand action

## Filtering Best Practices

### Common Queries

**All actions by specific admin:**
```
?adminId=admin-uuid
```

**All user bans in date range:**
```
?action=ban_user&startDate=2025-12-01&endDate=2025-12-31
```

**All setting changes:**
```
?targetType=setting
```

**Recent security events:**
```
?action=ban_user,unban_user&pageSize=100
```

## Export Capability

Audit logs should be exportable for:
- Compliance audits
- Security investigations
- Legal requirements

**Export Formats:** CSV, JSON

**Export Logging:** Export operations themselves are logged.

## Open Questions

1. Should there be real-time audit log streaming for security monitoring?
2. Should audit logs include request/response bodies for debugging?
3. Should there be automatic alerts for suspicious patterns?
4. How should audit logs handle GDPR right-to-erasure requests?
5. Should there be a separate "security events" view?
6. Should audit logs be searchable by details content?
