/**
 * useLevel Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - API/Data Fetching Layer
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

interface LevelProgress {
  level: number
  title: string
  currentXp: number
  nextLevelXp: number
  progress: number
  totalXp: number
}

interface LevelReward {
  id: string
  level: number
  coin_reward: number
  streak_freeze_reward: number
  unlock_type: string | null
  unlock_value: string | null
  is_claimed: boolean
}

interface UseLevelReturn {
  progress: LevelProgress | null
  rewards: LevelReward[]
  loading: boolean
  error: string | null
  claimReward: (level: number) => Promise<boolean>
  refetch: () => Promise<void>
}

export function useLevel(): UseLevelReturn {
  const [progress, setProgress] = useState<LevelProgress | null>(null)
  const [rewards, setRewards] = useState<LevelReward[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    const [progressRes, rewardsRes] = await Promise.all([
      api.levels.getProgress(),
      api.levels.getRewards(),
    ])

    if (progressRes.success && progressRes.data) {
      setProgress(progressRes.data)
    } else {
      setError(progressRes.error || 'Failed to fetch level progress')
    }

    if (rewardsRes.success && rewardsRes.data) {
      setRewards(rewardsRes.data)
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const claimReward = useCallback(async (level: number): Promise<boolean> => {
    const response = await api.levels.claimReward(level)

    if (response.success) {
      // Update local state
      setRewards((prev) =>
        prev.map((r) => (r.level === level ? { ...r, is_claimed: true } : r))
      )
      return true
    }

    setError(response.error || 'Failed to claim reward')
    return false
  }, [])

  return {
    progress,
    rewards,
    loading,
    error,
    claimReward,
    refetch: fetchData,
  }
}
