'use client'

import { motion } from 'framer-motion'

export function LeaderboardPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <motion.div
        className="flex items-center justify-between"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3 }}
      >
        <div className="space-y-2">
          <div className="h-8 w-40 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          <div className="h-4 w-56 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        </div>
        <div className="h-10 w-32 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
      </motion.div>

      {/* Your Rank Card Skeleton */}
      <motion.div
        className="rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-primary/10 via-card to-card p-6"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-32 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            <div className="h-4 w-48 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          </div>
          <div className="text-right space-y-2">
            <div className="h-8 w-16 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer ml-auto" />
            <div className="h-4 w-20 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer ml-auto" />
          </div>
        </div>
      </motion.div>

      {/* Top 3 Podium Skeleton */}
      <motion.div
        className="grid grid-cols-3 gap-4"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.2 }}
      >
        {/* 2nd Place */}
        <div className="rounded-2xl border border-border bg-card p-4 flex flex-col items-center">
          <div className="h-6 w-6 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-3" />
          <div className="h-16 w-16 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-3" />
          <div className="h-4 w-24 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-2" />
          <div className="h-6 w-16 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        </div>

        {/* 1st Place */}
        <div className="rounded-2xl border-2 border-accent-warning/30 bg-gradient-to-br from-accent-warning/10 via-card to-card p-4 flex flex-col items-center -mt-4">
          <div className="h-8 w-8 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-3" />
          <div className="h-20 w-20 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-3" />
          <div className="h-5 w-28 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-2" />
          <div className="h-7 w-20 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        </div>

        {/* 3rd Place */}
        <div className="rounded-2xl border border-border bg-card p-4 flex flex-col items-center">
          <div className="h-6 w-6 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-3" />
          <div className="h-16 w-16 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-3" />
          <div className="h-4 w-24 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-2" />
          <div className="h-6 w-16 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        </div>
      </motion.div>

      {/* Leaderboard List Skeleton */}
      <motion.div
        className="space-y-2"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.3 }}
      >
        {[...Array(10)].map((_, i) => (
          <div
            key={i}
            className="p-4 rounded-xl border border-border bg-card flex items-center gap-4"
          >
            <div className="h-8 w-8 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            <div className="h-12 w-12 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-32 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              <div className="h-3 w-24 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            </div>
            <div className="text-right space-y-2">
              <div className="h-5 w-16 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer ml-auto" />
              <div className="h-4 w-12 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer ml-auto" />
            </div>
          </div>
        ))}
      </motion.div>

      <style jsx global>{`
        @keyframes shimmer {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }
        .animate-shimmer {
          animation: shimmer 2s infinite linear;
        }
      `}</style>
    </div>
  )
}
