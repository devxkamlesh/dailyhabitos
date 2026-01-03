# Friendship Entity

**Domain:** Social  
**Ownership:** User  
**Mutability:** User-controlled

---

## Purpose

The `friendship` entity tracks friend relationships between [[data-model/01-user-core/user|users]]. Uses directional model where each direction is a separate record. Friends appear on [[data-model/07-social/leaderboard|leaderboards]] and can view each other's [[data-model/01-user-core/user-profile|profiles]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id (requester) |
| friend_id | UUID | Yes | - | FK to user.id (target) |
| status | Enum | Yes | 'pending' | Relationship status |
| created_at | Timestamp | Yes | NOW() | Request time |
| accepted_at | Timestamp | No | null | Acceptance time |

---

## Status Values

| Status | Description |
|--------|-------------|
| pending | Request sent, awaiting response |
| accepted | Mutual friendship established |
| blocked | User blocked by friend |

---

## Directional Model

Each friendship creates TWO records:
- User A → User B (A's view)
- User B → User A (B's view)

This allows:
- Different status per direction (blocking)
- Efficient queries for "my friends"
- Independent relationship management

---

## Status Transitions

```
┌─────────┐
│ (none)  │
└────┬────┘
     │ send request
     ▼
┌─────────┐     ┌──────────┐
│ Pending │────▶│ Accepted │
└────┬────┘     └──────────┘
     │ reject/cancel
     ▼
┌─────────┐
│ (none)  │
└─────────┘

Any state can transition to Blocked
```

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Requester |
| [[data-model/01-user-core/user\|user]] | N:1 | Target |
| [[data-model/01-user-core/user-profile\|user_profile]] | Via user | Display info |

---

## Lifecycle

### Send Request
1. User A sends request to User B
2. Create record: (A, B, 'pending')
3. Create record: (B, A, 'pending')
4. Send [[data-model/10-notifications/notification|notification]] to User B

### Accept Request
1. User B accepts
2. Update both records to 'accepted'
3. Set accepted_at
4. Send [[data-model/10-notifications/notification|notification]] to User A

### Reject/Cancel
1. Delete both records
2. No notification (silent)

### Block
1. Update own record to 'blocked'
2. Other record unchanged or deleted

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | Yes | Own only | Own only | Own only |
| User (other) | No | Mutual only | No | No |
| Admin | No | All | No | No |
| System | No | All | Yes | Yes |

---

## Constraints

1. **No self-friendship:** user_id != friend_id
2. **Unique pair:** Unique (user_id, friend_id)
3. **Valid users:** Both IDs must exist

---

## Query Patterns

### Get my friends
```sql
SELECT * FROM friendship 
WHERE user_id = ? AND status = 'accepted'
```

### Get pending requests
```sql
SELECT * FROM friendship 
WHERE friend_id = ? AND status = 'pending'
```

### Check if friends
```sql
SELECT * FROM friendship 
WHERE user_id = ? AND friend_id = ? AND status = 'accepted'
```

---

## Dashboard Usage

### User Dashboard
- Friends list
- Pending requests
- Friend search
- Block management

### Admin Dashboard
- Friendship statistics
- No individual access

---

## Important Note

The `friendship` table has foreign keys to `user` table, NOT `user_profile`. When displaying friend information, profiles must be fetched separately:

```javascript
// Correct approach
const friendships = await getFriendships(userId)
const friendIds = friendships.map(f => f.friend_id)
const profiles = await getProfiles(friendIds)
```

---

## Related Documentation

- [[data-model/01-user-core/user|User Entity]]
- [[data-model/01-user-core/user-profile|User Profile]]
- [[data-model/07-social/leaderboard|Leaderboard]]
- [[data-model/10-notifications/notification|Notification]] - Friend request alerts
- [[data-model/99-reference/data-ownership|Data Ownership]]
