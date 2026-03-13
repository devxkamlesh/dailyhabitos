'use client'

import { motion } from 'framer-motion'

export function AchievementsPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header with Stats Skeleton */}
      <motion.div
        className="rounded-2xl border border-border bg-gradient-to-br from-accent-purple/10 via-card to-card p-6"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3 }}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="h-8 w-48 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          <div className="h-10 w-32 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="text-center">
              <div className="h-8 w-16 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mx-auto mb-2" />
              <div className="h-4 w-24 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mx-auto" />
            </div>
          ))}
        </div>
      </motion.div>

      {/* Filter Tabs Skeleton */}
      <motion.div
        className="flex gap-2 overflow-x-auto pb-2"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="h-10 w-24 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer flex-shrink-0"
          />
        ))}
      </motion.div>

      {/* Achievements Grid Skeleton */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.2 }}
      >
        {[...Array(9)].map((_, i) => (
          <div
            key={i}
            className="p-5 rounded-2xl border border-border bg-card"
          >
            <div className="flex items-start gap-4">
              {/* Badge Icon */}
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer flex-shrink-0" />
              
              {/* Content */}
              <div className="flex-1 space-y-2">
                <div className="h-5 w-32 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="h-4 w-full rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="h-4 w-3/4 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                
                {/* Progress Bar */}
                <div className="pt-2">
                  <div className="h-2 w-full rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                </div>
                
                {/* Reward */}
                <div className="flex gap-2 pt-1">
                  <div className="h-6 w-16 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                  <div className="h-6 w-16 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                </div>
              </div>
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
