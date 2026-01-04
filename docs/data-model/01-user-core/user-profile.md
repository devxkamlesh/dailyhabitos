# User Profile Entity

**Domain:** Identity  
**Ownership:** User  
**Mutability:** Full (user-controlled)

---

## Purpose

The `user_profile` entity stores public-facing display information. Separated from [[data-model/01-user-core/user|user]] to allow flexible privacy controls and public profile sharing on [[data-model/07-social/leaderboard|leaderboards]] and [[data-model/07-social/friendship|friend lists]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| username | String(50) | No | null | Unique handle (@username) |
| display_name | String(100) | Yes | - | Public display name |
| bio | Text | No | null | Profile description |
| avatar_url | Text | No | null | Custom avatar URL (unused) |
| avatar_config | JSONB | No | {"style": "adventurer"} | DiceBear avatar config |
| timezone | String(50) | No | 'UTC' | User's timezone |
| social_links | JSONB | No | {} | External profile links |
| privacy_level | Enum | No | 'public' | Profile visibility |
| show_on_leaderboard | Boolean | No | true | Leaderboard opt-in |
| is_public | Boolean | No | true | Profile discoverability |
| created_at | Timestamp | Yes | NOW() | Record creation |
| updated_at | Timestamp | Yes | NOW() | Last modification |

---

## Privacy Levels

| Level | Description | Visible To |
|-------|-------------|------------|
| public | Fully visible | Anyone |
| friends | Limited visibility | Friends only |
| private | Hidden | Self only |

---

## Avatar System

Avatars use DiceBear API exclusively. The `avatar_config` stores configuration used to generate avatars displayed on [[data-model/07-social/leaderboard|leaderboards]], [[data-model/07-social/friendship|friend lists]], and public profiles:

```json
{
  "style": "adventurer",
  "seed": "username_or_id",
  "backgroundColor": "#ffffff"
}
```

**Important:** Google/OAuth profile pictures are NOT used. All users get DiceBear avatars.

Avatar URL pattern:
```
https://api.dicebear.com/7.x/{style}/svg?seed={seed}
```

Users can customize avatars via [[data-model/06-shop/shop-item|shop items]] stored in [[data-model/06-shop/user-inventory|user_inventory]].

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | 1:1 | Parent identity |
| [[data-model/07-social/leaderboard\|leaderboard_snapshot]] | 1:N | Ranking entries |

---

## Lifecycle

### Creation
- Auto-created when `user` record is created
- `display_name` defaults to email prefix or "User"
- `username` initially null (user sets later)

### Updates
- User can modify all fields except id, user_id
- Username changes may be rate-limited
- Privacy changes take effect immediately

### Deletion
- Soft delete via `is_public = false`
- Hard delete only via GDPR request

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | No | Yes | Yes | No |
| User (other) | No | If public | No | No |
| Admin | No | All | No | No |
| System | Yes | All | Yes | Yes |

### Publicly Readable Fields (if is_public=true)
- username
- display_name
- bio
- avatar_config
- show_on_leaderboard

### Private Fields (self only)
- timezone
- social_links
- privacy_level

---

## Constraints

1. **Username uniqueness:** Globally unique when set
2. **Username format:** Alphanumeric + underscore, 3-50 chars
3. **Display name required:** Cannot be empty
4. **One profile per user:** user_id is unique

---

## Validation Rules

| Field | Rule |
|-------|------|
| username | `/^[a-zA-Z0-9_]{3,50}$/` |
| display_name | 1-100 characters |
| bio | Max 500 characters |
| timezone | Valid IANA timezone |

---

## Dashboard Usage

### User Dashboard
- Profile card displays: avatar, display_name, username
- Settings page allows editing all fields
- Privacy controls in settings

### Admin Dashboard
- User list shows: avatar, display_name, email, username
- Read-only view (no admin editing of profiles)

---

## Related Documentation

- [[data-model/01-user-core/user|User Entity]]
- [[data-model/01-user-core/user-settings|User Settings]]
- [[data-model/01-user-core/user-states|User States]]
- [[data-model/07-social/leaderboard|Leaderboard]] - Profile in rankings
- [[data-model/07-social/friendship|Friendship]] - Profile display
- [[data-model/06-shop/user-inventory|User Inventory]] - Equipped items
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
