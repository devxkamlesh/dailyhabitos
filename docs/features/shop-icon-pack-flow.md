# Shop Icon Pack Feature Flow

**Feature**: Icon Pack Purchase System  
**Cost**: 400 coins  
**Reward**: 10 exclusive icons  
**Status**: Design Phase  
**Priority**: Critical (Solves empty shop problem)

---

## Overview

Allow users to purchase icon packs with coins, unlocking exclusive icons for habit customization. Icons appear in shop before purchase and move to inventory after purchase.

---

## User Flow

### 1. Shop Page - Browse Icon Packs

```
User visits /shop
  ↓
See "Icon Packs" section
  ↓
View available packs:
  - Icon Pack #1: Nature (10 icons) - 400 coins
  - Icon Pack #2: Fitness (10 icons) - 400 coins
  - Icon Pack #3: Productivity (10 icons) - 400 coins
  ↓
Click on pack to see preview
  ↓
Modal shows:
  - Pack name and theme
  - All 10 icons (visual preview)
  - Price: 400 coins
  - "Purchase" button
  - User's current coin balance
```

### 2. Purchase Flow

```
User clicks "Purchase" button
  ↓
System checks:
  ✓ User has enough coins (≥400)?
  ✓ Pack not already owned?
  ↓
Show confirmation modal:
  "Purchase Nature Icon Pack for 400 coins?"
  [Cancel] [Confirm Purchase]
  ↓
User clicks "Confirm Purchase"
  ↓
Backend processes:
  1. Deduct 400 coins from user balance
  2. Create inventory entries for 10 icons
  3. Mark pack as "purchased" for user
  ↓
Show success animation:
  "🎉 Icon Pack Unlocked!"
  "10 new icons added to your inventory"
  [View Inventory] [Continue Shopping]
  ↓
Pack disappears from shop (or shows "Owned" badge)
```

### 3. Inventory Page - View Owned Icons

```
User visits /inventory
  ↓
See "Icons" tab
  ↓
View all owned icons:
  - Default icons (always available)
  - Unlocked icons from packs (grouped by pack)
  ↓
Icons show:
  - Icon preview
  - Icon name
  - Source: "Nature Pack" or "Default"
  - "Equipped" badge if currently used in any habit
```

### 4. Using Icons in Habit Form

```
User creates/edits habit
  ↓
Reaches "Icon" selection step
  ↓
See icon picker with sections:
  - Default Icons (always visible)
  - Unlocked Icons (from purchased packs)
  - Locked Icons (grayed out, shows lock icon)
  ↓
Click locked icon:
  Shows tooltip: "Purchase Nature Pack in Shop"
  ↓
Click unlocked icon:
  Icon selected for habit
  ↓
Save habit with new icon
```

---

## Database Schema Changes

### New Table: `shop_item`
```sql
CREATE TABLE shop_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_type TEXT NOT NULL, -- 'icon_pack', 'theme', 'avatar_frame'
  item_key TEXT UNIQUE NOT NULL, -- 'nature_pack', 'fitness_pack'
  name TEXT NOT NULL,
  description TEXT,
  price_coins INTEGER NOT NULL,
  price_gems INTEGER DEFAULT 0,
  icon_preview TEXT, -- Icon to show in shop
  metadata JSONB, -- { icon_names: [], theme: 'nature' }
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### New Table: `user_purchase`
```sql
CREATE TABLE user_purchase (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shop_item_id UUID NOT NULL REFERENCES shop_item(id),
  purchase_date TIMESTAMPTZ DEFAULT NOW(),
  coins_spent INTEGER NOT NULL,
  gems_spent INTEGER DEFAULT 0,
  UNIQUE(user_id, shop_item_id)
);
```

### Update Table: `user_inventory`
```sql
-- Add source tracking
ALTER TABLE user_inventory 
ADD COLUMN source TEXT DEFAULT 'default', -- 'default', 'shop_purchase', 'achievement'
ADD COLUMN source_id UUID; -- References shop_item.id or achievement_definition.id
```

---

## API Endpoints

### 1. GET `/api/shop/items`
**Purpose**: Fetch all shop items with purchase status

**Response**:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "type": "icon_pack",
        "key": "nature_pack",
        "name": "Nature Icon Pack",
        "description": "10 beautiful nature-themed icons",
        "price": {
          "coins": 400,
          "gems": 0
        },
        "preview": {
          "icon": "leaf",
          "icons": ["leaf", "tree", "flower", "sun", "moon", "star", "cloud", "water-drop", "mountain", "seedling"]
        },
        "is_owned": false,
        "purchased_at": null
      }
    ],
    "user_balance": {
      "coins": 1250,
      "gems": 5
    }
  }
}
```

