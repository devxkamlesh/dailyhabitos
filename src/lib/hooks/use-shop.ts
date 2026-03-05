import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

export interface ShopItem {
  id: string
  type: 'icon_pack' | 'theme' | 'avatar_frame' | 'badge'
  key: string
  name: string
  description: string
  price: {
    coins: number
    gems: number
  }
  preview: {
    icon: string
    icons: string[]
    icon_count: number
  }
  is_owned: boolean
  purchased_at: string | null
  sort_order: number
}

export interface UserBalance {
  coins: number
  gems: number
}

export interface ShopData {
  items: ShopItem[]
  user_balance: UserBalance
}

export interface PurchaseResult {
  purchase_id: string
  item: {
    id: string
    name: string
    type: string
  }
  coins_spent: number
  gems_spent: number
  new_balance: {
    coins: number
    gems: number
  }
  unlocked_count: number
}

export function useShop() {
  const [items, setItems] = useState<ShopItem[]>([])
  const [balance, setBalance] = useState<UserBalance>({ coins: 0, gems: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchShopItems = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/shop/items')
      const result = await response.json()

      console.log('Shop API Response:', result)

      if (result.success && result.data) {
        console.log('Shop Items:', result.data.items)
        console.log('User Balance:', result.data.user_balance)
        setItems(result.data.items || [])
        setBalance(result.data.user_balance || { coins: 0, gems: 0 })
      } else {
        console.error('Shop API Error:', result.error)
        setError(result.error || 'Failed to load shop items')
      }
    } catch (err) {
      console.error('Error fetching shop items:', err)
      setError('Failed to load shop items')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchShopItems()
  }, [fetchShopItems])

  const purchaseItem = useCallback(
    async (itemId: string): Promise<{ success: boolean; data?: PurchaseResult; error?: string }> => {
      try {
        const response = await fetch('/api/shop/purchase', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ item_id: itemId }),
        })

        const result = await response.json()

        if (result.success && result.data) {
          // Update local state
          setItems((prev) =>
            prev.map((item) =>
              item.id === itemId
                ? { ...item, is_owned: true, purchased_at: new Date().toISOString() }
                : item
            )
          )
          setBalance(result.data.new_balance)
          return { success: true, data: result.data }
        } else {
          return { success: false, error: result.error || 'Purchase failed' }
        }
      } catch (err) {
        console.error('Error purchasing item:', err)
        return { success: false, error: 'Failed to complete purchase' }
      }
    },
    []
  )

  const refetch = useCallback(() => {
    fetchShopItems()
  }, [fetchShopItems])

  return {
    items,
    balance,
    loading,
    error,
    purchaseItem,
    refetch,
  }
}
