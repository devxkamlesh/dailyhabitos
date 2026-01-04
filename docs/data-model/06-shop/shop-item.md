# Shop Item Entity

**Domain:** Shop  
**Ownership:** Admin  
**Mutability:** Admin-controlled

---

## Purpose

The `shop_item` entity defines purchasable items in the virtual shop. Items can be cosmetic (avatars, themes) or functional ([[data-model/02-habits/streak-freeze|streak freezes]], boosts). Purchased with [[data-model/03-rewards/reward-balance|coins or gems]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| key | String(100) | Yes | - | Unique identifier |
| name | String(200) | Yes | - | Display name |
| description | Text | No | null | Item description |
| category | String(50) | Yes | - | Item category |
| type | Enum | Yes | - | Item type |
| price_coins | Integer | No | null | Coin price |
| price_gems | Integer | No | null | Gem price |
| image_url | Text | No | null | Item image |
| metadata | JSONB | No | {} | Type-specific data |
| is_limited | Boolean | No | false | Limited availability |
| stock_count | Integer | No | null | Available quantity |
| is_active | Boolean | No | true | Available for purchase |
| sort_order | Integer | No | 0 | Display order |
| created_at | Timestamp | Yes | NOW() | Creation time |

---

## Item Types

| Type | Description | Metadata |
|------|-------------|----------|
| avatar | [[data-model/01-user-core/user-profile|Profile]] avatar | style, colors |
| theme | UI theme | colors, fonts |
| badge | Profile badge | icon, rarity |
| streak_freeze | [[data-model/02-habits/streak-freeze|Streak protection]] | duration_days |
| xp_boost | [[data-model/03-rewards/reward-balance|XP]] multiplier | multiplier, duration |
| coin_boost | [[data-model/03-rewards/reward-balance|Coin]] multiplier | multiplier, duration |

---

## Categories

| Category | Description |
|----------|-------------|
| cosmetics | Visual customization |
| consumables | Single-use items |
| boosts | Temporary bonuses |
| special | Limited/seasonal items |

---

## Pricing Rules

- Items can have coin price, gem price, or both
- If both set, user chooses payment method
- price_coins = null means not purchasable with coins
- price_gems = null means not purchasable with gems

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/06-shop/user-inventory\|user_inventory]] | 1:N | Owned instances |
| [[data-model/06-shop/shop-transaction\|shop_transaction]] | 1:N | Purchase records |

---

## Lifecycle

### Creation (Admin)
1. Admin creates item definition
2. Sets pricing, category, metadata
3. Activates when ready

### Updates (Admin)
- Can modify name, description, prices
- Cannot change key (used in references)
- Deactivating hides from shop

### Deletion
- Soft delete via is_active = false
- Hard delete only if never purchased

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User | No | Active only | No | No |
| Admin | Yes | All | Yes | Soft only |
| System | No | All | Stock updates | No |

---

## Constraints

1. **Key uniqueness:** Globally unique
2. **Price requirement:** At least one price must be set
3. **Stock validity:** stock_count >= 0 if is_limited

---

## Stock Management

For limited items:
- stock_count decrements on purchase
- Cannot purchase if stock_count = 0
- Admin can replenish stock

---

## Dashboard Usage

### User Dashboard
- Shop page displays active items
- Filtered by category
- Shows owned status

### Admin Dashboard
- Item management CRUD
- Stock monitoring
- Sales statistics

---

## Related Documentation

- [[data-model/06-shop/user-inventory|User Inventory]]
- [[data-model/06-shop/shop-transaction|Shop Transaction]]
- [[data-model/03-rewards/reward-balance|Reward Balance]]
- [[data-model/02-habits/streak-freeze|Streak Freeze]] - Purchasable item
- [[data-model/09-admin/admin-roles|Admin Roles]] - Item management
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