---

### 2. POST `/api/shop/purchase`
**Purpose**: Purchase a shop item

**Request**:
```json
{
  "item_id": "uuid",
  "item_key": "nature_pack"
}
```

**Response (Success)**:
```json
{
  "success": true,
  "data": {
    "purchase_id": "uuid",
    "item": {
      "name": "Nature Icon Pack",
      "type": "icon_pack"
    },
    "coins_spent": 400,
    "new_balance": {
      "coins": 850,
      "gems": 5
    },
    "unlocked_items": [
      {
        "type": "icon",
        "name": "leaf",
        "inventory_id": "uuid"
      }
      // ... 9 more icons
    ]
  }
}
```

**Response (Insufficient Coins)**:
```json
{
  "success": false,
  "error": "Insufficient coins. You need 400 coins but have 250.",
  "required": 400,
  "current": 250,
  "shortage": 150
}
```

**Response (Already Owned)**:
```json
{
  "success": false,
  "error": "You already own this item"
}
```

---

### 3. GET `/api/inventory/icons`
**Purpose**: Fetch user's icon inventory

**Response**:
```json
{
  "success": true,
  "data": {
    "default": [
      { "name": "check", "icon": "check", "source": "default" },
      { "name": "target", "icon": "target", "source": "default" }
    ],
    "unlocked": [
      {
        "name": "leaf",
        "icon": "leaf",
        "source": "shop_purchase",
        "source_name": "Nature Pack",
        "unlocked_at": "2026-01-21T10:30:00Z"
      }
    ],
    "locked": [
      {
        "name": "dumbbell",
        "icon": "dumbbell",
        "pack_name": "Fitness Pack",
        "pack_id": "uuid",
        "price": 400
      }
    ]
  }
}
```

---

## Frontend Components

### 1. Shop Page Structure
```
/shop
├── ShopHeader (coins balance, filters)
├── ShopCategories (Icon Packs, Themes, Avatars)
└── ShopGrid
    ├── IconPackCard (preview, price, purchase button)
    ├── IconPackCard
    └── IconPackCard
```

### 2. Icon Pack Card Component
```tsx
<IconPackCard>
  - Pack thumbnail (shows 4 icons in grid)
  - Pack name
  - Pack description
  - Icon count badge (10 icons)
  - Price (400 coins)
  - Purchase button / "Owned" badge
  - Click → Opens IconPackModal
</IconPackCard>
```

### 3. Icon Pack Modal
```tsx
<IconPackModal>
  - Pack header (name, description)
  - Icon grid (all 10 icons with names)
  - Price display
  - User coin balance
  - Purchase button (disabled if insufficient coins)
  - Close button
</IconPackModal>
```

### 4. Purchase Success Modal
```tsx
<PurchaseSuccessModal>
  - Success animation (confetti, checkmark)
  - "Icon Pack Unlocked!" message
  - List of unlocked icons (with animations)
  - New coin balance
  - [View Inventory] button
  - [Continue Shopping] button
</PurchaseSuccessModal>
```

