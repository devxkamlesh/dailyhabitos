# User Inventory Entity

**Domain:** Shop  
**Ownership:** User (system-granted)  
**Mutability:** System-controlled

---

## Purpose

The `user_inventory` entity tracks [[data-model/06-shop/shop-item|items]] owned by users. Created when items are purchased via [[data-model/06-shop/shop-transaction|shop_transaction]] or granted. Equipped items display on [[data-model/01-user-core/user-profile|user profiles]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| item_key | String(100) | Yes | - | FK to shop_item.key |
| quantity | Integer | Yes | 1 | Owned quantity |
| is_equipped | Boolean | No | false | Currently active |
| acquired_at | Timestamp | Yes | NOW() | When obtained |
| expires_at | Timestamp | No | null | Expiration (if any) |
| source | Enum | Yes | - | How acquired |

---

## Source Types

| Value | Description |
|-------|-------------|
| purchase | Bought with [[data-model/03-rewards/reward-balance|coins/gems]] |
| achievement | Earned via [[data-model/03-rewards/achievements|achievement]] |
| subscription | Included in [[data-model/08-billing/subscription-plan|plan]] |
| admin_grant | Given by [[data-model/09-admin/admin-roles|admin]] |
| promotion | Promotional gift |

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Owner |
| [[data-model/06-shop/shop-item\|shop_item]] | N:1 | Item definition |
| [[data-model/06-shop/shop-transaction\|shop_transaction]] | 1:1 | Purchase record |

---

## Lifecycle

### Acquisition
1. User purchases item OR
2. System grants via achievement/subscription
3. Creates inventory record
4. Creates shop_transaction if purchased

### Usage
- Cosmetics: Toggle is_equipped
- Consumables: Decrement quantity, delete if 0
- Boosts: Apply effect, set expires_at

### Expiration
- Some items have expires_at
- Expired items become inactive
- Cron job cleans up expired items

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | Via purchase | Own only | Equip only | No |
| User (other) | No | Equipped items | No | No |
| Admin | Yes | All | No | No |
| System | Yes | All | Yes | Yes |

---

## Constraints

1. **Unique ownership:** Unique (user_id, item_key) for non-stackable
2. **Quantity positive:** quantity >= 1
3. **Valid item:** item_key must exist in shop_item

---

## Equip Rules

- Only one item per category can be equipped
- Equipping new item unequips previous
- Some items auto-equip on purchase

---

## Dashboard Usage

### User Dashboard
- Inventory page shows owned items
- Equip/unequip controls
- Consumable usage

### Admin Dashboard
- User inventory lookup
- Grant items to users
- Inventory statistics

---

## Related Documentation

- [[data-model/06-shop/shop-item|Shop Item]]
- [[data-model/06-shop/shop-transaction|Shop Transaction]]
- [[data-model/01-user-core/user-profile|User Profile]]
- [[data-model/03-rewards/achievements|Achievements]] - Achievement rewards
- [[data-model/08-billing/subscription-plan|Subscription Plan]] - Plan benefits
- [[data-model/99-reference/data-ownership|Data Ownership]]
