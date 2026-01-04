# Shop APIs

**Last Updated:** December 25, 2025  
**Status:** Comprehensive API Documentation  
**Total Endpoints:** 8 shop-related endpoints

## Overview

Shop system APIs handling item browsing, purchasing, inventory management, and badge collection. Critical revenue-generating system with coin-based economy.

**Key Features:**
- Item browsing with server-side purchase validation
- Idempotent purchasing with retry protection
- Inventory management and item equipping
- Badge collection and progress tracking
- Boost activation and consumable usage

## Core Shop Endpoints

### GET /api/shop

Browse all shop items with optional filtering.

**Authentication:** Optional (enhanced experience when authenticated)  
**Rate Limit:** Standard API tier  
**Caching:** None (real-time pricing)

**Query Parameters:**
- `category` - Filter by item category (theme, icon_pack, frame, etc.)
- `rarity` - Filter by rarity (common, rare, epic, legendary)
- `featured` - Show only featured items (`true`/`false`)
- `limited` - Show only limited-time items (`true`/`false`)

**Response (Authenticated):**
```typescript
{
  success: true,
  data: [
    {
      id: "uuid",
      name: "Premium Theme Pack",
      description: "Unlock 5 exclusive themes",
      price_coins: 150,
      price_gems: 0,
      category: "theme",
      rarity: "epic",
      is_featured: true,
      is_limited: false,
      available_from: "2025-01-01T00:00:00Z",
      available_until: null,
      config: { themes: ["dark-pro", "light-pro"] },
      is_owned: false,        // Server-calculated
      can_purchase: true      // Server-calculated based on coins
    }
  ],
  userCoins: 250
}
```

**Response (Unauthenticated):**
```typescript
{
  success: true,
  data: [
    {
      // Same item structure but without is_owned/can_purchase
    }
  ],
  userCoins: 0
}
```

**Security Features:**
- Server-side purchase validation (frontend cannot fake `can_purchase`)
- Limited-time item filtering (expired items excluded)
- Optional authentication for enhanced experience

