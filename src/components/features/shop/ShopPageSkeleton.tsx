'use client'

import { motion } from 'framer-motion'

export function ShopPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header with Balance Skeleton */}
      <motion.div
        className="flex items-center justify-between"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3 }}
      >
        <div className="space-y-2">
          <div className="h-8 w-32 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          <div className="h-4 w-56 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        </div>
        <div className="h-10 w-32 rounded-xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
      </motion.div>

      {/* Icon Packs Section Skeleton */}
      <motion.div
        className="space-y-4"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          <div className="h-6 w-32 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="p-6 rounded-2xl border border-border bg-card"
            >
              {/* Preview Icons */}
              <div className="grid grid-cols-4 gap-2 mb-4">
                {[...Array(8)].map((_, j) => (
                  <div
                    key={j}
                    className="h-10 w-10 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer"
                  />
                ))}
              </div>

              {/* Title & Description */}
              <div className="space-y-2 mb-4">
                <div className="h-5 w-32 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="h-4 w-full rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="h-4 w-3/4 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              </div>

              {/* Price & Button */}
              <div className="flex items-center justify-between pt-4 border-t border-border">
                <div className="h-6 w-20 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="h-10 w-24 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Owned Packs Section Skeleton */}
      <motion.div
        className="space-y-4"
        initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, delay: 0.2 }}
      >
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
          <div className="h-6 w-40 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="p-6 rounded-2xl border-2 border-accent-success/30 bg-accent-success/5"
            >
              <div className="grid grid-cols-4 gap-2 mb-4">
                {[...Array(8)].map((_, j) => (
                  <div
                    key={j}
                    className="h-10 w-10 rounded-lg bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer"
                  />
                ))}
              </div>
              <div className="space-y-2">
                <div className="h-5 w-32 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="h-4 w-24 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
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
