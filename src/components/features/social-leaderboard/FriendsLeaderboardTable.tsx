'use client'

import { Flame, Star, Zap, GitCompare, Circle, Trophy, Medal, Award } from 'lucide-react'
import type { SocialLeaderboardEntry } from '@/lib/hooks/use-social-leaderboard'
import { motion } from 'framer-motion'

interface FriendsLeaderboardTableProps {
  entries: SocialLeaderboardEntry[]
  onCompare: (friendId: string) => void
}

export function FriendsLeaderboardTable({ entries, onCompare }: FriendsLeaderboardTableProps) {
  const getRankStyle = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50'
      case 2:
        return 'bg-gray-400/20 text-gray-400 border-gray-400/50'
      case 3:
        return 'bg-amber-600/20 text-amber-600 border-amber-600/50'
      default:
        return 'bg-background text-foreground-muted border-border'
    }
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="h-3.5 w-3.5" />
      case 2:
        return <Medal className="h-3.5 w-3.5" />
      case 3:
        return <Award className="h-3.5 w-3.5" />
      default:
        return null
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {/* Header */}
      <div className="grid grid-cols-12 gap-4 border-b border-border bg-background/50 px-4 py-3 text-sm font-medium text-foreground-muted">
        <div className="col-span-1">Rank</div>
        <div className="col-span-4">Friend</div>
        <div className="col-span-2 text-center">Level</div>
        <div className="col-span-2 text-center">Streak</div>
        <div className="col-span-2 text-center">This Week</div>
        <div className="col-span-1"></div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-border">
        {entries.map((entry, index) => (
          <motion.div
            key={entry.user_id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className="grid grid-cols-12 gap-4 px-4 py-3 transition-all hover:bg-background/50 hover:scale-[1.01]"
          >
            {/* Rank */}
            <div className="col-span-1 flex items-center">
              <span className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold ${getRankStyle(entry.rank)}`}>
                {getRankIcon(entry.rank) || entry.rank}
              </span>
            </div>

            {/* Friend */}
            <div className="col-span-4 flex items-center gap-3">
              <div className="relative">
                <div className="h-10 w-10 overflow-hidden rounded-full border-2 border-border bg-background transition-transform hover:scale-110">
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
                {/* Activity indicator */}
                {entry.is_active_today && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -bottom-0.5 -right-0.5"
                  >
                    <Circle className="h-3.5 w-3.5 fill-green-500 text-green-500 drop-shadow-lg" />
                  </motion.div>
                )}
              </div>
              <div>
                <span className="text-sm font-medium text-foreground">
                  {entry.display_name || 'Anonymous'}
                </span>
                {entry.is_active_today && (
                  <p className="text-xs font-medium text-green-500">Active today</p>
                )}
              </div>
            </div>

            {/* Level */}
            <div className="col-span-2 flex items-center justify-center">
              <div className="flex items-center gap-1.5 rounded-full bg-purple-500/10 px-3 py-1 text-purple-400">
                <Star className="h-4 w-4" />
                <span className="text-sm font-semibold">{entry.level}</span>
              </div>
            </div>

            {/* Streak */}
            <div className="col-span-2 flex items-center justify-center">
              <div className="flex items-center gap-1.5 rounded-full bg-orange-500/10 px-3 py-1 text-orange-400">
                <Flame className="h-4 w-4" />
                <span className="text-sm font-semibold">{entry.current_streak}</span>
              </div>
            </div>

            {/* XP This Week */}
            <div className="col-span-2 flex items-center justify-center">
              <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-primary">
                <Zap className="h-4 w-4" />
                <span className="text-sm font-semibold">+{entry.xp_this_week}</span>
              </div>
            </div>

            {/* Compare Button */}
            <div className="col-span-1 flex items-center justify-end">
              <button
                onClick={() => onCompare(entry.user_id)}
                className="rounded-lg p-2 text-foreground-muted transition-all hover:bg-primary/10 hover:text-primary hover:scale-110"
                title="Compare stats"
              >
                <GitCompare className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
