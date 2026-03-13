'use client'

import { motion } from 'framer-motion'

export function FocusPageSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Timer Section (2 columns) */}
      <div className="lg:col-span-2 space-y-6">
        {/* Timer Card Skeleton */}
        <motion.div
          className="rounded-2xl border border-border bg-gradient-to-br from-accent-purple/10 via-card to-card p-8"
          initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.3 }}
        >
          <div className="flex flex-col items-center space-y-6">
            {/* Timer Circle */}
            <div className="h-72 w-72 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            
            {/* Controls */}
            <div className="flex gap-3">
              <div className="h-12 w-32 rounded-xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              <div className="h-12 w-12 rounded-xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            </div>
            
            {/* Quick Duration Selector */}
            <div className="flex gap-2">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="h-10 w-20 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer"
                />
              ))}
            </div>
          </div>
        </motion.div>

        {/* Stats Grid Skeleton */}
        <motion.div
          className="grid grid-cols-2 md:grid-cols-4 gap-4"
          initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl border border-border bg-card"
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="h-6 w-6 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="h-4 w-16 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              </div>
              <div className="h-7 w-12 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            </div>
          ))}
        </motion.div>
      </div>

      {/* Sidebar (1 column) */}
      <div className="space-y-6">
        {/* Habits Sidebar Skeleton */}
        <motion.div
          className="rounded-2xl border border-border bg-card p-5"
          initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <div className="h-6 w-32 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-4" />
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-3 rounded-lg border border-border"
              >
                <div className="h-8 w-8 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-24 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                  <div className="h-3 w-16 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Recent Sessions Skeleton */}
        <motion.div
          className="rounded-2xl border border-border bg-card p-5"
          initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.3, delay: 0.3 }}
        >
          <div className="h-6 w-32 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-4" />
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="p-3 rounded-lg border border-border"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="h-4 w-20 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                  <div className="h-4 w-16 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                </div>
                <div className="h-3 w-24 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              </div>
            ))}
          </div>
        </motion.div>
      </div>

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
