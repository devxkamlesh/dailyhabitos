'use client'

import { motion } from 'framer-motion'

export function HabitsPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header with Stats Skeleton */}
      <motion.div
        className="flex items-center justify-between"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3 }}
      >
        <div className="space-y-2">
          <div className="h-8 w-32 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          <div className="h-4 w-48 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        </div>
        <div className="h-10 w-32 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
      </motion.div>

      {/* Quick Stats Skeleton */}
      <motion.div
        className="grid grid-cols-2 md:grid-cols-3 gap-4"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        {[...Array(3)].map((_, i) => (
          <div key={i} className="p-4 rounded-2xl border border-border bg-card">
            <div className="flex items-center gap-2 mb-2">
              <div className="h-5 w-5 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              <div className="h-4 w-20 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            </div>
            <div className="h-7 w-12 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          </div>
        ))}
      </motion.div>

      {/* Filter Tabs Skeleton */}
      <motion.div
        className="flex gap-2 overflow-x-auto pb-2"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.2 }}
      >
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="h-10 w-24 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer flex-shrink-0"
          />
        ))}
      </motion.div>

      {/* Habits List Skeleton */}
      <motion.div
        className="space-y-3"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.3 }}
      >
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="p-5 rounded-2xl border border-border bg-card"
          >
            <div className="flex items-start gap-4">
              {/* Icon */}
              <div className="h-12 w-12 rounded-xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer flex-shrink-0" />
              
              {/* Content */}
              <div className="flex-1 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-2 flex-1">
                    <div className="h-5 w-40 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                    <div className="h-4 w-64 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                </div>
                
                {/* Tags & Stats */}
                <div className="flex items-center gap-3">
                  <div className="h-6 w-16 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                  <div className="h-6 w-20 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                  <div className="h-6 w-24 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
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