**Related:** [[../01-architecture/backend#shop-service|Shop Service]]

---

### POST /api/shop/purchase

Purchase an item with coins.

**Authentication:** Required  
**Rate Limit:** Sensitive tier (10/min)  
**Idempotency:** Supported via header or body parameter

**Request Body:**
```typescript
{
  item_id: "uuid",
  quantity: 1,                    // Optional, default 1, max 10
  idempotency_key: "client-key"   // Optional, prevents double purchases
}
```

**Headers:**
```
x-idempotency-key: client-generated-key  // Alternative to body parameter
```

**Response (Success):**
```typescript
{
  success: true,
  data: {
    inventory_id: "uuid",
    coins_spent: 150,
    new_balance: 100,
    idempotent: false    // true if this was a cached response
  }
}
```

**Response (Idempotent):**
```typescript
{
  success: true,
  data: {
    inventory_id: "uuid",
    coins_spent: 150,
    new_balance: 100,
    idempotent: true     // Cached response from previous purchase
  }
}
```

**Error Responses:**
- `400` - Insufficient coins, item not found, already owned
- `429` - Rate limit exceeded
- `401` - Authentication required

**Security Features:**
- Atomic purchase operation (database function)
- Idempotency protection (24-hour window)
- Server-side balance validation
- Purchase transaction logging

**Implementation:**
Uses `purchase_shop_item()` database function for atomicity:
```sql
-- Atomic operation:
-- 1. Check item exists and is available
-- 2. Check user has sufficient coins
-- 3. Check user doesn't already own item
-- 4. Deduct coins and add to inventory
-- 5. Log transaction
```

---

### GET /api/shop/[id]

Get details for a specific shop item.

**Authentication:** None required  
**Rate Limit:** Standard API tier  
**Caching:** None

**Response:**
```typescript
{
  success: true,
  data: {
    id: "uuid",
    name: "Premium Theme Pack",
    description: "Detailed description...",
    price_coins: 150,
    price_gems: 0,
    category: "theme",
    rarity: "epic",
    is_featured: true,
    is_limited: false,
    config: { themes: ["dark-pro", "light-pro"] },
    created_at: "2025-01-01T00:00:00Z"
  }
}
```

**Use Cases:**
- Item detail pages
- Purchase confirmation dialogs
- Deep linking to specific items

---

## Inventory Management

### GET /api/inventory

Get user's purchased items.

**Authentication:** Required  
**Rate Limit:** Standard API tier  
**Caching:** None

**Query Parameters:**
- `equipped=true` - Show only equipped items

**Response:**
```typescript
{
  success: true,
  data: [
    {
      id: "inventory-uuid",
      user_id: "user-uuid",
      item_id: "item-uuid",
      quantity: 1,
      is_equipped: true,
      purchased_at: "2025-01-01T00:00:00Z",
      item: {
        // Full item details
        name: "Premium Theme Pack",
        category: "theme",
        config: { themes: ["dark-pro", "light-pro"] }
      }
    }
  ]
}
```

**Use Cases:**
- Inventory page display
- Equipped items for UI theming
- Item usage validation

---

### PUT /api/inventory/[id]/equip

Equip or unequip an inventory item.

**Authentication:** Required  
**Rate Limit:** Standard API tier  
**Idempotency:** Safe to retry

**Request Body:**
```typescript
{
  equip: true  // true to equip, false to unequip
}
```

**Response:**
```typescript
{
  success: true,
  message: "Item equipped"
}
```

**Business Logic:**
- Frames and avatars: Auto-unequip others of same type
- Themes: Can have multiple equipped
- Boosts: Activation handled separately
- Consumables: Cannot be equipped

**Security Features:**
- Ownership validation (user must own the item)
- Type-specific equip logic
- Atomic equip/unequip operations

---

## Badge System

### GET /api/shop/badges

Get all badges with user progress and ownership status.

**Authentication:** Required  
**Rate Limit:** Standard API tier  
**Caching:** None

**Response:**
```typescript
{
  success: true,
  data: [
    {
      id: "badge-uuid",
      name: "Habit Master",
      description: "Complete 100 habits",
      icon: "trophy",
      rarity: "epic",
      category: "habits",
      requirement_type: "habit_completions",
      requirement_value: 100,
      xp_reward: 500,
      coin_reward: 100,
      is_earned: false,
      progress: 45,           // Current progress (45/100)
      progress_percentage: 45,
      earned_at: null,
      is_primary: false
    }
  ]
}
```

**Badge Categories:**
- `habits` - Habit completion milestones
- `streaks` - Streak achievements
- `focus` - Focus session achievements
- `social` - Friend and leaderboard achievements
- `special` - Plan upgrades, events

**Progress Calculation:**
Uses `get_user_badges()` database function for real-time progress:
```sql
-- Calculates progress based on requirement_type:
-- habit_completions: COUNT(*) FROM habit_logs WHERE completed = true
-- focus_sessions: COUNT(*) FROM focus_sessions WHERE status = 'completed'
-- streak_days: MAX(current_streak) FROM user_rewards
-- etc.
```

---

## Boost System

### GET /api/inventory/boosts

Get user's active boosts.

**Authentication:** Required  
**Rate Limit:** Standard API tier

**Response:**
```typescript
{
  success: true,
  data: [
    {
      id: "boost-uuid",
      user_id: "user-uuid",
      boost_type: "xp_multiplier",
      multiplier: 1.5,
      duration_hours: 24,
      activated_at: "2025-01-01T12:00:00Z",
      expires_at: "2025-01-02T12:00:00Z",
      is_active: true,
      item_id: "item-uuid"
    }
  ]
}
```

**Boost Types:**
- `xp_multiplier` - Multiply XP earned (1.2x, 1.5x, 2x)
- `coin_multiplier` - Multiply coins earned
- `streak_freeze` - Protect streak from breaking
- `double_rewards` - Double all rewards for duration

---

### POST /api/inventory/[id]/use

Use a consumable item (activate boost, use streak freeze, etc.).

**Authentication:** Required  
**Rate Limit:** Standard API tier

**Response:**
```typescript
{
  success: true,
  data: {
    remaining: 2,  // Remaining quantity after use
    boost_id: "boost-uuid",  // If boost was activated
    expires_at: "2025-01-02T12:00:00Z"
  }
}
```

**Consumable Types:**
- **Boosts** - Activate temporary multipliers
- **Streak Freeze** - Add to user's freeze count
- **Instant Rewards** - Immediate XP/coin grants
- **Unlocks** - Permanent feature unlocks

---

## Icon System

### GET /api/inventory/icons

Get user's unlocked habit icons.

**Authentication:** Required  
**Rate Limit:** Standard API tier

**Response:**
```typescript
{
  success: true,
  data: [
    "default-book",
    "default-dumbbell", 
    "premium-meditation",
    "premium-coding",
    "epic-dragon"
  ]
}
```

**Icon Sources:**
- Default icons (always available)
- Icon pack purchases
- Badge rewards
- Plan benefits

**Usage:**
Icons are used in habit creation/editing for visual customization.

---

## Database Schema

### shop_items
```sql
CREATE TABLE shop_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price_coins INTEGER NOT NULL DEFAULT 0,
  price_gems INTEGER NOT NULL DEFAULT 0,
  category shop_category NOT NULL,
  type item_type NOT NULL,
  rarity item_rarity NOT NULL DEFAULT 'common',
  is_featured BOOLEAN DEFAULT FALSE,
  is_limited BOOLEAN DEFAULT FALSE,
  available_from TIMESTAMPTZ,
  available_until TIMESTAMPTZ,
  config JSONB,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### user_inventory
```sql
CREATE TABLE user_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES shop_items(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  is_equipped BOOLEAN DEFAULT FALSE,
  purchased_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, item_id)
);
```

### shop_transactions
```sql
CREATE TABLE shop_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  item_id UUID NOT NULL REFERENCES shop_items(id),
  quantity INTEGER NOT NULL,
  coins_spent INTEGER NOT NULL,
  gems_spent INTEGER NOT NULL DEFAULT 0,
  idempotency_key TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, idempotency_key) WHERE idempotency_key IS NOT NULL
);
```

### active_boosts
```sql
CREATE TABLE active_boosts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  boost_type boost_type NOT NULL,
  multiplier DECIMAL(3,2) DEFAULT 1.0,
  duration_hours INTEGER NOT NULL,
  activated_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  item_id UUID REFERENCES shop_items(id),
  is_active BOOLEAN DEFAULT TRUE
);
```

## Security Considerations

### Purchase Security
- **Atomic Operations** - All purchases use database functions
- **Server-side Validation** - Balance checks, ownership validation
- **Idempotency Protection** - Prevents double purchases on retries
- **Rate Limiting** - Sensitive tier for purchase endpoints

### Inventory Security
- **Ownership Validation** - Users can only access their own inventory
- **Equip Logic** - Server enforces equip rules (one frame at a time, etc.)
- **Item Validation** - Cannot equip items not owned

### Badge Security
- **Progress Calculation** - Server-side calculation prevents manipulation
- **Award Logic** - Atomic badge awarding with duplicate prevention
- **Requirement Validation** - Server validates all badge requirements

## Performance Optimizations

### Caching Strategy
- **No API Caching** - Real-time pricing and availability
- **Database Indexes** - Optimized queries for browsing and filtering
- **Batch Operations** - Efficient inventory and badge loading

### Query Optimization
```sql
-- Optimized shop browsing
CREATE INDEX idx_shop_items_category_active ON shop_items(category, is_active);
CREATE INDEX idx_shop_items_featured ON shop_items(is_featured) WHERE is_featured = true;
CREATE INDEX idx_shop_items_limited ON shop_items(is_limited, available_until) WHERE is_limited = true;

