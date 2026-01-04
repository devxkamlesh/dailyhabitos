'use client'

import { TrendingUp, TrendingDown, Minus, Trophy, Flame, Star, Zap } from 'lucide-react'
import type { SortBy } from '@/lib/hooks/use-leaderboard'

interface UserRankCardProps {
  rank: number
  previousRank: number | null
  sortBy: SortBy
}

export function UserRankCard({ rank, previousRank, sortBy }: UserRankCardProps) {
  const getRankChange = () => {
    if (previousRank === null) return null
    return previousRank - rank // Positive = improved, Negative = dropped
  }

  const rankChange = getRankChange()

  const getRankIcon = () => {
    switch (sortBy) {
      case 'streak':
        return <Flame className="h-6 w-6 text-orange-400" />
      case 'level':
        return <Star className="h-6 w-6 text-purple-400" />
      default:
        return <Zap className="h-6 w-6 text-primary" />
    }
  }

  const getRankLabel = () => {
    switch (sortBy) {
      case 'streak':
        return 'Streak Rank'
      case 'level':
        return 'Level Rank'
      default:
        return 'XP Rank'
    }
  }

  const getRankBadge = () => {
    if (rank === 1) return { text: 'Champion', color: 'bg-yellow-500/20 text-yellow-500' }
    if (rank <= 3) return { text: 'Podium', color: 'bg-amber-500/20 text-amber-500' }
    if (rank <= 10) return { text: 'Top 10', color: 'bg-purple-500/20 text-purple-500' }
    if (rank <= 100) return { text: 'Top 100', color: 'bg-blue-500/20 text-blue-500' }
    return null
  }

  const badge = getRankBadge()

  return (
    <div className="rounded-xl border border-border bg-gradient-to-r from-primary/10 via-card to-card p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Rank Icon */}
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-background/50">
            {rank <= 3 ? (
              <Trophy className={`h-7 w-7 ${
                rank === 1 ? 'text-yellow-500' :
                rank === 2 ? 'text-gray-400' :
                'text-amber-600'
              }`} />
            ) : (
              getRankIcon()
            )}
          </div>

          {/* Rank Info */}
          <div>
            <p className="text-sm text-foreground-muted">{getRankLabel()}</p>
            <div className="flex items-center gap-3">
              <span className="text-3xl font-bold text-foreground">#{rank}</span>
              
              {/* Rank Change Indicator */}
              {rankChange !== null && rankChange !== 0 && (
                <div className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-medium ${
                  rankChange > 0
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-red-500/20 text-red-400'
                }`}>
                  {rankChange > 0 ? (
                    <>
                      <TrendingUp className="h-3.5 w-3.5" />
                      +{rankChange}
                    </>
                  ) : (
                    <>
                      <TrendingDown className="h-3.5 w-3.5" />
                      {rankChange}
                    </>
                  )}
                </div>
              )}

              {rankChange === 0 && (
                <div className="flex items-center gap-1 rounded-full bg-foreground-muted/20 px-2 py-0.5 text-sm font-medium text-foreground-muted">
                  <Minus className="h-3.5 w-3.5" />
                  Same
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Badge */}
        {badge && (
          <div className={`rounded-full px-4 py-2 text-sm font-medium ${badge.color}`}>
            {badge.text}
          </div>
        )}
      </div>
    </div>
  )
}
