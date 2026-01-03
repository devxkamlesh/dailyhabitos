'use client'

import { X, Zap, Flame, Star, Trophy, Target, Calendar, Crown } from 'lucide-react'
import type { FriendComparison } from '@/lib/hooks/use-social-leaderboard'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { motion, AnimatePresence } from 'framer-motion'
import NumberFlow from '@number-flow/react'

interface FriendCompareModalProps {
  comparison: FriendComparison
  loading: boolean
  onClose: () => void
}

export function FriendCompareModal({ comparison, loading, onClose }: FriendCompareModalProps) {
  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="rounded-xl bg-card p-8"
        >
          <LoadingSpinner />
        </motion.div>
      </div>
    )
  }

  const { user, friend, comparison: stats } = comparison

  const getDiffDisplay = (diff: number) => {
    if (diff === 0) return <span className="text-foreground-muted">Tie</span>
    if (diff > 0) return <span className="text-green-500">+{diff.toLocaleString()}</span>
    return <span className="text-red-400">{diff.toLocaleString()}</span>
  }

  const statRows = [
    {
      label: 'Total XP',
      icon: <Zap className="h-4 w-4 text-primary" />,
      userValue: user.total_xp,
      friendValue: friend.total_xp,
      diff: stats.xp_diff,
    },
    {
      label: 'Level',
      icon: <Star className="h-4 w-4 text-purple-400" />,
      userValue: user.level,
      friendValue: friend.level,
      diff: stats.level_diff,
    },
    {
      label: 'Current Streak',
      icon: <Flame className="h-4 w-4 text-orange-400" />,
      userValue: user.current_streak,
      friendValue: friend.current_streak,
      diff: stats.streak_diff,
    },
    {
      label: 'Longest Streak',
      icon: <Trophy className="h-4 w-4 text-yellow-500" />,
      userValue: user.longest_streak,
      friendValue: friend.longest_streak,
      diff: user.longest_streak - friend.longest_streak,
    },
    {
      label: 'Completions',
      icon: <Target className="h-4 w-4 text-green-500" />,
      userValue: user.total_completions,
      friendValue: friend.total_completions,
      diff: user.total_completions - friend.total_completions,
    },
    {
      label: 'Perfect Days',
      icon: <Calendar className="h-4 w-4 text-blue-500" />,
      userValue: user.perfect_days,
      friendValue: friend.perfect_days,
      diff: user.perfect_days - friend.perfect_days,
    },
  ]

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="relative w-full max-w-lg rounded-xl border border-border bg-card shadow-2xl"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-lg p-1 text-foreground-muted transition-colors hover:bg-background hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Header */}
          <div className="border-b border-border p-6">
            <h2 className="text-xl font-bold text-foreground">Stats Comparison</h2>
            <p className="text-sm text-foreground-muted">See how you stack up</p>
          </div>

          {/* Avatars Row */}
          <div className="flex items-center justify-around border-b border-border p-6">
            {/* User */}
            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="flex flex-col items-center"
            >
              <div className={`relative h-16 w-16 overflow-hidden rounded-full border-2 ${stats.winner === 'user' ? 'border-green-500 shadow-lg shadow-green-500/30' : 'border-border'}`}>
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt="You" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-primary/20 text-xl font-bold text-primary">
                    {(user.display_name || 'Y')[0].toUpperCase()}
                  </div>
                )}
                {stats.winner === 'user' && (
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-green-500 shadow-lg"
                  >
                    <Crown className="h-3.5 w-3.5 text-white" />
                  </motion.div>
                )}
              </div>
              <p className="mt-2 font-medium text-foreground">You</p>
              {stats.winner === 'user' && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="mt-1 rounded-full bg-green-500/20 px-2 py-0.5 text-xs font-medium text-green-500"
                >
                  Winner
                </motion.span>
              )}
            </motion.div>

            {/* VS */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2 }}
              className="text-2xl font-bold text-foreground-muted"
            >
              VS
            </motion.div>

            {/* Friend */}
            <motion.div
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="flex flex-col items-center"
            >
              <div className={`relative h-16 w-16 overflow-hidden rounded-full border-2 ${stats.winner === 'friend' ? 'border-green-500 shadow-lg shadow-green-500/30' : 'border-border'}`}>
                {friend.avatar_url ? (
                  <img src={friend.avatar_url} alt={friend.display_name || 'Friend'} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-primary/20 text-xl font-bold text-primary">
                    {(friend.display_name || 'F')[0].toUpperCase()}
                  </div>
                )}
                {stats.winner === 'friend' && (
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-green-500 shadow-lg"
                  >
                    <Crown className="h-3.5 w-3.5 text-white" />
                  </motion.div>
                )}
              </div>
              <p className="mt-2 font-medium text-foreground">{friend.display_name || 'Friend'}</p>
              {stats.winner === 'friend' && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="mt-1 rounded-full bg-green-500/20 px-2 py-0.5 text-xs font-medium text-green-500"
                >
                  Winner
                </motion.span>
              )}
            </motion.div>
          </div>

          {/* Stats Table */}
          <div className="p-6">
            <div className="space-y-3">
              {statRows.map((row, index) => {
                const userWins = row.diff > 0
                const friendWins = row.diff < 0
                const tie = row.diff === 0

                return (
                  <motion.div
                    key={row.label}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + index * 0.05 }}
                    className="grid grid-cols-5 items-center gap-2 rounded-lg bg-background/50 p-2 text-sm"
                  >
                    {/* User Value */}
                    <div className={`text-right font-semibold ${userWins ? 'text-green-500' : tie ? 'text-foreground' : 'text-foreground-muted'}`}>
                      <NumberFlow value={row.userValue} />
                    </div>

                    {/* Label */}
                    <div className="col-span-3 flex items-center justify-center gap-2">
                      {row.icon}
                      <span className="text-foreground-muted">{row.label}</span>
                    </div>

                    {/* Friend Value */}
                    <div className={`text-left font-semibold ${friendWins ? 'text-green-500' : tie ? 'text-foreground' : 'text-foreground-muted'}`}>
                      <NumberFlow value={row.friendValue} />
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-border p-4">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onClose}
              className="w-full rounded-lg bg-primary py-2.5 font-medium text-white transition-colors hover:bg-primary/90"
            >
              Close
            </motion.button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
