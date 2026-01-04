# Journal Entry Entity

**Domain:** Journal  
**Ownership:** User  
**Mutability:** Full (user-controlled)

---

## Purpose

The `journal_entry` entity stores daily reflections and notes. One entry per day per [[data-model/01-user-core/user|user]], supporting mood tracking and free-form content. Journal data is strictly private per [[data-model/99-reference/data-ownership|data ownership]] rules.

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| entry_date | Date | Yes | - | Date of entry |
| content | Text | No | null | Journal content |
| mood | Integer | No | null | Mood rating (1-5) |
| mood_emoji | String(10) | No | null | Mood emoji |
| tags | Text[] | No | [] | Entry tags |
| is_favorite | Boolean | No | false | Starred entry |
| word_count | Integer | No | 0 | Content word count |
| created_at | Timestamp | Yes | NOW() | Record creation |
| updated_at | Timestamp | Yes | NOW() | Last modification |

---

## Mood Scale

| Value | Emoji | Description |
|-------|-------|-------------|
| 1 | 😢 | Very bad |
| 2 | 😕 | Bad |
| 3 | 😐 | Neutral |
| 4 | 🙂 | Good |
| 5 | 😄 | Very good |

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Owner |

---

## Lifecycle

### Creation
1. User opens journal for a date
2. If no entry exists, create empty entry
3. User adds content, mood, tags

### Updates
- User can modify content anytime
- word_count auto-calculated on save
- updated_at tracks last edit

### Deletion
- Soft delete (clear content, keep record)
- Hard delete via user action or GDPR

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | Yes | Own only | Own only | Own only |
| User (other) | No | No | No | No |
| Admin | No | No | No | No |
| System | No | All | No | Yes |

**Note:** Journal entries are private. Admins cannot read content.

---

## Constraints

1. **One per day:** Unique (user_id, entry_date)
2. **Valid mood:** mood between 1 and 5
3. **Date validity:** entry_date <= today

---

## Dashboard Usage

### User Dashboard
- Calendar view with mood indicators
- Entry list with search
- Mood trend charts
- Tag filtering

### Admin Dashboard
- Aggregate statistics only
- Entry count per user
- No content access

---

## Privacy Considerations

- Journal content is highly sensitive
- No [[data-model/09-admin/admin-roles|admin]] access to content
- Encrypted at rest (recommended)
- GDPR deletion fully removes content
- See [[05-security/rls-policies|RLS Policies]] for access control

---

## Related Documentation

- [[data-model/01-user-core/user|User Entity]]
- [[data-model/01-user-core/user-profile|User Profile]]
- [[data-model/99-reference/data-ownership|Data Ownership]]
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
- [[data-model/11-audit/analytics-event|Analytics Event]] - Mood tracking analytics
