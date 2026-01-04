'use client'

import { Flame, Star, GitCompare, Sparkles } from 'lucide-react'
import type { FriendHighlight } from '@/lib/hooks/use-social-leaderboard'
import { motion } from 'framer-motion'
import NumberFlow from '@number-flow/react'

interface StreakChampionCardProps {
  champion: FriendHighlight | null
  onCompare: (friendId: string) => void
}

export function StreakChampionCard({ champion, onCompare }: StreakChampionCardProps) {
  if (!champion) {
    return (
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2 text-foreground-muted">
          <Flame className="h-5 w-5" />
          <span className="font-medium">Streak Champion</span>
        </div>
        <p className="mt-4 text-center text-sm text-foreground-muted">
          No streaks yet
        </p>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="group relative overflow-hidden rounded-xl border border-orange-500/30 bg-gradient-to-br from-orange-500/10 to-card p-6 transition-all hover:border-orange-500/50 hover:shadow-xl hover:shadow-orange-500/10"
    >
      {/* Animated background sparkles */}
      <motion.div
        className="absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100"
        initial={false}
      >
        <Sparkles className="absolute right-4 top-4 h-6 w-6 text-orange-500/30" />
        <Sparkles className="absolute left-4 bottom-4 h-4 w-4 text-orange-500/20" />
      </motion.div>

      {/* Header */}
      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-2 text-orange-500">
          <Flame className="h-5 w-5" />
          <span className="font-medium">Streak Champion</span>
        </div>
        <span className="rounded-full bg-orange-500/20 px-2 py-0.5 text-xs font-medium text-orange-500">
          Longest Streak
        </span>
      </div>

      {/* Champion Info */}
      <div className="relative mt-4 flex items-center gap-4">
        <motion.div
          whileHover={{ scale: 1.1, rotate: -5 }}
          className="h-14 w-14 overflow-hidden rounded-full border-2 border-orange-500/50 bg-background shadow-lg"
        >
          {champion.avatar_url ? (
            <img
              src={champion.avatar_url}
              alt={champion.display_name || 'Champion'}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-orange-500/20 text-xl font-bold text-orange-500">
              {(champion.display_name || 'C')[0].toUpperCase()}
            </div>
          )}
        </motion.div>

        <div className="flex-1">
          <p className="font-semibold text-foreground">
            {champion.display_name || 'Anonymous'}
          </p>
          <div className="flex items-center gap-2 text-sm text-foreground-muted">
            <span className="flex items-center gap-1 text-orange-400">
              <Flame className="h-3.5 w-3.5" />
              <NumberFlow value={champion.current_streak} /> day streak
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 text-purple-400" />
              Level <NumberFlow value={champion.level} />
            </span>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onCompare(champion.user_id)}
          className="flex items-center gap-1.5 rounded-lg bg-orange-500/20 px-3 py-2 text-sm font-medium text-orange-500 transition-colors hover:bg-orange-500/30"
        >
          <GitCompare className="h-4 w-4" />
          Compare
        </motion.button>
      </div>
    </motion.div>
  )
}
