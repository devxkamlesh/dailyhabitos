'use client'

import Link from 'next/link'
import { Trophy, Flame, Star, Zap } from 'lucide-react'
import type { LeaderboardEntry, SortBy } from '@/lib/hooks/use-leaderboard'
import { PlanBadgeIcon, type PlanType } from '@/components/shared/PlanBadge'

interface ExtendedLeaderboardEntry extends LeaderboardEntry {
  plan?: PlanType
  username?: string | null
}

interface LeaderboardPodiumProps {
  entries: ExtendedLeaderboardEntry[]
  sortBy: SortBy
}

export function LeaderboardPodium({ entries, sortBy }: LeaderboardPodiumProps) {
  // Reorder for podium display: 2nd, 1st, 3rd
  const podiumOrder = [entries[1], entries[0], entries[2]].filter(Boolean)

  const getPodiumStyle = (rank: number) => {
    switch (rank) {
      case 1:
        return {
          height: 'h-32',
          bg: 'bg-gradient-to-b from-yellow-500/20 to-yellow-600/10',
          border: 'border-yellow-500/50',
          icon: <Trophy className="h-8 w-8 text-yellow-500" />,
          badge: 'bg-yellow-500 text-black',
        }
      case 2:
        return {
          height: 'h-24',
          bg: 'bg-gradient-to-b from-gray-400/20 to-gray-500/10',
          border: 'border-gray-400/50',
          icon: <Trophy className="h-6 w-6 text-gray-400" />,
          badge: 'bg-gray-400 text-black',
        }
      case 3:
        return {
          height: 'h-20',
          bg: 'bg-gradient-to-b from-amber-600/20 to-amber-700/10',
          border: 'border-amber-600/50',
          icon: <Trophy className="h-5 w-5 text-amber-600" />,
          badge: 'bg-amber-600 text-black',
        }
      default:
        return {
          height: 'h-16',
          bg: 'bg-card',
          border: 'border-border',
          icon: null,
          badge: 'bg-primary text-white',
        }
    }
  }

  const getValueDisplay = (entry: LeaderboardEntry) => {
    switch (sortBy) {
      case 'streak':
        return (
          <div className="flex items-center gap-1 text-orange-400">
            <Flame className="h-4 w-4" />
            <span>{entry.current_streak} days</span>
          </div>
        )
      case 'level':
        return (
          <div className="flex items-center gap-1 text-purple-400">
            <Star className="h-4 w-4" />
            <span>Level {entry.level}</span>
          </div>
        )
      default:
        return (
          <div className="flex items-center gap-1 text-primary">
            <Zap className="h-4 w-4" />
            <span>{entry.total_xp.toLocaleString()} XP</span>
          </div>
        )
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-end justify-center gap-4">
        {podiumOrder.map((entry) => {
          if (!entry) return null
          const style = getPodiumStyle(entry.rank)
          // Use actual username from database, fallback to generated one
          const username = entry.username || entry.display_name?.toLowerCase().replace(/[^a-z0-9]/g, '') || entry.user_id

          return (
            <Link
              key={entry.user_id}
              href={`/u/${encodeURIComponent(username)}`}
              className="flex flex-col items-center cursor-pointer group"
            >
              {/* Avatar */}
              <div className="relative mb-2">
                <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-border bg-background group-hover:border-primary/50 transition-colors">
                  {entry.avatar_url ? (
                    <img
                      src={entry.avatar_url}
                      alt={entry.display_name || 'User'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-primary/20 text-xl font-bold text-primary">
                      {(entry.display_name || 'U')[0].toUpperCase()}
                    </div>
                  )}
                </div>
                {/* Rank Badge */}
                <div className={`absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-xs font-bold ${style.badge}`}>
                  #{entry.rank}
                </div>
              </div>

              {/* Name */}
              <div className="flex items-center gap-1 mb-1">
                <p className="max-w-[100px] truncate text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                  {entry.display_name || 'Anonymous'}
                </p>
                {entry.plan && entry.plan !== 'free' && (
                  <PlanBadgeIcon plan={entry.plan} size={12} />
                )}
              </div>

              {/* Value */}
              <div className="mb-2 text-xs">
                {getValueDisplay(entry)}
              </div>

              {/* Podium */}
              <div
                className={`flex w-24 items-center justify-center rounded-t-lg border-t border-l border-r ${style.height} ${style.bg} ${style.border}`}
              >
                {style.icon}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