### 5. Inventory Page Updates
```tsx
<InventoryPage>
  - Tabs: [Icons] [Themes] [Avatars]
  - Icons Tab:
    - Section: "Default Icons" (always available)
    - Section: "Nature Pack" (if owned)
    - Section: "Fitness Pack" (if owned)
    - Each icon shows:
      - Icon preview
      - Icon name
      - "Equipped in 3 habits" (if used)
</InventoryPage>
```

### 6. Habit Form Icon Picker Updates
```tsx
<HabitFormIconPicker>
  - Section: "Default Icons"
    - All default icons (clickable)
  
  - Section: "Your Unlocked Icons" (if any)
    - Icons from purchased packs (clickable)
    - Badge: "Nature Pack"
  
  - Section: "Get More Icons"
    - Preview of locked icons (grayed out)
    - Lock icon overlay
    - Click → Tooltip: "Purchase in Shop"
    - [Browse Shop] button
</HabitFormIconPicker>
```

---

## Icon Pack Definitions

### Pack 1: Nature Pack (400 coins)
**Theme**: Nature, outdoors, environment  
**Icons**:
1. `leaf` - Leaf
2. `tree` - Tree
3. `flower` - Flower
4. `sun` - Sun
5. `moon` - Moon
6. `star` - Star
7. `cloud` - Cloud
8. `droplet` - Water Drop
9. `mountain` - Mountain
10. `sprout` - Seedling

---

### Pack 2: Fitness Pack (400 coins)
**Theme**: Exercise, health, sports  
**Icons**:
1. `dumbbell` - Dumbbell
2. `bike` - Bicycle
3. `heart-pulse` - Heart Rate
4. `footprints` - Footprints
5. `apple` - Apple
6. `salad` - Salad
7. `trophy` - Trophy
8. `medal` - Medal
9. `activity` - Activity
10. `zap` - Energy

---

### Pack 3: Productivity Pack (400 coins)
**Theme**: Work, focus, organization  
**Icons**:
1. `briefcase` - Briefcase
2. `calendar-check` - Calendar
3. `clipboard-check` - Checklist
4. `lightbulb` - Idea
5. `rocket` - Rocket
6. `target` - Target
7. `trending-up` - Growth
8. `clock` - Clock
9. `coffee` - Coffee
10. `pen-tool` - Pen

---

### Pack 4: Mindfulness Pack (400 coins)
**Theme**: Mental health, meditation, peace  
**Icons**:
1. `brain` - Brain
2. `heart` - Heart
3. `smile` - Smile
4. `sparkles` - Sparkles
5. `wind` - Breath
6. `eye` - Awareness
7. `feather` - Lightness
8. `infinity` - Infinity
9. `sunrise` - Sunrise
10. `lotus` - Lotus (custom)

---

### Pack 5: Creative Pack (400 coins)
**Theme**: Art, creativity, expression  
**Icons**:
1. `palette` - Palette
2. `music` - Music
3. `camera` - Camera
4. `film` - Film
5. `mic` - Microphone
6. `headphones` - Headphones
7. `paintbrush` - Paintbrush
8. `scissors` - Scissors
9. `image` - Image
10. `wand` - Magic Wand

---

## Business Logic

### Purchase Validation
```typescript
async function validatePurchase(userId: string, itemId: string) {
  // 1. Check if item exists and is active
  const item = await getShopItem(itemId)
  if (!item || !item.is_active) {
    throw new Error('Item not available')
  }

  // 2. Check if user already owns it
  const alreadyOwned = await checkUserOwnership(userId, itemId)
  if (alreadyOwned) {
    throw new Error('You already own this item')
  }

  // 3. Check user's coin balance
  const userBalance = await getUserBalance(userId)
  if (userBalance.coins < item.price_coins) {
    throw new Error(`Insufficient coins. Need ${item.price_coins}, have ${userBalance.coins}`)
  }

  return { valid: true, item, userBalance }
}
```

