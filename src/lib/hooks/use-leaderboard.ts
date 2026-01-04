'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

export interface LeaderboardEntry {
  user_id: string
  username?: string | null
  display_name: string | null
  avatar_url: string | null
  total_xp: number
  level: number
  current_streak: number
  rank: number
  xp_gained?: number
  plan?: 'free' | 'pro' | 'premium'
}

export interface RankMilestone {
  id: string
  milestone_type: string
  leaderboard_type: string
  achieved_at: string
  rank_achieved: number
}

export interface RankHistory {
  date: string
  rank_global: number | null
  rank_streak: number | null
  rank_level: number | null
}

export type LeaderboardType = 'global' | 'friends'
export type SortBy = 'xp' | 'streak' | 'level'
export type TimeFilter = 'daily' | 'weekly' | 'monthly' | 'all_time'

export function useLeaderboard() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [userRank, setUserRank] = useState<number>(0)
  const [previousRank, setPreviousRank] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)

  // Filters
  const [type, setType] = useState<LeaderboardType>('global')
  const [sortBy, setSortBy] = useState<SortBy>('xp')
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all_time')

  // Search
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<LeaderboardEntry[]>([])
  const [searching, setSearching] = useState(false)

  // History
  const [history, setHistory] = useState<RankHistory[]>([])
  const [milestones, setMilestones] = useState<RankMilestone[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  // New milestone notification
  const [newMilestone, setNewMilestone] = useState<{ milestone_type: string } | null>(null)

  const fetchLeaderboard = useCallback(async (offset = 0) => {
    try {
      if (offset === 0) setLoading(true)
      setError(null)

      const response = await api.leaderboard.get({
        type,
        sortBy,
        timeFilter,
        limit: 100,
        offset,
      })

      if (response.success && response.data) {
        if (offset === 0) {
          setLeaderboard(response.data.leaderboard)
        } else {
          setLeaderboard((prev) => [...prev, ...response.data!.leaderboard])
        }
        setUserRank(response.data.userRank)
        setPreviousRank(response.data.previousRank)
        setHasMore(response.data.pagination.hasMore)

        if (response.data.milestone?.is_new) {
          setNewMilestone(response.data.milestone)
        }
      } else {
        setError(response.error || 'Failed to load leaderboard')
      }
    } catch {
      setError('Failed to load leaderboard')
    } finally {
      setLoading(false)
    }
  }, [type, sortBy, timeFilter])

  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      fetchLeaderboard(leaderboard.length)
    }
  }, [loading, hasMore, leaderboard.length, fetchLeaderboard])

  const search = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([])
      return
    }

    try {
      setSearching(true)
      const response = await api.leaderboard.search(query, sortBy)

      if (response.success && response.data) {
        setSearchResults(response.data.results)
      }
    } catch {
      // Silently fail search
    } finally {
      setSearching(false)
    }
  }, [sortBy])

  const fetchHistory = useCallback(async (days = 30) => {
    try {
      setLoadingHistory(true)
      const response = await api.leaderboard.getHistory(days)

      if (response.success && response.data) {
        setHistory(response.data.history)
        setMilestones(response.data.milestones)
      }
    } catch {
      // Silently fail
    } finally {
      setLoadingHistory(false)
    }
  }, [])

  const setVisibility = useCallback(async (show: boolean) => {
    try {
      const response = await api.leaderboard.setVisibility(show)
      if (response.success) {
        // Refresh leaderboard
        fetchLeaderboard()
      }
      return response.success
    } catch {
      return false
    }
  }, [fetchLeaderboard])

  const dismissMilestone = useCallback(() => {
    setNewMilestone(null)
  }, [])

  // Fetch on filter change
  useEffect(() => {
    fetchLeaderboard()
  }, [fetchLeaderboard])

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery) {
        search(searchQuery)
      } else {
        setSearchResults([])
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery, search])

  return {
    // Data
    leaderboard,
    userRank,
    previousRank,
    searchResults,
    history,
    milestones,
    newMilestone,

    // State
    loading,
    error,
    hasMore,
    searching,
    loadingHistory,

    // Filters
    type,
    sortBy,
    timeFilter,
    searchQuery,

    // Actions
    setType,
    setSortBy,
    setTimeFilter,
    setSearchQuery,
    loadMore,
    fetchHistory,
    setVisibility,
    dismissMilestone,
    refresh: () => fetchLeaderboard(),
  }
}
