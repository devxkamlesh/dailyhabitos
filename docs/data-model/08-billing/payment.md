# Payment System

**Domain:** Billing  
**Entities:** payment_order, payment_transaction

---

## Overview

The payment system handles real-money transactions for [[data-model/08-billing/subscription-plan|subscriptions]] and [[data-model/03-rewards/reward-balance|gem]] purchases. Uses a two-phase model: orders (intent) and transactions (completion). All payments logged for [[data-model/11-audit/audit-log|compliance]].

---

## Payment Order Entity

**Ownership:** System  
**Mutability:** Status transitions only

### Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| user_id | UUID | Yes | - | FK to user.id |
| order_type | Enum | Yes | - | Order purpose |
| amount | Decimal | Yes | - | Amount in INR |
| currency | String(3) | Yes | 'INR' | Currency code |
| status | Enum | Yes | 'pending' | Order status |
| provider | String(50) | Yes | - | Payment provider |
| provider_order_id | String(255) | No | null | External order ID |
| metadata | JSONB | No | {} | Order details |
| created_at | Timestamp | Yes | NOW() | Order creation |
| updated_at | Timestamp | Yes | NOW() | Last update |
| expires_at | Timestamp | No | null | Order expiration |

### Order Types

| Type | Description |
|------|-------------|
| subscription | Plan subscription |
| gem_purchase | Gem pack purchase |
| one_time | One-time purchase |

### Order Status

| Status | Description |
|--------|-------------|
| pending | Awaiting payment |
| processing | Payment in progress |
| paid | Successfully paid |
| failed | Payment failed |
| cancelled | User cancelled |
| expired | Order expired |
| refunded | Payment refunded |

---

## Payment Transaction Entity

**Ownership:** System  
**Mutability:** Immutable

### Attributes

| Attribute | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| id | UUID | Yes | Generated | Primary key |
| order_id | UUID | Yes | - | FK to payment_order.id |
| user_id | UUID | Yes | - | FK to user.id |
| amount | Decimal | Yes | - | Transaction amount |
| currency | String(3) | Yes | 'INR' | Currency code |
| provider | String(50) | Yes | - | Payment provider |
| provider_transaction_id | String(255) | Yes | - | External transaction ID |
| provider_signature | Text | No | null | Webhook signature |
| status | Enum | Yes | - | Transaction status |
| metadata | JSONB | No | {} | Provider response |
| created_at | Timestamp | Yes | NOW() | Transaction time |

### Transaction Status

| Status | Description |
|--------|-------------|
| success | Payment successful |
| failed | Payment failed |
| refunded | Payment refunded |

---

## Payment Flow

```
┌─────────────┐
│ User clicks │
│   "Pay"     │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│Create Order │
│  (pending)  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Redirect   │
│ to Provider │
└──────┬──────┘
       │
       ▼
┌─────────────┐     ┌─────────────┐
│   Webhook   │────▶│  Verify     │
│  Received   │     │  Signature  │
└─────────────┘     └──────┬──────┘
                           │
                           ▼
                    ┌─────────────┐
                    │  Create     │
                    │ Transaction │
                    └──────┬──────┘
                           │
                           ▼
                    ┌─────────────┐
                    │Update Order │
                    │   (paid)    │
                    └──────┬──────┘
                           │
                           ▼
                    ┌─────────────┐
                    │   Grant     │
                    │  Benefits   │
                    └─────────────┘
```

---

## Relationships

| Related Entity | Cardinality | Description |
|----------------|-------------|-------------|
| [[data-model/01-user-core/user\|user]] | N:1 | Payer |
| [[data-model/08-billing/user-subscription\|user_subscription]] | 1:1 | For subscriptions |
| [[data-model/03-rewards/reward-transaction\|reward_transaction]] | 1:1 | For gem purchases |

---

## Access Rules

### payment_order

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | Via checkout | Own only | No | No |
| Admin | No | All | Refund only | No |
| System | Yes | All | Yes | No |

### payment_transaction

| Actor | Create | Read | Update | Delete |
|-------|--------|------|--------|--------|
| User (self) | No | Own only | No | No |
| Admin | No | All | No | No |
| System | Yes | All | No | No |

---

## Security Considerations

1. **Signature verification:** All webhooks must be verified
2. **Idempotency:** Duplicate webhooks handled gracefully
3. **Race conditions:** Order status updates are atomic
4. **Amount validation:** Server validates amounts match
5. **Audit trail:** All transactions logged in [[data-model/11-audit/audit-log|audit_log]]
6. **Access control:** See [[05-security/rls-policies|RLS Policies]]

---

## Supported Providers

| Provider | Type | Region |
|----------|------|--------|
| Razorpay | Primary | India |
| Stripe | Secondary | Global |

---

## Dashboard Usage

### User Dashboard
- Payment history
- Invoice downloads
- Subscription management

### Admin Dashboard
- Transaction monitoring
- Refund processing
- Revenue reports
- Failed payment alerts

---

## Related Documentation

- [[data-model/08-billing/subscription-plan|Subscription Plan]]
- [[data-model/08-billing/user-subscription|User Subscription]]
- [[data-model/03-rewards/reward-balance|Reward Balance]]
- [[data-model/03-rewards/reward-transaction|Reward Transaction]] - Gem purchases
- [[data-model/11-audit/audit-log|Audit Log]]
- [[data-model/99-reference/dashboard-data|Dashboard Data]]