### Purchase Transaction
```typescript
async function processPurchase(userId: string, itemId: string) {
  // Use database transaction for atomicity
  return await db.transaction(async (trx) => {
    // 1. Deduct coins
    await trx('reward_balance')
      .where({ user_id: userId })
      .decrement('coins', item.price_coins)

    // 2. Create purchase record
    const purchase = await trx('user_purchase').insert({
      user_id: userId,
      shop_item_id: itemId,
      coins_spent: item.price_coins,
      purchase_date: new Date()
    }).returning('*')

    // 3. Add icons to inventory
    const iconNames = item.metadata.icon_names
    const inventoryItems = iconNames.map(iconName => ({
      user_id: userId,
      item_type: 'icon',
      item_key: iconName,
      source: 'shop_purchase',
      source_id: itemId,
      unlocked_at: new Date()
    }))
    
    await trx('user_inventory').insert(inventoryItems)

    // 4. Log transaction
    await trx('transaction_log').insert({
      user_id: userId,
      type: 'shop_purchase',
      amount: -item.price_coins,
      currency: 'coins',
      description: `Purchased ${item.name}`,
      metadata: { purchase_id: purchase.id, item_id: itemId }
    })

    return { purchase, inventoryItems }
  })
}
```

---

## UI/UX Considerations

### Visual Design
- **Shop Cards**: Show 2x2 grid of 4 icons as preview
- **Hover Effect**: Slight scale + shadow on hover
- **Purchase Button**: Primary color, disabled state if insufficient coins
- **Owned Badge**: Green checkmark + "Owned" text
- **Price Display**: Coin icon + amount in accent-warning color

### Animations
- **Purchase Success**: Confetti animation + scale-in icons
- **Icon Unlock**: Stagger animation (icons appear one by one)
- **Insufficient Coins**: Shake animation on purchase button
- **Pack Preview**: Smooth modal slide-in from bottom

### Error Handling
- **Insufficient Coins**: Show shortage amount + "Earn More" button
- **Network Error**: Retry button + error message
- **Already Owned**: Redirect to inventory with highlight
- **Item Unavailable**: Show "Coming Soon" or remove from shop

### Loading States
- **Shop Loading**: Skeleton cards with shimmer
- **Purchase Processing**: Button shows spinner + "Processing..."
- **Icon Loading**: Placeholder icons with fade-in

---

## Success Metrics

### Key Performance Indicators (KPIs)
1. **Purchase Rate**: % of users who buy at least 1 pack
2. **Average Packs per User**: Total packs sold / total users
3. **Coin Velocity**: How fast users spend earned coins
4. **Icon Usage**: % of purchased icons actually used in habits
5. **Return Rate**: % of users who return to shop after first purchase

### Target Metrics (Month 1)
- 30% of active users purchase at least 1 pack
- Average 1.5 packs per purchasing user
- 70% of purchased icons used within 7 days
- 50% of purchasers return to buy second pack

---

## Future Enhancements

### Phase 2 Features
1. **Bundle Deals**: "Buy 3 packs, get 1 free"
2. **Limited Edition Packs**: Seasonal/holiday themed
3. **Custom Icon Upload**: Premium feature (1000 coins)
4. **Icon Trading**: Trade icons with friends
5. **Pack Gifting**: Send packs to friends
6. **Daily Deals**: Rotating discounts (300 coins for 24h)

### Phase 3 Features
1. **Icon Creator Tool**: Design your own icons
2. **Community Packs**: User-submitted icon packs
3. **Animated Icons**: Premium animated versions
4. **Icon Rarity System**: Common, Rare, Epic, Legendary
5. **Achievement Icons**: Unlock by completing challenges

---

## Implementation Checklist

