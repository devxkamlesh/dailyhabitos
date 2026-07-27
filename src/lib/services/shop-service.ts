/**
 * Shop Service
 * Following SHOP_FEATURE_SPECIFICATION.md
 */

import { getServiceClient } from '@/lib/db/server'
import { query } from '@/lib/db/pg'
import type {
  ShopItem,
  UserInventoryItem,
  ShopTransaction,
  ActiveBoost,
  ShopCategory,
  BoostType,
} from '@/types/database'

// ============================================
// TYPES
// ============================================

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
}

export interface PurchaseResult {
  inventory_id: string
  coins_spent: number
  new_balance: number
}

// ============================================
// JOINS
// ============================================

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * `user_inventory` rows with the `shop_item` row nested under `item`, which is what
 * `select('*, item:shop_item(*)')` produced. The adapter rejects embed syntax because it
 * has no join planner, so the join is explicit and `to_jsonb` rebuilds the nested object.
 * Callers keep reading `row.item.type`, `row.item.config`, and so on.
 *
 * `userId` is required, not optional: every read of this table is user-owned, and
 * `dhos_app` holds BYPASSRLS, so this filter is the only thing scoping the result. Making
 * it a required parameter means a future call site cannot forget it.
 *
 * Rows come back as `any`, matching what the Supabase client returned, so the call sites
 * that reach into `item` keep type-checking exactly as they did.
 */
async function fetchInventoryWithItem(options: {
  userId: string
  inventoryId?: string
  equippedOnly?: boolean
  itemIds?: string[]
  newestFirst?: boolean
}): Promise<any[]> {
  const params: unknown[] = [options.userId]
  const conditions = ['ui.user_id = $1']

  if (options.inventoryId !== undefined) {
    params.push(options.inventoryId)
    conditions.push(`ui.id = $${params.length}`)
  }

  if (options.equippedOnly) conditions.push('ui.is_equipped = true')

  if (options.itemIds !== undefined) {
    params.push(options.itemIds)
    conditions.push(`ui.item_id = ANY($${params.length})`)
  }

  let sql = `SELECT ui.*,
                    CASE WHEN si.id IS NULL THEN NULL ELSE to_jsonb(si.*) END AS item
               FROM user_inventory ui
               LEFT JOIN shop_item si ON si.id = ui.item_id
              WHERE ${conditions.join(' AND ')}`

  if (options.newestFirst) sql += ' ORDER BY ui.purchased_at DESC'

  return query<Record<string, any>>(sql, params)
}

// ============================================
// SHOP SERVICE
// ============================================

