# Migration 021: Shop System - Icon Packs

**Date Applied**: January 21, 2026  
**Status**: ✅ Successfully Applied  
**Project**: zkkvrlelruhxvzluduhk

---

## Summary

This migration implements the complete icon pack shop system, including tables, functions, RLS policies, and seed data for 5 icon packs with 57 total icons.

---

## What Was Created

### Tables
1. **icon_pack_content** - Maps icons to packs
   - 57 rows inserted (icons across 5 packs)
   - Unique constraint on (pack_key, icon_name)

2. **user_purchase** - Tracks user purchases
   - Links users to shop items
   - Tracks coins_spent and gems_spent
   - Unique constraint on (user_id, shop_item_id)

### Functions
1. **purchase_shop_item(p_user_id, p_item_id)** - Atomic purchase transaction
2. **get_shop_items(p_user_id)** - Returns shop items with ownership status
3. **get_user_icon_inventory(p_user_id)** - Returns default, unlocked, and locked icons

### Seed Data
5 icon packs inserted into existing `shop_item` table:
- Nature Pack (12 icons) - 400 coins
- Fitness Pack (12 icons) - 400 coins
- Productivity Pack (12 icons) - 400 coins
- Mindfulness Pack (12 icons) - 400 coins
- Creative Pack (11 icons) - 400 coins

---

## Verification Queries

```sql
-- Check icon packs
SELECT key, name, price, icon, sort_order,
  (SELECT COUNT(*) FROM icon_pack_content WHERE pack_key = shop_item.key) as icon_count
FROM shop_item 
WHERE key LIKE '%_pack'
ORDER BY sort_order;

-- Check functions
SELECT routine_name, routine_type
FROM information_schema.routines
WHERE routine_name IN ('purchase_shop_item', 'get_shop_items', 'get_user_icon_inventory')
  AND routine_schema = 'public';

-- Check RLS policies
SELECT tablename, policyname
FROM pg_policies
WHERE tablename IN ('icon_pack_content', 'user_purchase');
```

---

## Rollback (If Needed)

```sql
-- Drop functions
DROP FUNCTION IF EXISTS purchase_shop_item(UUID, UUID);
DROP FUNCTION IF EXISTS get_shop_items(UUID);
DROP FUNCTION IF EXISTS get_user_icon_inventory(UUID);

-- Drop tables
DROP TABLE IF EXISTS user_purchase CASCADE;
DROP TABLE IF EXISTS icon_pack_content CASCADE;

-- Remove icon packs from shop_item
DELETE FROM shop_item WHERE key LIKE '%_pack';
```

---

## Next Steps

1. Test shop page at `/shop` - should show 5 icon packs
2. Test purchase flow with test user
3. Verify icons appear in inventory after purchase
4. Test icons in habit form
5. Monitor for any errors in production

---

## Notes

- Migration uses `CREATE IF NOT EXISTS` for idempotency
- Uses `ON CONFLICT DO UPDATE/NOTHING` for seed data
- All functions use `SECURITY DEFINER` with auth checks
- RLS policies ensure users can only see their own purchases
- Icon pack content is visible to all authenticated users
