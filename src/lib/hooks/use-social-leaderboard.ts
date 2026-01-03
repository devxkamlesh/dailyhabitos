'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

export interface SocialLeaderboardEntry {
  user_id: string
  display_name: string | null
  avatar_url: string | null
  total_xp: number
  level: number
  current_streak: number
  rank: number
  xp_this_week: number
  last_active: string | null
  is_active_today: boolean
}

export interface FriendHighlight {
  user_id: string
  display_name: string | null
  avatar_url: string | null
  total_xp: number
  level: number
  current_streak: number
  rank: number
}

export interface FriendComparison {
  user: {
    id: string
    display_name: string | null
    avatar_url: string | null
    total_xp: number
    level: number
    current_streak: number
    longest_streak: number
    total_completions: number
    perfect_days: number
  }
  friend: {
    id: string
    display_name: string | null
    avatar_url: string | null
    total_xp: number
    level: number
    current_streak: number
    longest_streak: number
    total_completions: number
    perfect_days: number
  }
  comparison: {
    xp_diff: number
    level_diff: number
    streak_diff: number
    winner: 'user' | 'friend' | 'tie'
  }
}

export function useSocialLeaderboard() {
  const [leaderboard, setLeaderboard] = useState<SocialLeaderboardEntry[]>([])
  const [weeklyWinner, setWeeklyWinner] = useState<FriendHighlight | null>(null)
  const [streakChampion, setStreakChampion] = useState<FriendHighlight | null>(null)
  const [userRank, setUserRank] = useState<number>(0)
  const [totalFriends, setTotalFriends] = useState<number>(0)
  const [activeToday, setActiveToday] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Comparison state
  const [comparison, setComparison] = useState<FriendComparison | null>(null)
  const [comparingWith, setComparingWith] = useState<string | null>(null)
  const [loadingComparison, setLoadingComparison] = useState(false)

  const fetchLeaderboard = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await api.socialLeaderboard.get()

      if (response.success && response.data) {
        setLeaderboard(response.data.leaderboard)
        setWeeklyWinner(response.data.weeklyWinner)
        setStreakChampion(response.data.streakChampion)
        setUserRank(response.data.userRank)
        setTotalFriends(response.data.totalFriends)
        setActiveToday(response.data.activeToday)
      } else {
        setError(response.error || 'Failed to load friends leaderboard')
      }
    } catch {
      setError('Failed to load friends leaderboard')
    } finally {
      setLoading(false)
    }
  }, [])

  const compareFriend = useCallback(async (friendId: string) => {
    try {
      setLoadingComparison(true)
      setComparingWith(friendId)

      const response = await api.socialLeaderboard.compare(friendId)

      if (response.success && response.data) {
        setComparison(response.data)
      }
    } catch {
      // Silently fail
    } finally {
      setLoadingComparison(false)
    }
  }, [])

  const clearComparison = useCallback(() => {
    setComparison(null)
    setComparingWith(null)
  }, [])

  useEffect(() => {
    fetchLeaderboard()
  }, [fetchLeaderboard])

  return {
    // Data
    leaderboard,
    weeklyWinner,
    streakChampion,
    userRank,
    totalFriends,
    activeToday,
    comparison,
    comparingWith,

    // State
    loading,
    error,
    loadingComparison,

    // Actions
    refresh: fetchLeaderboard,
    compareFriend,
    clearComparison,
  }
}