export const shopService = {
  /**
   * Get all shop items
   */
  async getItems(filters?: {
    category?: ShopCategory
    rarity?: string
    featured?: boolean
    limited?: boolean
  }): Promise<ServiceResult<ShopItem[]>> {
    try {
      const supabase = getServiceClient()
      let query = supabase
        .from('shop_item')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })

      if (filters?.category) {
        query = query.eq('category', filters.category)
      }
      if (filters?.rarity) {
        query = query.eq('rarity', filters.rarity)
      }
      if (filters?.featured) {
        query = query.eq('is_featured', true)
      }
      if (filters?.limited) {
        query = query.eq('is_limited', true)
      }

      const { data, error } = await query

      if (error) throw error

      // Filter out expired limited items
      const now = new Date()
      const filteredData = (data || []).filter((item) => {
        if (!item.is_limited) return true
        if (item.available_from && new Date(item.available_from) > now) return false
        if (item.available_until && new Date(item.available_until) < now) return false
        return true
      })

      return { success: true, data: filteredData }
    } catch (error) {
      console.error('Error getting shop items:', error)
      return { success: false, error: 'Failed to get shop items' }
    }
  },

  /**
   * Get single item by ID
   */
  async getItemById(itemId: string): Promise<ServiceResult<ShopItem>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('shop_item')
        .select('*')
        .eq('id', itemId)
        .single()

      if (error) throw error

      return { success: true, data }
    } catch (error) {
      console.error('Error getting shop item:', error)
      return { success: false, error: 'Item not found' }
    }
  },

  /**
   * Get featured items
   */
  async getFeaturedItems(): Promise<ServiceResult<ShopItem[]>> {
    return this.getItems({ featured: true })
  },

  /**
   * Get limited time items
   */
  async getLimitedItems(): Promise<ServiceResult<ShopItem[]>> {
    return this.getItems({ limited: true })
  },

  /**
   * Purchase an item
   * Supports idempotency_key to prevent double purchases on retries
   */
  async purchaseItem(
    userId: string,
    itemId: string,
    quantity: number = 1,
    idempotencyKey?: string
  ): Promise<ServiceResult<PurchaseResult>> {
    try {
      const supabase = getServiceClient()

      // Use the database function for atomic purchase
      const { data, error } = await supabase.rpc('purchase_shop_item', {
        p_user_id: userId,
        p_item_id: itemId,
        p_quantity: quantity,
        p_idempotency_key: idempotencyKey || null,
      })

      if (error) throw error

      if (!data.success) {
        return { success: false, error: data.error }
      }

      return { success: true, data: data }
    } catch (error) {
      console.error('Error purchasing item:', error)
      return { success: false, error: 'Failed to purchase item' }
    }
  },

  /**
   * Get user's inventory
   */
  async getInventory(userId: string): Promise<ServiceResult<UserInventoryItem[]>> {
    try {
      const data = await fetchInventoryWithItem({ userId, newestFirst: true })

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error getting inventory:', error)
      return { success: false, error: 'Failed to get inventory' }
    }
  },

  /**
   * Get equipped items
   */
  async getEquippedItems(userId: string): Promise<ServiceResult<UserInventoryItem[]>> {
    try {
      const data = await fetchInventoryWithItem({ userId, equippedOnly: true })

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error getting equipped items:', error)
      return { success: false, error: 'Failed to get equipped items' }
    }
  },

  /**
   * Equip/unequip an item
   */
  async toggleEquip(
    userId: string,
    inventoryId: string,
    equip: boolean
  ): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      // Get the item to check its type
      const [invItem] = await fetchInventoryWithItem({ userId, inventoryId })

      if (!invItem) {
        return { success: false, error: 'Item not found in inventory' }
      }

      // For frames and avatars, unequip others of same type first
      if (equip && invItem.item) {
        const itemType = invItem.item.type
        if (['frame', 'avatar_pack'].includes(itemType)) {
          // First get all item IDs of the same type
          const { data: sameTypeItems } = await supabase
            .from('shop_item')
            .select('id')
            .eq('type', itemType)
          
          if (sameTypeItems && sameTypeItems.length > 0) {
            const itemIds = sameTypeItems.map(item => item.id)
            await supabase
              .from('user_inventory')
              .update({ is_equipped: false })
              .eq('user_id', userId)
              .neq('id', inventoryId)
              .in('item_id', itemIds)
          }
        }
      }

      // Update the item
      const { error } = await supabase
        .from('user_inventory')
        .update({ is_equipped: equip })
        .eq('id', inventoryId)
        .eq('user_id', userId)

      if (error) throw error

      return { success: true }
    } catch (error) {
      console.error('Error toggling equip:', error)
      return { success: false, error: 'Failed to update item' }
    }
  },

  /**
   * Activate a boost
   */
  async activateBoost(
    userId: string,
    boostType: BoostType,
    durationHours: number = 24,
    itemId?: string
  ): Promise<ServiceResult<{ boost_id: string; expires_at: string }>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase.rpc('activate_boost', {
        p_user_id: userId,
        p_boost_type: boostType,
        p_duration_hours: durationHours,
        p_item_id: itemId,
      })

      if (error) throw error

      return { success: true, data }
    } catch (error) {
      console.error('Error activating boost:', error)
      return { success: false, error: 'Failed to activate boost' }
    }
  },

  /**
   * Use a consumable item (streak freeze, etc.)
   */
  async useConsumable(
    userId: string,
    inventoryId: string
  ): Promise<ServiceResult<{ remaining: number }>> {
    try {
      const supabase = getServiceClient()

      // Get the inventory item
      const [invItem] = await fetchInventoryWithItem({ userId, inventoryId })

      if (!invItem) {
        return { success: false, error: 'Item not found' }
      }

      if (invItem.quantity <= 0) {
        return { success: false, error: 'No items remaining' }
      }

      // Handle different consumable types
      const item = invItem.item as ShopItem
      if (item.type === 'boost') {
        const config = item.config as { boost_type?: string; duration_hours?: number }
        if (config.boost_type) {
          await this.activateBoost(
            userId,
            config.boost_type as BoostType,
            config.duration_hours || 24,
            item.id
          )
        }
      } else if (item.name === 'Streak Freeze') {
        // Streak freeze feature removed - skip this item type
        return { success: false, error: 'Streak freeze feature is no longer available' }
      }

      // Decrease quantity
      const newQuantity = invItem.quantity - 1
      if (newQuantity <= 0) {
        await supabase.from('user_inventory').delete().eq('id', inventoryId)
      } else {
        await supabase
          .from('user_inventory')
          .update({ quantity: newQuantity })
          .eq('id', inventoryId)
      }

      return { success: true, data: { remaining: newQuantity } }
    } catch (error) {
      console.error('Error using consumable:', error)
      return { success: false, error: 'Failed to use item' }
    }
  },

  /**
   * Get purchase history
   */
  async getPurchaseHistory(
    userId: string,
    limit: number = 50
  ): Promise<ServiceResult<ShopTransaction[]>> {
    try {
      // Was `select('*, item:shop_item(*)')`; explicit join, same nested `item` key.
      // Typed loosely for the same reason as fetchInventoryWithItem: the rows carry a
      // nested jsonb object and the callers were written against the client's `any`.
      const data: any[] = await query<Record<string, any>>(
        `SELECT st.*,
                CASE WHEN si.id IS NULL THEN NULL ELSE to_jsonb(si.*) END AS item
           FROM shop_transaction st
           LEFT JOIN shop_item si ON si.id = st.item_id
          WHERE st.user_id = $1
          ORDER BY st.created_at DESC
          LIMIT $2`,
        [userId, limit]
      )

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error getting purchase history:', error)
      return { success: false, error: 'Failed to get history' }
    }
  },

  /**
   * Check if user owns an item
   */
  async ownsItem(userId: string, itemId: string): Promise<boolean> {
    try {
      const supabase = getServiceClient()
      const { data } = await supabase
        .from('user_inventory')
        .select('id')
        .eq('user_id', userId)
        .eq('item_id', itemId)
        .single()

      return !!data
    } catch {
      return false
    }
  },

  /**
   * Get user rewards (coins, gems)
   * Used for server-side affordability checks
   * V2: Uses reward_balance table
   */
  async getUserRewards(userId: string): Promise<ServiceResult<{ coins: number; gems: number }>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('reward_balance')
        .select('coins, gems')
        .eq('user_id', userId)
        .single()

      if (error) throw error

      return { success: true, data: data || { coins: 0, gems: 0 } }
    } catch (error) {
      console.error('Error getting user rewards:', error)
      return { success: false, error: 'Failed to get rewards', data: { coins: 0, gems: 0 } }
    }
  },

  /**
   * Get user's unlocked icons
   */
  async getUnlockedIcons(userId: string): Promise<ServiceResult<string[]>> {
    try {
      const supabase = getServiceClient()
      
      // First get icon pack item IDs
      const { data: iconPackItems } = await supabase
        .from('shop_item')
        .select('id')
        .eq('type', 'icon_pack')
      
      if (!iconPackItems || iconPackItems.length === 0) {
        return { success: true, data: [] }
      }
      
      const iconPackIds = iconPackItems.map(item => item.id)

      // Was `select('item:shop_item(config)')`. Uses the shared join, which returns the
      // whole item rather than just `config`; the loop below only reads `config`.
      const data = await fetchInventoryWithItem({ userId, itemIds: iconPackIds })

      const icons: string[] = []
      for (const inv of data || []) {
        const config = (inv.item as { config?: { icons?: string[] } })?.config
        if (config?.icons) {
          icons.push(...config.icons)
        }
      }

      return { success: true, data: icons }
    } catch (error) {
      console.error('Error getting unlocked icons:', error)
      return { success: false, error: 'Failed to get icons' }
    }
  },
}
