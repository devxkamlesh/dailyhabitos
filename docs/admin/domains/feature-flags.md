# Feature Flags

## Purpose

Control feature availability across the platform without code deployments. Feature flags enable:

- Gradual rollouts
- A/B testing
- Plan-based feature gating
- Maintenance mode for specific features
- Coming soon placeholders
- Beta testing with specific users

## Data Displayed

### Flag List View

| Field | Description |
|-------|-------------|
| Feature Key | Unique identifier (e.g., `habits`, `focus`, `journal`) |
| Feature Name | Display name |
| Type | `page`, `feature`, or `api` |
| Status | `active`, `coming_soon`, `maintenance`, `deprecated` |
| Enabled | Master on/off toggle |
| Required Plan | Minimum plan for access |
| Category | Grouping (core, premium, experimental) |
| Sort Order | Display ordering |

### Flag Detail View

All list fields plus:

| Field | Description |
|-------|-------------|
| Description | What the feature does |
| Icon | UI icon identifier |
| Route | Associated URL path |
| Disabled Title | Message title when disabled |
| Disabled Message | Explanation when disabled |
| Disabled Icon | Icon shown when disabled |
| Show ETA | Whether to show expected availability |
| ETA Date | Expected availability date |
| Allowed Plans | Array of plans that can access |
| Rollout Percentage | Percentage of users with access (0-100) |
| Beta User IDs | Specific users with access |
| Show in Sidebar | Whether to display in navigation |
| Change History | Recent modifications |

## Actions Available

### List All Flags

**Endpoint:** `GET /api/admin/feature-flags`

**Response:** Array of all feature flags ordered by `sort_order`

**Required Role:** admin

### Get Flag Details

**Endpoint:** `GET /api/admin/feature-flags/[id]`

**Response:** Flag data plus recent change logs

**Required Role:** admin

### Create Flag

**Endpoint:** `POST /api/admin/feature-flags`

**Request Body:**
```json
{
  "feature_key": "new_feature",
  "feature_name": "New Feature",
  "feature_type": "page",
  "description": "Description of the feature",
  "icon": "sparkles",
  "route": "/new-feature",
  "enabled": false,
  "status": "coming_soon",
  "disabled_title": "Coming Soon",
  "disabled_message": "This feature is under development",
  "required_plan": "pro",
  "category": "premium",
  "sort_order": 10
}
```

**Required Role:** admin

**Must Log:**
- Admin ID
- Action: "created"
- Feature ID

### Update Flag

**Endpoint:** `PATCH /api/admin/feature-flags/[id]`

**Request Body:** Partial flag object + optional `reason`

```json
{
  "enabled": true,
  "status": "active",
  "reason": "Feature ready for production"
}
```

**Required Role:** admin

**Must Log:**
- Admin ID
- Feature ID
- Each field changed (old value → new value)
- Reason (if provided)

### Delete Flag

**Endpoint:** `DELETE /api/admin/feature-flags/[id]`

**Request Body:**
```json
{
  "reason": "Feature deprecated and removed"
}
```

**Required Role:** admin

**Must Log:**
- Admin ID
- Feature ID
- Reason

## Feature Status States

| Status | Meaning | User Experience |
|--------|---------|-----------------|
| `active` | Fully available | Normal access |
| `coming_soon` | In development | Placeholder with ETA |
| `maintenance` | Temporarily unavailable | Maintenance message |
| `deprecated` | Being phased out | Warning + limited access |

## Access Control Logic

Feature access is determined by:

1. **Enabled Check** - Is `enabled = true`?
2. **Status Check** - Is `status = 'active'`?
3. **Plan Check** - Does user's plan meet `required_plan`?
4. **Rollout Check** - Is user in `rollout_percentage`?
5. **Beta Check** - Is user ID in `beta_user_ids`?

Access is granted if:
- Feature is enabled AND active, AND
- User meets plan requirement OR is in beta list OR passes rollout percentage

## Error Handling

| Error | Cause | Response |
|-------|-------|----------|
| Duplicate key | Feature key already exists | 400 with message |
| Invalid status | Unknown status value | 400 with valid options |
| Invalid plan | Unknown plan type | 400 with valid options |
| Flag not found | Invalid ID | 404 |
| Delete protected | Core feature | 403 with explanation |

## Security Boundaries

- Only admins can modify feature flags
- Core features (habits, auth) cannot be disabled
- Changes are immediately effective (no cache)
- All changes are logged with admin ID

## Audit Requirements

All feature flag operations MUST log to `feature_flag_logs`:

| Field | Description |
|-------|-------------|
| `feature_id` | Affected flag |
| `action` | created/updated/deleted |
| `field_changed` | Which field (for updates) |
| `old_value` | Previous value |
| `new_value` | New value |
| `changed_by` | Admin user ID |
| `changed_at` | Timestamp |
| `reason` | Admin-provided reason |
| `ip_address` | Admin's IP |

## Protected Features

These features cannot be disabled or deleted:

- `auth` - Authentication system
- `habits` - Core habit tracking
- `dashboard` - Main dashboard

Attempting to disable protected features returns 403.

## Open Questions

1. Should there be a "preview" mode for admins to see disabled features?
2. Should rollout percentage be deterministic (same users always) or random?
3. Should there be a "schedule" feature for automatic enable/disable?
4. Should feature flags support environment-specific values (dev/staging/prod)?
5. How should feature flag changes be communicated to connected clients?
