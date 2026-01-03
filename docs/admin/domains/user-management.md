# User Management

## Purpose

Enable administrators to view, search, and manage user accounts. This includes viewing user details, managing subscription status, handling bans, and granting rewards for support/promotional purposes.

## Data Displayed

### User List View

| Field | Source | Description |
|-------|--------|-------------|
| Email | `user.email` | Primary identifier |
| Display Name | `user_profile.display_name` | User's chosen name |
| Username | `user_profile.username` | Unique handle |
| Avatar | `user_profile.avatar_url` | Profile image |
| Plan | `user_subscription.subscription_plan.plan_type` | Current subscription tier |
| Status | `user_profile.is_banned` | Active or banned |
| Created | `user.created_at` | Registration date |
| Last Active | `user.last_sign_in_at` | Last login |
| Habits Count | Aggregated from `habit` | Number of active habits |

### User Detail View

All list fields plus:

| Field | Source | Description |
|-------|--------|-------------|
| Coins | `reward_balance.coins` | Current coin balance |
| Gems | `reward_balance.gems` | Current gem balance |
| XP | `reward_balance.xp` | Total experience points |
| Level | `reward_balance.level` | Current level |
| Current Streak | `reward_balance.current_streak` | Active streak days |
| Longest Streak | `reward_balance.longest_streak` | Best streak achieved |
| Subscription Status | `user_subscription.status` | active/expired/cancelled |
| Subscription Expires | `user_subscription.ends_at` | Expiration date |
| Total Completions | Aggregated from `habit_completion` | Lifetime habit completions |
| Ban Reason | `user_profile.ban_reason` | If banned, why |
| Banned At | `user_profile.banned_at` | When ban was applied |

## Actions Available

### View Users

**Endpoint:** `GET /api/admin/users`

**Query Parameters:**
- `page` - Page number (default: 1)
- `pageSize` - Results per page (default: 20, max: 100)
- `search` - Search by email, name, or username
- `plan` - Filter by plan type (free/pro/premium)
- `status` - Filter by status (active/banned)
- `sortBy` - Sort field (created_at/last_sign_in)
- `sortOrder` - Sort direction (asc/desc)

**Required Role:** admin, moderator (limited fields)

### View User Details

**Endpoint:** `GET /api/admin/users/[id]`

**Required Role:** admin, moderator

### Ban User

**Endpoint:** `PUT /api/admin/users/[id]` with ban action

**Process:**
1. Admin provides user ID and ban reason
2. System sets `is_banned = true`, records reason and timestamp
3. User's active sessions are invalidated
4. Action logged to audit trail

**Required Role:** admin (permanent), moderator (temporary up to 7 days)

**Must Log:**
- Admin ID
- Target user ID
- Ban reason
- Ban duration (if temporary)
- Timestamp

### Unban User

**Endpoint:** `PUT /api/admin/users/[id]` with unban action

**Process:**
1. Admin selects banned user
2. System clears ban flags
3. Action logged to audit trail

**Required Role:** admin, moderator (own bans only)

**Must Log:**
- Admin ID
- Target user ID
- Timestamp

### Update User Plan

**Endpoint:** `PUT /api/admin/users/[id]`

**Request Body:**
```json
{
  "plan": "pro",
  "expiresAt": "2025-12-31T23:59:59Z"
}
```

**Use Cases:**
- Promotional upgrades
- Support compensation
- Testing purposes
- Manual subscription fixes

**Required Role:** admin

**Must Log:**
- Admin ID
- Target user ID
- Previous plan
- New plan
- Expiration date
- Reason (should be required)

### Grant Rewards

**Endpoint:** `PUT /api/admin/users/[id]`

**Request Body:**
```json
{
  "grantCoins": 100,
  "grantGems": 10,
  "grantXp": 500
}
```

**Use Cases:**
- Bug compensation
- Contest prizes
- Support gestures
- Testing

**Required Role:** admin

**Must Log:**
- Admin ID
- Target user ID
- Reward type and amount
- Reason (should be required)

## Error Handling

| Error | Cause | Response |
|-------|-------|----------|
| User not found | Invalid user ID | 404 with message |
| Already banned | Attempting to ban banned user | 400 with current status |
| Not banned | Attempting to unban active user | 400 with current status |
| Invalid plan | Plan type not recognized | 400 with valid options |
| Negative rewards | Attempting to grant negative amounts | 400 with validation error |
| Self-action | Admin attempting to ban/modify self | 403 forbidden |

## Security Boundaries

- Admins cannot modify super_admin accounts
- Admins cannot modify other admin accounts (super_admin only)
- Moderators cannot see financial data (subscription amounts)
- All PII access is logged
- Bulk operations require super_admin approval

## Audit Requirements

Every user management action MUST log:
- `admin_id` - Who performed the action
- `action` - What was done (ban_user, unban_user, update_plan, grant_rewards)
- `target_type` - "user"
- `target_id` - Affected user ID
- `details` - JSON with specifics (reason, amounts, etc.)
- `ip_address` - Admin's IP (if available)
- `created_at` - Timestamp

## Open Questions

1. Should there be a "notes" field for admins to add context to user accounts?
2. Should plan changes require a reason field?
3. What is the maximum reward grant amount without super_admin approval?
4. Should there be a user activity log visible to admins?
5. How long should ban history be retained after unban?
