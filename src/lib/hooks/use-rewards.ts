/**
 * useRewards Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 API/Data Fetching Layer
 *
 * Provides rewards state management with optimistic updates
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'
import type { UserRewardsResponse } from '@/types/api'

interface UseRewardsReturn {
  rewards: UserRewardsResponse | null
  badges: Array<{
    id: string
    badge_id: string
    is_primary: boolean
    earned_at: string
    badge: {
      id: string
      name: string
      description: string | null
      icon: string | null
      rarity: string
    }
  }>
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  addCoins: (amount: number, reason: string) => Promise<boolean>
  spendCoins: (amount: number, reason: string) => Promise<boolean>
  addXP: (amount: number) => Promise<{ leveledUp: boolean; newLevel?: number } | null>
  setPrimaryBadge: (userBadgeId: string) => Promise<boolean>
}

export function useRewards(): UseRewardsReturn {
  const [rewards, setRewards] = useState<UserRewardsResponse | null>(null)
  const [badges, setBadges] = useState<UseRewardsReturn['badges']>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchRewards = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const [rewardsResult, badgesResult] = await Promise.all([
        api.rewards.get(),
        api.rewards.getBadges(),
      ])

      if (rewardsResult.success && rewardsResult.data) {
        setRewards(rewardsResult.data)
      } else {
        setError(rewardsResult.error || 'Failed to fetch rewards')
      }

      if (badgesResult.success && badgesResult.data) {
        setBadges(badgesResult.data)
      }
    } catch (err) {
      setError('Failed to fetch rewards')
      console.error('Error fetching rewards:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRewards()
  }, [fetchRewards])

  const addCoins = useCallback(
    async (amount: number, reason: string): Promise<boolean> => {
      const result = await api.rewards.addCoins(amount, reason)

      if (result.success && result.data) {
        setRewards((prev) =>
          prev
            ? {
                ...prev,
                coins: result.data!.coins,
                version: result.data!.version,
              }
            : null
        )
        return true
      }

      setError(result.error || 'Failed to add coins')
      return false
    },
    []
  )

  const spendCoins = useCallback(
    async (amount: number, reason: string): Promise<boolean> => {
      if (!rewards) {
        setError('Rewards not loaded')
        return false
      }

      const result = await api.rewards.spendCoins(amount, reason, rewards.version)

      if (result.success && result.data) {
        setRewards((prev) =>
          prev
            ? {
                ...prev,
                coins: result.data!.coins,
                version: result.data!.version,
              }
            : null
        )
        return true
      }

      // Handle version mismatch by refetching
      if (result.error?.includes('VERSION_MISMATCH')) {
        await fetchRewards()
        setError('Data changed. Please try again.')
      } else {
        setError(result.error || 'Failed to spend coins')
      }

      return false
    },
    [rewards, fetchRewards]
  )

  const addXP = useCallback(
    async (amount: number): Promise<{ leveledUp: boolean; newLevel?: number } | null> => {
      if (!rewards) {
        setError('Rewards not loaded')
        return null
      }

      const result = await api.rewards.addXP(amount, rewards.version)

      if (result.success && result.data) {
        setRewards((prev) =>
          prev
            ? {
                ...prev,
                xp: result.data!.xp,
                level: result.data!.level,
                version: result.data!.version,
              }
            : null
        )
        return {
          leveledUp: result.data.leveledUp,
          newLevel: result.data.leveledUp ? result.data.level : undefined,
        }
      }

      // Handle version mismatch by refetching
      if (result.error?.includes('VERSION_MISMATCH')) {
        await fetchRewards()
        setError('Data changed. Please try again.')
      } else {
        setError(result.error || 'Failed to add XP')
      }

      return null
    },
    [rewards, fetchRewards]
  )

  const setPrimaryBadge = useCallback(
    async (userBadgeId: string): Promise<boolean> => {
      const result = await api.rewards.setPrimaryBadge(userBadgeId)

      if (result.success) {
        // Update local state
        setBadges((prev) =>
          prev.map((b) => ({
            ...b,
            is_primary: b.id === userBadgeId,
          }))
        )
        return true
      }

      setError(result.error || 'Failed to set primary badge')
      return false
    },
    []
  )

  return {
    rewards,
    badges,
    loading,
    error,
    refetch: fetchRewards,
    addCoins,
    spendCoins,
    addXP,
    setPrimaryBadge,
  }
}
