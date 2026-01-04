'use client'

import { useState, useCallback, useMemo, useEffect } from 'react'
import { api } from '@/lib/api/client'
import {
  LeaderboardPodium,
  LeaderboardTable,
  LeaderboardFilters,
  UserRankCard,
  LeaderboardSearch,
  RankMilestoneModal,
} from '@/components/features/leaderboard'

interface LeaderboardEntry {
  user_id: string
  username?: string | null
  display_name: string | null
  avatar_url: string | null
  total_xp: number
  level: number
  current_streak: number
  rank: number
  plan?: 'free' | 'pro' | 'premium'
}

type LeaderboardType = 'global' | 'friends'
type SortBy = 'xp' | 'streak' | 'level'
type TimeFilter = 'daily' | 'weekly' | 'monthly' | 'all_time'

interface LeaderboardPageClientProps {
  initialLeaderboard: LeaderboardEntry[]
  initialUserRank: number
  userId: string
}

export function LeaderboardPageClient({ initialLeaderboard, initialUserRank, userId }: LeaderboardPageClientProps) {
  // Store the original server data
  const [globalData] = useState<LeaderboardEntry[]>(initialLeaderboard)
  const [friendsData, setFriendsData] = useState<LeaderboardEntry[]>([])
  const [userRank] = useState(initialUserRank)
  const [previousRank] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [type, setType] = useState<LeaderboardType>('global')
  const [sortBy, setSortBy] = useState<SortBy>('xp')
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all_time')

  // Search
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<LeaderboardEntry[]>([])
  const [searching, setSearching] = useState(false)

  // Milestone
  const [newMilestone, setNewMilestone] = useState<{ milestone_type: string } | null>(null)

  // Fetch friends leaderboard when type changes to 'friends'
  useEffect(() => {
    if (type === 'friends' && friendsData.length === 0) {
      const fetchFriendsLeaderboard = async () => {
        setLoading(true)
        setError(null)
        try {
          const response = await api.socialLeaderboard.get()
          if (response.success && response.data) {
            setFriendsData(response.data.leaderboard || [])
          } else {
            setError('Failed to load friends leaderboard')
          }
        } catch (err) {
          console.error('Friends leaderboard error:', err)
          setError('Failed to load friends leaderboard')
        } finally {
          setLoading(false)
        }
      }
      fetchFriendsLeaderboard()
    }
  }, [type, friendsData.length])

  // Get the appropriate data based on type
  const serverData = type === 'friends' ? friendsData : globalData

  // Sort data client-side based on current sortBy filter
  const leaderboard = useMemo(() => {
    const sorted = [...serverData].sort((a, b) => {
      switch (sortBy) {
        case 'streak':
          return b.current_streak - a.current_streak
        case 'level':
          return b.level - a.level
        case 'xp':
        default:
          return b.total_xp - a.total_xp
      }
    })
    // Re-assign ranks after sorting
    return sorted.map((entry, index) => ({ ...entry, rank: index + 1 }))
  }, [serverData, sortBy])

  const hasMore = leaderboard.length >= 50

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return
    
    try {
      setLoading(true)
      const response = await api.leaderboard.get({ type, sortBy, timeFilter, limit: 50, offset: leaderboard.length })
      if (response.success && response.data && response.data.leaderboard.length > 0) {
        // For load more, we'd need to merge with server data
        // For now, just log - pagination would need server-side support
        console.log('Load more:', response.data.leaderboard.length, 'entries')
      }
    } catch (err) {
      console.error('Load more error:', err)
    } finally {
      setLoading(false)
    }
  }, [loading, hasMore, type, sortBy, timeFilter, leaderboard.length])

  const search = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([])
      return
    }
    try {
      setSearching(true)
      // Search client-side from current data
      const results = leaderboard.filter(entry => 
        entry.display_name?.toLowerCase().includes(query.toLowerCase())
      )
      setSearchResults(results)
    } catch {
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }, [leaderboard])

  // Handle search query changes
  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query)
    search(query)
  }, [search])

  const top3 = leaderboard.slice(0, 3)
  const rest = leaderboard.slice(3)

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Leaderboard</h1>
          <p className="text-foreground-muted">See how you rank against others</p>
        </div>
        <LeaderboardSearch query={searchQuery} onQueryChange={handleSearchChange} results={searchResults} searching={searching} />
      </div>

      <UserRankCard rank={userRank} previousRank={previousRank} sortBy={sortBy} />

      <LeaderboardFilters type={type} sortBy={sortBy} timeFilter={timeFilter} onTypeChange={setType} onSortByChange={setSortBy} onTimeFilterChange={setTimeFilter} />

      {error && <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-red-400">{error}</div>}

      {loading && type === 'friends' && friendsData.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-foreground-muted">Loading friends leaderboard...</p>
        </div>
      )}

      {top3.length > 0 && <LeaderboardPodium entries={top3} sortBy={sortBy} />}

      {rest.length > 0 && <LeaderboardTable entries={rest} sortBy={sortBy} timeFilter={timeFilter} hasMore={hasMore} loading={loading} onLoadMore={loadMore} />}

      {leaderboard.length === 0 && !loading && (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-foreground-muted">
            {type === 'friends' ? 'No friends on the leaderboard yet. Add some friends!' : 'No users found on the leaderboard'}
          </p>
        </div>
      )}

      {newMilestone && <RankMilestoneModal milestone={newMilestone.milestone_type} onClose={() => setNewMilestone(null)} />}
    </div>
  )
}
