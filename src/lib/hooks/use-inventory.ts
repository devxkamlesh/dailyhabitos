/**
 * useInventory Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - API/Data Fetching Layer
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

interface InventoryItem {
  id: string
  item_id: string
  quantity: number
  is_equipped: boolean
  purchased_at: string
  item: {
    id: string
    name: string
    category: string
    type: string
    rarity: string
    config: Record<string, unknown>
  }
}

interface UseInventoryReturn {
  inventory: InventoryItem[]
  equippedItems: InventoryItem[]
  icons: {
    default: Array<{ name: string; icon: string; source: string }>
    unlocked: Array<{ name: string; icon: string; source: string; source_name: string; unlocked_at: string }>
    locked: Array<{ name: string; icon: string; pack_name: string; pack_id: string; price: number }>
  }
  loading: boolean
  error: string | null
  equip: (inventoryId: string, equip: boolean) => Promise<boolean>
  useItem: (inventoryId: string) => Promise<{ remaining: number } | null>
  refetch: () => Promise<void>
}

export function useInventory(): UseInventoryReturn {
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [icons, setIcons] = useState<{
    default: Array<{ name: string; icon: string; source: string }>
    unlocked: Array<{ name: string; icon: string; source: string; source_name: string; unlocked_at: string }>
    locked: Array<{ name: string; icon: string; pack_name: string; pack_id: string; price: number }>
  }>({
    default: [],
    unlocked: [],
    locked: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    const [inventoryRes, iconsRes] = await Promise.all([
      api.inventory.getAll(),
      api.inventory.getIcons(),
    ])

    if (inventoryRes.success && inventoryRes.data) {
      setInventory(inventoryRes.data)
    } else {
      setError(inventoryRes.error || 'Failed to fetch inventory')
    }

    if (iconsRes.success && iconsRes.data) {
      setIcons(iconsRes.data)
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const equip = useCallback(async (inventoryId: string, shouldEquip: boolean): Promise<boolean> => {
    const response = await api.inventory.equip(inventoryId, shouldEquip)

    if (response.success) {
      setInventory((prev) =>
        prev.map((item) => {
          if (item.id === inventoryId) {
            return { ...item, is_equipped: shouldEquip }
          }
          // Unequip other items of same type if equipping
          if (shouldEquip) {
            const targetItem = prev.find((i) => i.id === inventoryId)
            if (targetItem && item.item.type === targetItem.item.type && item.id !== inventoryId) {
              return { ...item, is_equipped: false }
            }
          }
          return item
        })
      )
      return true
    }

    setError(response.error || 'Failed to equip item')
    return false
  }, [])

  const useItem = useCallback(async (inventoryId: string): Promise<{ remaining: number } | null> => {
    const response = await api.inventory.use(inventoryId)

    if (response.success && response.data) {
      // Update inventory quantity
      setInventory((prev) =>
        prev
          .map((item) =>
            item.id === inventoryId
              ? { ...item, quantity: response.data!.remaining }
              : item
          )
          .filter((item) => item.quantity > 0)
      )

      return response.data
    }

    setError(response.error || 'Failed to use item')
    return null
  }, [])

  const equippedItems = inventory.filter((item) => item.is_equipped)

  return {
    inventory,
    equippedItems,
    icons,
    loading,
    error,
    equip,
    useItem,
    refetch: fetchData,
  }
}
