'use client'

import { useSocialLeaderboard } from '@/lib/hooks/use-social-leaderboard'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import {
  FriendsLeaderboardTable,
  WeeklyWinnerCard,
  StreakChampionCard,
  FriendCompareModal,
  ActivityStatusBar,
} from '@/components/features/social-leaderboard'
import { RefreshCw, Users } from 'lucide-react'
import { motion } from 'framer-motion'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20, filter: 'blur(8px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      type: 'spring' as const,
      stiffness: 100,
      damping: 15,
    },
  },
}

export default function SocialLeaderboardPage() {
  const {
    leaderboard,
    weeklyWinner,
    streakChampion,
    userRank,
    totalFriends,
    activeToday,
    comparison,
    comparingWith,
    loading,
    error,
    loadingComparison,
    compareFriend,
    clearComparison,
    refresh,
  } = useSocialLeaderboard()

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  const hasFriends = leaderboard.length > 0

  return (
    <motion.div
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Friends Leaderboard</h1>
          <p className="text-foreground-muted">
            Compete with your friends • {totalFriends} friend{totalFriends !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={refresh}
          className="flex items-center gap-2 rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/20"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </motion.div>

      {error && (
        <motion.div
          variants={itemVariants}
          className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-red-400"
        >
          {error}
        </motion.div>
      )}

      {hasFriends ? (
        <>
          {/* Activity Status */}
          <motion.div variants={itemVariants}>
            <ActivityStatusBar
              activeToday={activeToday}
              totalFriends={totalFriends + 1}
              userRank={userRank}
            />
          </motion.div>

          {/* Highlights Row */}
          <motion.div variants={itemVariants} className="grid gap-4 md:grid-cols-2">
            <WeeklyWinnerCard winner={weeklyWinner} onCompare={compareFriend} />
            <StreakChampionCard champion={streakChampion} onCompare={compareFriend} />
          </motion.div>

          {/* Friends Leaderboard */}
          <motion.div variants={itemVariants}>
            <FriendsLeaderboardTable entries={leaderboard} onCompare={compareFriend} />
          </motion.div>
        </>
      ) : (
        <motion.div
          variants={itemVariants}
          className="flex flex-col items-center justify-center rounded-xl border border-border bg-card p-12 text-center"
        >
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Users className="h-8 w-8 text-primary" />
          </div>
          <h3 className="mb-2 text-lg font-semibold text-foreground">No Friends Yet</h3>
          <p className="mb-6 max-w-md text-sm text-foreground-muted">
            Add friends to compete on the leaderboard, compare stats, and motivate each other to
            build better habits!
          </p>
          <a
            href="/friends"
            className="rounded-lg bg-primary px-6 py-2.5 font-medium text-white transition-colors hover:bg-primary/90"
          >
            Add Friends
          </a>
        </motion.div>
      )}

      {/* Comparison Modal */}
      {comparison && comparingWith && (
        <FriendCompareModal
          comparison={comparison}
          loading={loadingComparison}
          onClose={clearComparison}
        />
      )}
    </motion.div>
  )
}
