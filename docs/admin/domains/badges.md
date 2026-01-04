# Badges

## Purpose

Manage the gamification badge system. Badges reward users for achievements and milestones, contributing to engagement and retention. Admins can create, modify, and manage badges without code changes.

## Data Displayed

### Badge List View

| Field | Description |
|-------|-------------|
| Name | Badge display name |
| Description | What the badge represents |
| Icon | Visual identifier |
| Rarity | common, rare, epic, legendary |
| Category | streak, level, category_mastery, special, event, social |
| XP Reward | XP granted on earn |
| Coin Reward | Coins granted on earn |
| Is Active | Whether badge can be earned |

### Badge Detail View

All list fields plus:

| Field | Description |
|-------|-------------|
| Requirement Type | What triggers earning (streak, level, etc.) |
| Requirement Value | Threshold to earn |
| AP Reward | Achievement points (if applicable) |
| Is Time Limited | Event/seasonal badge |
| Is Purchasable | Can be bought in shop |
| Coin Price | Shop price |
| Sort Order | Display ordering |
| Created At | When badge was created |

## Badge Categories

| Category | Description | Example |
|----------|-------------|---------|
| `streak` | Consecutive day achievements | "7-Day Warrior" |
| `level` | Level milestones | "Level 10 Master" |
| `category_mastery` | Habit category completion | "Fitness Champion" |
| `special` | Unique achievements | "Early Adopter" |
| `event` | Time-limited events | "Holiday Hero 2025" |
| `social` | Social features | "Community Helper" |

## Badge Rarities

| Rarity | Color | Typical Requirements |
|--------|-------|---------------------|
| `common` | Gray | Easy to achieve |
| `rare` | Blue | Moderate effort |
| `epic` | Purple | Significant achievement |
| `legendary` | Gold | Exceptional dedication |

## Actions Available

### List All Badges

**Endpoint:** `GET /api/admin/badges`

**Response:** Array of all badges ordered by rarity, then name

**Required Role:** admin

### Create Badge

**Endpoint:** `POST /api/admin/badges`

**Request Body:**
```json
{
  "name": "Week Warrior",
  "description": "Complete habits for 7 consecutive days",
  "icon": "fire",
  "rarity": "common",
  "category": "streak",
  "requirement_type": "streak",
  "requirement_value": 7,
  "xp_reward": 100,
  "coin_reward": 50,
  "is_time_limited": false,
  "is_purchasable": false,
  "sort_order": 10
}
```

**Required Role:** admin

**Must Log:**
- Admin ID
- Action: "create_badge"
- Badge ID
- Badge name

### Update Badge

**Endpoint:** `PUT /api/admin/badges/[id]`

**Request Body:** Partial badge object

```json
{
  "xp_reward": 150,
  "coin_reward": 75
}
```

**Required Role:** admin

**Must Log:**
- Admin ID
- Action: "update_badge"
- Badge ID
- Changed fields

### Delete Badge

**Endpoint:** `DELETE /api/admin/badges/[id]`

**Behavior:** Soft delete - sets `is_active = false`

**Required Role:** admin

**Must Log:**
- Admin ID
- Action: "delete_badge"
- Badge ID

### Award Badge to User

**Endpoint:** Via admin service (not direct API)

**Process:**
1. Admin selects user and badge
2. System checks if user already has badge
3. If not, badge is awarded
4. User receives associated rewards

**Required Role:** admin

**Must Log:**
- Admin ID
- Action: "award_badge"
- Target user ID
- Badge ID

## Error Handling

| Error | Cause | Response |
|-------|-------|----------|
| Duplicate name | Badge name exists | 400 with message |
| Invalid rarity | Unknown rarity value | 400 with valid options |
| Invalid category | Unknown category | 400 with valid options |
| Badge not found | Invalid ID | 404 |
| Already has badge | User already earned | 400 with message |
| Negative rewards | Invalid reward values | 400 with validation error |

## Security Boundaries

- Only admins can create/modify badges
- Badge deletion is soft (preserves user history)
- Manual badge awards are logged
- Reward values have reasonable limits

## Audit Requirements

All badge operations MUST log to `audit_logs`:

| Action | What to Log |
|--------|-------------|
| Create | Badge ID, name, all initial values |
| Update | Badge ID, changed fields with old/new values |
| Delete | Badge ID, name |
| Award | Badge ID, target user ID, reason |

## Badge Earning Logic

Badges are typically earned automatically by triggers:

1. **Streak Badges** - Triggered when `reward_balance.current_streak` reaches threshold
2. **Level Badges** - Triggered when `reward_balance.level` reaches threshold
3. **Category Badges** - Triggered by habit completion counts in category
4. **Special Badges** - Manually awarded or triggered by specific events
5. **Event Badges** - Time-limited, often manually awarded

## Open Questions

1. Should there be a badge preview/draft state before publishing?
2. Should badge rewards be retroactively applied if values change?
3. Should there be a "revoke badge" capability?
4. How should time-limited badges handle timezone differences?
5. Should there be badge "tiers" (bronze/silver/gold versions)?
6. Should users be notified when new badges are added?
