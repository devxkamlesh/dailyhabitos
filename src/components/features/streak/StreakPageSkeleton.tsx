'use client'

import { motion } from 'framer-motion'

export function StreakPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Hero Card Skeleton */}
      <motion.div
        className="rounded-2xl border border-border bg-gradient-to-br from-accent-warning/10 via-card to-card p-8"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3 }}
      >
        <div className="flex flex-col md:flex-row items-center gap-8">
          {/* Icon */}
          <div className="h-24 w-24 rounded-2xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          
          {/* Content */}
          <div className="flex-1 text-center md:text-left space-y-4">
            <div className="h-8 w-48 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mx-auto md:mx-0" />
            <div className="h-12 w-32 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mx-auto md:mx-0" />
            
            {/* Week View */}
            <div className="flex gap-2 justify-center md:justify-start mt-4">
              {[...Array(7)].map((_, i) => (
                <div
                  key={i}
                  className="h-10 w-10 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer"
                />
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((index) => (
          <motion.div
            key={index}
            className="p-5 bg-card rounded-2xl border border-border"
            initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.3, delay: index * 0.1 + 0.1 }}
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              <div className="h-4 w-20 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
            </div>
            <div className="h-8 w-16 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          </motion.div>
        ))}
      </div>

      {/* Milestones Grid Skeleton */}
      <motion.div
        className="space-y-4"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.5 }}
      >
        <div className="h-7 w-40 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="p-5 bg-card rounded-2xl border border-border"
            >
              <div className="flex items-start gap-4">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="flex-1 space-y-2">
                  <div className="h-5 w-32 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                  <div className="h-4 w-24 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                  <div className="h-8 w-full rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mt-3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Tips Section Skeleton */}
      <motion.div
        className="rounded-2xl border border-border bg-card p-6"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.6 }}
      >
        <div className="h-6 w-32 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mb-4" />
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="h-5 w-5 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer mt-0.5" />
              <div className="flex-1 h-4 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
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
