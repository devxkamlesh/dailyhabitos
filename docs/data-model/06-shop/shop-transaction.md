# Shop Transaction Entity

**Domain:** Shop  
**Ownership:** System  
**Mutability:** Immutable (append-only)

---

## Purpose

The `shop_transaction` entity records all [[data-model/06-shop/shop-item|shop]] purchases. This is an immutable audit trail linking purchases to [[data-model/06-shop/user-inventory|inventory]] and [[data-model/03-rewards/reward-transaction|reward transactions]]. All transactions logged for [[data-model/11-audit/audit-log|compliance]].

---

## Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| item_key | String(100) | Yes | - | FK to shop_item.key |
| quantity | Integer | Yes | 1 | Items purchased |
| currency | Enum | Yes | - | Payment currency |
| amount | Integer | Yes | - | Amount paid |
| balance_before | Integer | Yes | - | Balance before purchase |
| balance_after | Integer | Yes | - | Balance after purchase |
| created_at | Timestamp | Yes | NOW() | Transaction time |

---

## Currency Values

| Value | Description |
|-------|-------------|
| coins | Paid with coins |
| gems | Paid with gems |

---

## Immutability

This table is **append-only**:
- No UPDATE operations allowed
- No DELETE operations allowed
- Refunds create new transactions (negative amount)

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Purchaser |
| [[data-model/06-shop/shop-item\|shop_item]] | N:1 | Item purchased |
| [[data-model/06-shop/user-inventory\|user_inventory]] | 1:1 | Created inventory |
| [[data-model/03-rewards/reward-transaction\|reward_transaction]] | 1:1 | Balance deduction |

---

## Lifecycle

### Purchase Flow
1. User initiates purchase
2. Server validates:
   - [[data-model/06-shop/shop-item|Item]] exists and is active
   - User has sufficient [[data-model/03-rewards/reward-balance|balance]]
   - Stock available (if limited)
3. Atomic transaction:
   - Create shop_transaction
   - Create [[data-model/03-rewards/reward-transaction|reward_transaction]] (negative)
   - Update [[data-model/03-rewards/reward-balance|reward_balance]]
   - Create/update [[data-model/06-shop/user-inventory|user_inventory]]
   - Decrement stock (if limited)
   - Create [[data-model/02-habits/streak-freeze|streak_freeze]] if applicable

### Refund Flow
1. Admin initiates refund
2. Create shop_transaction (negative amount)
3. Create reward_transaction (positive)
4. Update reward_balance
5. Remove/decrement inventory

---

## Access Rules

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | Via purchase | Own only | No | No |
| User (other) | No | No | No | No |
| Admin | Refunds only | All | No | No |
| System | Yes | All | No | No |

---

## Constraints

1. **Positive amount:** amount > 0 (except refunds)
2. **Valid currency:** Must be 'coins' or 'gems'
3. **Balance consistency:** balance_after = balance_before - amount
4. **Sufficient funds:** balance_after >= 0

---

## Transaction Atomicity

Purchase uses database transaction:

```
BEGIN;
  -- Lock user balance
  SELECT coins, gems FROM reward_balance WHERE user_id = ? FOR UPDATE;
  
  -- Validate sufficient funds
  IF balance < price THEN ROLLBACK;
  
  -- Create records
  INSERT INTO shop_transaction (...);
  INSERT INTO reward_transaction (...);
  UPDATE reward_balance SET coins = coins - price;
  INSERT INTO user_inventory (...);
  
  -- Update stock if limited
  UPDATE shop_item SET stock_count = stock_count - 1 WHERE ...;
COMMIT;
```

---

## Dashboard Usage

### User Dashboard
- Purchase history
- Transaction details

### Admin Dashboard
- All transactions
- Revenue analytics
- Refund processing

---

## Related Documentation

- [[data-model/06-shop/shop-item|Shop Item]]
- [[data-model/06-shop/user-inventory|User Inventory]]
- [[data-model/03-rewards/reward-transaction|Reward Transaction]]
- [[data-model/03-rewards/reward-balance|Reward Balance]]
- [[data-model/02-habits/streak-freeze|Streak Freeze]] - Creates freeze on purchase
- [[data-model/11-audit/audit-log|Audit Log]]
- [[data-model/99-reference/data-ownership|Data Ownership]]
