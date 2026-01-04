# System Settings

## Purpose

Manage platform-wide configuration values without code deployments. System settings control behavior across the application, from feature limits to display text.

## Data Displayed

### Settings List View

| Field | Description |
|-------|-------------|
| Key | Unique identifier |
| Value | Current setting value |
| Category | Grouping (limits, display, billing, etc.) |
| Description | What the setting controls |
| Is Public | Whether exposed to frontend |
| Updated At | Last modification time |
| Updated By | Admin who last changed |

## Setting Categories

| Category | Description | Examples |
|----------|-------------|----------|
| `limits` | Feature restrictions | max_habits_free, max_focus_duration |
| `display` | UI text and messages | welcome_message, maintenance_notice |
| `billing` | Payment configuration | trial_days, grace_period_days |
| `rewards` | Gamification values | daily_login_coins, streak_bonus_multiplier |
| `notifications` | Alert settings | expiry_warning_days, digest_frequency |
| `security` | Security parameters | session_timeout_minutes, max_login_attempts |

## Actions Available

### List Settings

**Endpoint:** `GET /api/admin/settings`

**Query Parameters:**
- `category` - Filter by category (optional)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "key": "max_habits_free",
      "value": "5",
      "description": "Maximum habits for free plan users",
      "category": "limits",
      "is_public": true,
      "updated_at": "2025-12-25T10:00:00Z",
      "updated_by": "admin-uuid"
    }
  ]
}
```

**Required Role:** admin

### Update Setting

**Endpoint:** `PUT /api/admin/settings`

**Request Body:**
```json
{
  "key": "max_habits_free",
  "value": "7"
}
```

**Required Role:** admin

**Must Log:**
- Admin ID
- Setting key
- Old value
- New value

### Create Setting

**Endpoint:** `POST /api/admin/settings`

**Request Body:**
```json
{
  "key": "new_setting_key",
  "value": "initial_value",
  "description": "What this setting controls",
  "category": "limits",
  "is_public": false
}
```

**Required Role:** admin (super_admin for security category)

**Must Log:**
- Admin ID
- Setting key
- Initial value
- Category

## Common Settings

### Limits Category

| Key | Default | Description |
|-----|---------|-------------|
| `max_habits_free` | 5 | Habit limit for free users |
| `max_habits_pro` | 20 | Habit limit for pro users |
| `max_habits_premium` | unlimited | Habit limit for premium |
| `max_focus_duration` | 120 | Max focus session minutes |
| `max_daily_completions` | 50 | Anti-abuse limit |

### Rewards Category

| Key | Default | Description |
|-----|---------|-------------|
| `daily_login_coins` | 5 | Coins for daily login |
| `habit_completion_xp` | 10 | XP per habit completion |
| `streak_bonus_multiplier` | 1.5 | Streak reward multiplier |
| `level_up_coins` | 100 | Coins on level up |

### Billing Category

| Key | Default | Description |
|-----|---------|-------------|
| `trial_days` | 7 | Free trial duration |
| `grace_period_days` | 3 | Days after expiry before downgrade |
| `order_expiry_minutes` | 30 | Payment order timeout |

### Notifications Category

| Key | Default | Description |
|-----|---------|-------------|
| `expiry_warning_days` | 7,3,1 | Days before expiry to notify |
| `digest_frequency` | daily | Summary email frequency |

## Error Handling

| Error | Cause | Response |
|-------|-------|----------|
| Key not found | Invalid setting key | 404 |
| Duplicate key | Key already exists | 400 |
| Invalid value | Value doesn't match expected format | 400 |
| Protected setting | Attempting to modify system setting | 403 |
| Invalid category | Unknown category | 400 |

## Security Boundaries

- Security category settings require super_admin
- Some settings are read-only (system-managed)
- Value changes take effect immediately
- No setting can be deleted (only updated)

## Audit Requirements

All setting changes MUST log:

| Field | Description |
|-------|-------------|
| `admin_id` | Who made the change |
| `action` | "update_setting" or "create_setting" |
| `target_type` | "setting" |
| `target_id` | Setting key |
| `details` | Old value, new value |
| `created_at` | Timestamp |

## Public vs Private Settings

**Public Settings (`is_public = true`):**
- Exposed to frontend via public API
- Used for UI configuration
- No sensitive data

**Private Settings (`is_public = false`):**
- Admin-only access
- Backend configuration
- May contain sensitive thresholds

## Setting Value Types

All settings are stored as strings. Frontend/backend must parse:

| Type | Storage | Example |
|------|---------|---------|
| Number | "100" | max_habits_free |
| Boolean | "true" / "false" | feature_enabled |
| Array | "7,3,1" | expiry_warning_days |
| JSON | '{"key": "value"}' | complex_config |

## Open Questions

1. Should settings support environment-specific values?
2. Should there be a "reset to default" action?
3. Should setting changes require confirmation for critical values?
4. Should there be a settings change history view?
5. Should settings support scheduled changes (e.g., holiday promotions)?
6. Should there be validation rules per setting key?
