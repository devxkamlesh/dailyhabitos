/**
 * useProfile Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - API/Data Fetching Layer
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'
import type { ProfileResponse, ProfileStatsResponse, ActivityHeatmapResponse } from '@/types/api'

interface UseProfileReturn {
  profile: ProfileResponse | null
  stats: ProfileStatsResponse | null
  heatmap: ActivityHeatmapResponse | null
  loading: boolean
  error: string | null
  updateProfile: (data: Partial<ProfileResponse>) => Promise<boolean>
  updatePrivacy: (privacy_level: string, show_on_leaderboard: boolean) => Promise<boolean>
  generateShareCard: (type?: 'stats' | 'achievement' | 'streak') => Promise<{ share_code: string; share_url: string } | null>
  refetch: () => Promise<void>
}

export function useProfile(): UseProfileReturn {
  const [profile, setProfile] = useState<ProfileResponse | null>(null)
  const [stats, setStats] = useState<ProfileStatsResponse | null>(null)
  const [heatmap, setHeatmap] = useState<ActivityHeatmapResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    const [profileRes, statsRes, heatmapRes] = await Promise.all([
      api.profile.get(),
      api.profile.getStats(),
      api.profile.getActivity(),
    ])

    if (profileRes.success && profileRes.data) {
      setProfile(profileRes.data)
    } else {
      setError(profileRes.error || 'Failed to fetch profile')
    }

    if (statsRes.success && statsRes.data) {
      setStats(statsRes.data)
    }

    if (heatmapRes.success && heatmapRes.data) {
      setHeatmap(heatmapRes.data)
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const updateProfile = useCallback(async (data: Partial<ProfileResponse>): Promise<boolean> => {
    // Convert null values to undefined for API compatibility
    const cleanData: Record<string, string | undefined> = {}
    if (data.username !== undefined) cleanData.username = data.username ?? undefined
    if (data.fullName !== undefined) cleanData.full_name = data.fullName ?? undefined
    if (data.bio !== undefined) cleanData.bio = data.bio ?? undefined
    if (data.avatarUrl !== undefined) cleanData.avatar_url = data.avatarUrl ?? undefined
    if (data.timezone !== undefined) cleanData.timezone = data.timezone ?? undefined
    
    const response = await api.profile.update(cleanData)

    if (response.success && response.data) {
      setProfile(response.data)
      return true
    }

    setError(response.error || 'Failed to update profile')
    return false
  }, [])

  const updatePrivacy = useCallback(async (
    privacy_level: string,
    show_on_leaderboard: boolean
  ): Promise<boolean> => {
    const response = await api.profile.updatePrivacy(privacy_level, show_on_leaderboard)

    if (response.success) {
      // Update local state
      setProfile(prev => prev ? { ...prev, privacy_level: privacy_level as 'public' | 'friends' | 'private', show_on_leaderboard } : null)
      return true
    }

    setError(response.error || 'Failed to update privacy')
    return false
  }, [])

  const generateShareCard = useCallback(async (
    type: 'stats' | 'achievement' | 'streak' = 'stats'
  ): Promise<{ share_code: string; share_url: string } | null> => {
    const response = await api.profile.generateShare(type)

    if (response.success && response.data) {
      return response.data
    }

    setError(response.error || 'Failed to generate share card')
    return null
  }, [])

  return {
    profile,
    stats,
    heatmap,
    loading,
    error,
    updateProfile,
    updatePrivacy,
    generateShareCard,
    refetch: fetchData,
  }
}

/**
 * Hook for viewing another user's public profile
 */
export function usePublicProfile(userId: string) {
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null)
  const [stats, setStats] = useState<Record<string, unknown> | null>(null)
  const [canView, setCanView] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchProfile() {
      setLoading(true)
      const response = await api.profile.getPublic(userId)

      if (response.success && response.data) {
        setProfile(response.data.profile)
        setStats(response.data.stats)
        setCanView(response.data.canView)
      } else {
        setError(response.error || 'Failed to fetch profile')
      }

      setLoading(false)
    }

    if (userId) {
      fetchProfile()
    }
  }, [userId])

  return { profile, stats, canView, loading, error }
}
