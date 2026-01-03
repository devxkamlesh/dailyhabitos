'use client'

import Link from 'next/link'
import { Flame, Star, Zap, ChevronDown } from 'lucide-react'
import type { LeaderboardEntry, SortBy, TimeFilter } from '@/lib/hooks/use-leaderboard'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { PlanBadgeIcon, type PlanType } from '@/components/shared/PlanBadge'

interface ExtendedLeaderboardEntry extends LeaderboardEntry {
  plan?: PlanType
  username?: string | null
}

interface LeaderboardTableProps {
  entries: ExtendedLeaderboardEntry[]
  sortBy: SortBy
  timeFilter: TimeFilter
  hasMore: boolean
  loading: boolean
  onLoadMore: () => void
}

export function LeaderboardTable({
  entries,
  sortBy,
  timeFilter,
  hasMore,
  loading,
  onLoadMore,
}: LeaderboardTableProps) {
  const getValueDisplay = (entry: LeaderboardEntry) => {
    switch (sortBy) {
      case 'streak':
        return (
          <div className="flex items-center gap-1 text-orange-400">
            <Flame className="h-4 w-4" />
            <span>{entry.current_streak}</span>
          </div>
        )
      case 'level':
        return (
          <div className="flex items-center gap-1 text-purple-400">
            <Star className="h-4 w-4" />
            <span>Lv.{entry.level}</span>
          </div>
        )
      default:
        return (
          <div className="flex items-center gap-1 text-primary">
            <Zap className="h-4 w-4" />
            <span>{entry.total_xp.toLocaleString()}</span>
          </div>
        )
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {/* Header */}
      <div className="grid grid-cols-12 gap-4 border-b border-border bg-background/50 px-4 py-3 text-sm font-medium text-foreground-muted">
        <div className="col-span-1">Rank</div>
        <div className="col-span-5">User</div>
        <div className="col-span-2 text-center">Level</div>
        <div className="col-span-2 text-center">Streak</div>
        <div className="col-span-2 text-right">
          {sortBy === 'xp' && timeFilter !== 'all_time' ? 'XP Gained' : 'Total XP'}
        </div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-border">
        {entries.map((entry) => {
          // Use actual username from database, fallback to generated one
          const username = entry.username || entry.display_name?.toLowerCase().replace(/[^a-z0-9]/g, '') || entry.user_id
          
          return (
            <Link
              key={entry.user_id}
              href={`/u/${encodeURIComponent(username)}`}
              className="grid grid-cols-12 gap-4 px-4 py-3 transition-colors hover:bg-background/50 cursor-pointer"
            >
              {/* Rank */}
              <div className="col-span-1 flex items-center">
                <span className="text-sm font-medium text-foreground-muted">
                  #{entry.rank}
                </span>
              </div>

              {/* User */}
              <div className="col-span-5 flex items-center gap-3">
                <div className="h-8 w-8 overflow-hidden rounded-full border border-border bg-background">
                  {entry.avatar_url ? (
                    <img
                      src={entry.avatar_url}
                      alt={entry.display_name || 'User'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-primary/20 text-sm font-bold text-primary">
                      {(entry.display_name || 'U')[0].toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="truncate text-sm font-medium text-foreground hover:text-primary transition-colors">
                    {entry.display_name || 'Anonymous'}
                  </span>
                  {entry.plan && entry.plan !== 'free' && (
                    <PlanBadgeIcon plan={entry.plan} size={14} />
                  )}
                </div>
              </div>

              {/* Level */}
              <div className="col-span-2 flex items-center justify-center">
                <div className="flex items-center gap-1 text-purple-400">
                  <Star className="h-4 w-4" />
                  <span className="text-sm">{entry.level}</span>
                </div>
              </div>

              {/* Streak */}
              <div className="col-span-2 flex items-center justify-center">
                <div className="flex items-center gap-1 text-orange-400">
                  <Flame className="h-4 w-4" />
                  <span className="text-sm">{entry.current_streak}</span>
                </div>
              </div>

              {/* XP */}
              <div className="col-span-2 flex items-center justify-end">
                {getValueDisplay(entry)}
              </div>
            </Link>
          )
        })}
      </div>

      {/* Load More */}
      {hasMore && (
        <div className="border-t border-border p-4">
          <button
            onClick={onLoadMore}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-background py-2 text-sm font-medium text-foreground-muted transition-colors hover:bg-background/80 hover:text-foreground disabled:opacity-50"
          >
            {loading ? (
              <LoadingSpinner size="sm" />
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                Load More
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
