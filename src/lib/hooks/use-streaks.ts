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
  streakFreezeCount: number
  perfectDays: number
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
  useFreeze: () => Promise<boolean>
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

  const useFreeze = useCallback(async (): Promise<boolean> => {
    const response = await api.streaks.useFreeze()

    if (response.success && response.data) {
      setProgress((prev) =>
        prev ? { ...prev, streakFreezeCount: response.data!.remaining } : null
      )
      return true
    }

    setError(response.error || 'Failed to use streak freeze')
    return false
  }, [])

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
    useFreeze,
    claimMilestone,
    refetch: fetchData,
  }
}