-- Optimized inventory queries
CREATE INDEX idx_user_inventory_user_equipped ON user_inventory(user_id, is_equipped);
CREATE INDEX idx_user_inventory_user_item ON user_inventory(user_id, item_id);
```

## Error Handling

### Common Error Responses

**Insufficient Coins (400):**
```typescript
{
  success: false,
  error: "Insufficient coins",
  required: 150,
  available: 100
}
```

**Item Already Owned (400):**
```typescript
{
  success: false,
  error: "Item already owned"
}
```

**Item Not Available (400):**
```typescript
{
  success: false,
  error: "Item not available",
  reason: "limited_time_expired"
}
```

**Rate Limited (429):**
```typescript
{
  success: false,
  error: "Too many requests",
  retry_after: 60
}
```

## Monitoring Metrics

### Business Metrics
- Purchase conversion rates by item category
- Average coins spent per user
- Most popular items and categories
- Badge completion rates

### Technical Metrics
- API response times for shop endpoints
- Purchase success/failure rates
- Idempotency key usage patterns
- Database query performance

### Security Metrics
- Failed purchase attempts (insufficient coins)
- Rate limiting triggers
- Suspicious purchase patterns
- Inventory manipulation attempts

## Related Documentation

- [[../01-architecture/backend#shop-service|Backend Architecture - Shop Service]]
- [[../04-page-audits/shop|Shop Page Audit]] (when created)
- [[rewards|Rewards API]] - Coin/XP management
- [[../05-security/checklist|Security Checklist]] - Shop security requirements

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025  
**Next Review:** After shop page audit completion