### Backend
- [ ] Create `shop_item` table
- [ ] Create `user_purchase` table
- [ ] Update `user_inventory` table schema
- [ ] Seed 5 icon packs with metadata
- [ ] Create `/api/shop/items` endpoint
- [ ] Create `/api/shop/purchase` endpoint
- [ ] Update `/api/inventory/icons` endpoint
- [ ] Add purchase validation logic
- [ ] Add transaction handling
- [ ] Add error handling
- [ ] Write unit tests
- [ ] Write integration tests

### Frontend
- [ ] Create `ShopPage` component
- [ ] Create `IconPackCard` component
- [ ] Create `IconPackModal` component
- [ ] Create `PurchaseSuccessModal` component
- [ ] Update `InventoryPage` with icon sections
- [ ] Update `HabitForm` icon picker
- [ ] Add locked icon preview in habit form
- [ ] Add purchase animations
- [ ] Add error handling UI
- [ ] Add loading states
- [ ] Test responsive design
- [ ] Test accessibility

### Testing
- [ ] Test purchase flow (happy path)
- [ ] Test insufficient coins error
- [ ] Test already owned error
- [ ] Test network errors
- [ ] Test concurrent purchases
- [ ] Test inventory updates
- [ ] Test icon usage in habits
- [ ] Test mobile experience
- [ ] Test performance with many packs

### Documentation
- [ ] Update API documentation
- [ ] Create user guide for shop
- [ ] Add tooltips in UI
- [ ] Create admin guide for adding packs
- [ ] Document database schema changes

---

## Rollout Plan

### Week 1: Backend Development
- Day 1-2: Database schema + migrations
- Day 3-4: API endpoints + business logic
- Day 5: Testing + bug fixes

### Week 2: Frontend Development
- Day 1-2: Shop page + components
- Day 3: Inventory updates
- Day 4: Habit form updates
- Day 5: Polish + animations

### Week 3: Testing & Launch
- Day 1-2: QA testing
- Day 3: Beta testing with 10 users
- Day 4: Bug fixes
- Day 5: Production deployment

### Post-Launch
- Week 4: Monitor metrics
- Week 5: Gather user feedback
- Week 6: Iterate based on data

---

## Risk Mitigation

### Technical Risks
1. **Race Conditions**: Use database transactions
2. **Coin Balance Sync**: Lock user balance during purchase
3. **Inventory Duplication**: Unique constraint on user_id + item_key
4. **Performance**: Index on user_purchase table

### Business Risks
1. **Too Expensive**: A/B test pricing (300 vs 400 vs 500 coins)
2. **Not Enough Value**: Add more icons per pack (15 instead of 10)
3. **Low Engagement**: Add daily login bonus coins
4. **Coin Inflation**: Monitor coin earning rate vs spending rate

### User Experience Risks
1. **Confusing Flow**: Add tutorial on first shop visit
2. **Buyer's Remorse**: Add "Preview in Habit" before purchase
3. **Hidden Feature**: Add shop notification on dashboard
4. **Overwhelming Choice**: Start with 3 packs, add more later

---

## Success Criteria

### Must Have (Launch Blockers)
✅ Users can browse icon packs in shop  
✅ Users can purchase packs with coins  
✅ Icons appear in inventory after purchase  
✅ Icons usable in habit form  
✅ Insufficient coins error handled gracefully  
✅ Already owned items not purchasable again  

### Should Have (Post-Launch)
- Purchase animations and celebrations
- Icon pack previews in modals
- Locked icon previews in habit form
- Shop tutorial for first-time visitors

### Nice to Have (Future)
- Bundle deals and discounts
- Limited edition packs
- Icon trading system
- Custom icon uploads

---

## Conclusion

This icon pack system solves the **empty shop problem** by providing immediate, tangible value for earned coins. The 400-coin price point is achievable (8-10 focus sessions) but valuable enough to feel rewarding. The flow is simple, the value is clear, and the feature can be expanded with more pack types in the future.

**Next Step**: Review this flow with the team and proceed to implementation phase.
