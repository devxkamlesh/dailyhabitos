/**
 * useStreaks Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - API/Data Fetching Layer
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

interface StreakProgress {
  globalStreak: number
  perfectDayStreak: number
  longestStreak: number
  lastActivityDate: string | null
  perfectDays: number
  streakFreezeCount?: number
}

interface StreakMilestone {
  milestone: number
  xp: number
  coins: number
  claimed: boolean
}

interface UseStreaksReturn {
  progress: StreakProgress | null
  milestones: StreakMilestone[]
  loading: boolean
  error: string | null
  claimMilestone: (milestone: number) => Promise<{ xp: number; coins: number } | null>
  refetch: () => Promise<void>
}

export function useStreaks(): UseStreaksReturn {
  const [progress, setProgress] = useState<StreakProgress | null>(null)
  const [milestones, setMilestones] = useState<StreakMilestone[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    const [progressRes, milestonesRes] = await Promise.all([
      api.streaks.getProgress(),
      api.streaks.getMilestones(),
    ])

    if (progressRes.success && progressRes.data) {
      setProgress(progressRes.data)
    } else {
      setError(progressRes.error || 'Failed to fetch streak progress')
    }

    if (milestonesRes.success && milestonesRes.data) {
      setMilestones(milestonesRes.data)
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const claimMilestone = useCallback(
    async (milestone: number): Promise<{ xp: number; coins: number } | null> => {
      const response = await api.streaks.claimMilestone(milestone)

      if (response.success && response.data) {
        setMilestones((prev) =>
          prev.map((m) => (m.milestone === milestone ? { ...m, claimed: true } : m))
        )
        return response.data
      }

      setError(response.error || 'Failed to claim milestone')
      return null
    },
    []
  )

  return {
    progress,
    milestones,
    loading,
    error,
    claimMilestone,
    refetch: fetchData,
  }
}
