/**
 * useShop Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - API/Data Fetching Layer
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'
import type { ShopCategory } from '@/types/database'

interface ShopItem {
  id: string
  name: string
  description: string | null
  category: string
  type: string
  price_coins: number
  rarity: string
  preview_url: string | null
  config: Record<string, unknown>
  is_limited: boolean
  available_until: string | null
  is_featured: boolean
  is_owned?: boolean
}

interface UseShopReturn {
  items: ShopItem[]
  loading: boolean
  error: string | null
  purchase: (itemId: string, quantity?: number) => Promise<{
    success: boolean
    coins_spent?: number
    new_balance?: number
    error?: string
  }>
  refetch: () => Promise<void>
}

export function useShop(filters?: {
  category?: ShopCategory
  rarity?: string
  featured?: boolean
  limited?: boolean
}): UseShopReturn {
  const [items, setItems] = useState<ShopItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    const response = await api.shop.getItems(filters)

    if (response.success && response.data) {
      setItems(response.data)
    } else {
      setError(response.error || 'Failed to fetch shop items')
    }

    setLoading(false)
  }, [filters?.category, filters?.rarity, filters?.featured, filters?.limited])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const purchase = useCallback(
    async (itemId: string, quantity?: number) => {
      const response = await api.shop.purchase(itemId, quantity)

      if (response.success && response.data) {
        // Mark item as owned
        setItems((prev) =>
          prev.map((item) =>
            item.id === itemId ? { ...item, is_owned: true } : item
          )
        )
        return {
          success: true,
          coins_spent: response.data.coins_spent,
          new_balance: response.data.new_balance,
        }
      }

      return { success: false, error: response.error }
    },
    []
  )

  return {
    items,
    loading,
    error,
    purchase,
    refetch: fetchData,
  }
}
