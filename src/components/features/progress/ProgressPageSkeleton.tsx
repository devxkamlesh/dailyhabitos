'use client'

import { motion } from 'framer-motion'

export function ProgressPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Hero Level Card Skeleton */}
      <motion.div
        className="rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-8"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3 }}
      >
        <div className="flex items-center gap-6">
          <div className="h-20 w-20 rounded-2xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          <div className="flex-1 space-y-3">
            <div className="h-8 w-48 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            <div className="h-4 w-32 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            <div className="h-3 w-full max-w-md rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          </div>
        </div>
      </motion.div>

      {/* Stats Grid Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((index) => (
          <motion.div
            key={index}
            className="p-5 bg-card rounded-2xl border border-border"
            initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.3, delay: index * 0.1 + 0.1 }}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              <div className="h-4 w-24 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            </div>
            <div className="h-8 w-20 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          </motion.div>
        ))}
      </div>

      {/* Claimable Rewards Alert Skeleton */}
      <motion.div
        className="rounded-xl border border-accent-success/30 bg-accent-success/5 p-4"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.4 }}
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-48 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            <div className="h-4 w-64 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          </div>
        </div>
      </motion.div>

      {/* Recent Badges Skeleton */}
      <motion.div
        className="space-y-4"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.5 }}
      >
        <div className="h-7 w-40 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="p-4 bg-card rounded-xl border border-border flex flex-col items-center"
            >
              <div className="h-14 w-14 rounded-xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-3" />
              <div className="h-4 w-20 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-1" />
              <div className="h-3 w-16 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            </div>
          ))}
        </div>
      </motion.div>

      {/* Level Rewards Skeleton */}
      <motion.div
        className="space-y-4"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.6 }}
      >
        <div className="h-7 w-40 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="p-5 bg-card rounded-2xl border border-border"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="h-5 w-20 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-full rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="h-4 w-3/4 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* XP Guide Skeleton */}
      <motion.div
        className="space-y-4"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.7 }}
      >
        <div className="h-7 w-40 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="p-4 bg-card rounded-xl border border-border"
            >
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-full rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                  <div className="h-3 w-16 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                </div>
              </div>
            </div>
          ))}
        </div>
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
