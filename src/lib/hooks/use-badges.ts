/**
 * useBadges Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - API/Data Fetching Layer
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

interface Badge {
  id: string
  name: string
  description: string | null
  icon: string
  rarity: string
  category: string
  requirement_type: string
  requirement_value: number
  xp_reward: number
  coin_reward: number
  ap_reward: number
  is_earned: boolean
  is_featured: boolean
  display_order: number
  earned_at?: string
  current_progress?: number
}

interface FeaturedBadge {
  id: string
  badge_id: string
  is_featured: boolean
  display_order: number
  earned_at: string
  badge: {
    id: string
    name: string
    description: string | null
    icon: string
    rarity: string
  }
}

interface UseBadgesReturn {
  badges: Badge[]
  featuredBadges: FeaturedBadge[]
  earnedCount: number
  totalCount: number
  loading: boolean
  error: string | null
  setFeatured: (badgeIds: string[]) => Promise<boolean>
  checkBadges: () => Promise<{
    newBadges: Badge[]
    xpEarned: number
    coinsEarned: number
    apEarned: number
  } | null>
  refetch: () => Promise<void>
}

export function useBadges(filters?: {
  category?: string
  rarity?: string
  earned?: boolean
}): UseBadgesReturn {
  const [badges, setBadges] = useState<Badge[]>([])
  const [featuredBadges, setFeaturedBadges] = useState<FeaturedBadge[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    const [badgesRes, featuredRes] = await Promise.all([
      api.badges.getAll(filters),
      api.badges.getFeatured(),
    ])

    if (badgesRes.success && badgesRes.data) {
      setBadges(badgesRes.data)
    } else {
      setError(badgesRes.error || 'Failed to fetch badges')
    }

    if (featuredRes.success && featuredRes.data) {
      setFeaturedBadges(featuredRes.data)
    }

    setLoading(false)
  }, [filters])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const setFeatured = useCallback(async (badgeIds: string[]): Promise<boolean> => {
    const response = await api.badges.setFeatured(badgeIds)

    if (response.success && response.data) {
      setFeaturedBadges(response.data as FeaturedBadge[])
      // Update badges list to reflect featured status
      setBadges((prev) =>
        prev.map((b) => ({
          ...b,
          is_featured: badgeIds.includes(b.id),
          display_order: badgeIds.indexOf(b.id) + 1,
        }))
      )
      return true
    }

    setError(response.error || 'Failed to set featured badges')
    return false
  }, [])

  const checkBadges = useCallback(async () => {
    const response = await api.badges.check()

    if (response.success && response.data) {
      // Refetch badges to get updated state
      await fetchData()
      return {
        newBadges: response.data.new_badges as Badge[],
        xpEarned: response.data.xp_earned,
        coinsEarned: response.data.coins_earned,
        apEarned: response.data.ap_earned,
      }
    }

    return null
  }, [fetchData])

  const earnedCount = badges.filter((b) => b.is_earned).length
  const totalCount = badges.length

  return {
    badges,
    featuredBadges,
    earnedCount,
    totalCount,
    loading,
    error,
    setFeatured,
    checkBadges,
    refetch: fetchData,
  }
}
