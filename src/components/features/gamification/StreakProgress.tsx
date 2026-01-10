'use client'

import { useStreaks } from '@/lib/hooks/use-streaks'
import { Flame, Snowflake, Trophy, Calendar, ChevronRight, Gift } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

interface StreakProgressProps {
  compact?: boolean
  showLink?: boolean
  showMilestones?: boolean
}

// Skeleton Loading Component
function StreakProgressSkeleton({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-surface p-3">
        <div className="h-10 w-10 rounded-full bg-background animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <div className="h-8 w-12 rounded bg-background animate-pulse" />
            <div className="h-4 w-20 rounded bg-background animate-pulse" />
          </div>
          <div className="h-1.5 w-full rounded-full bg-background animate-pulse" />
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      {/* Header Skeleton */}
      <div className="mb-4 flex items-center justify-between">
        <div className="h-5 w-32 rounded bg-background animate-pulse" />
        <div className="h-6 w-20 rounded-lg bg-background animate-pulse" />
      </div>

      {/* Stats Grid Skeleton */}
      <div className="mb-4 grid grid-cols-2 gap-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="rounded-xl bg-background/50 p-3 space-y-2">
            <div className="h-4 w-16 rounded bg-background animate-pulse" />
            <div className="h-8 w-12 rounded bg-background animate-pulse" />
            <div className="h-3 w-10 rounded bg-background animate-pulse" />
          </div>
        ))}
      </div>

      {/* Next Milestone Skeleton */}
      <div className="mb-4 rounded-xl border border-border bg-background/50 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="h-4 w-24 rounded bg-background animate-pulse" />
          <div className="h-4 w-16 rounded bg-background animate-pulse" />
        </div>
        <div className="h-2 w-full rounded-full bg-background animate-pulse" />
        <div className="h-3 w-full rounded bg-background animate-pulse" />
      </div>

      {/* Link Skeleton */}
      <div className="h-10 w-full rounded-lg bg-background animate-pulse" />
    </div>
  )
}

export function StreakProgress({ compact = false, showLink = true, showMilestones = false }: StreakProgressProps) {
  const { progress, milestones, loading, claimMilestone } = useStreaks()
  const [claiming, setClaiming] = useState<number | null>(null)

  if (loading || !progress) {
    return <StreakProgressSkeleton compact={compact} />
  }

  const handleClaimMilestone = async (milestone: number) => {
    setClaiming(milestone)
    await claimMilestone(milestone)
    setClaiming(null)
  }

  // Find next unclaimed milestone
  const nextMilestone = milestones.find((m) => !m.claimed && m.milestone > progress.globalStreak)
  const claimableMilestones = milestones.filter(
    (m) => !m.claimed && m.milestone <= progress.globalStreak
  )

  if (compact) {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-surface p-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-red-500">
          <Flame size={20} className="text-white" />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold">{progress.globalStreak}</span>
            <span className="text-xs text-foreground-muted">day streak</span>
          </div>
          {nextMilestone && (
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-background">
              <div
                className="h-full bg-gradient-to-r from-orange-500 to-red-500 transition-all duration-500"
                style={{ width: `${(progress.globalStreak / nextMilestone.milestone) * 100}%` }}
              />
            </div>
          )}
        </div>
        {(progress.streakFreezeCount ?? 0) > 0 && (
          <div className="flex items-center gap-1 rounded-lg bg-blue-500/10 px-2 py-1 text-xs text-blue-400">
            <Snowflake size={12} />
            {progress.streakFreezeCount}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-semibold">
          <Flame size={18} className="text-orange-500" />
          Streak Progress
        </h3>
        {(progress.streakFreezeCount ?? 0) > 0 && (
          <div className="flex items-center gap-1 rounded-lg bg-blue-500/10 px-2 py-1 text-xs text-blue-400">
            <Snowflake size={12} />
            {progress.streakFreezeCount} freezes
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-gradient-to-br from-orange-500/10 to-red-500/10 p-3">
          <div className="flex items-center gap-2">
            <Flame size={16} className="text-orange-500" />
            <span className="text-xs text-foreground-muted">Current</span>
          </div>
          <p className="mt-1 text-2xl font-bold">{progress.globalStreak}</p>
          <p className="text-xs text-foreground-muted">days</p>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-yellow-500/10 to-orange-500/10 p-3">
          <div className="flex items-center gap-2">
            <Trophy size={16} className="text-yellow-500" />
            <span className="text-xs text-foreground-muted">Longest</span>
          </div>
          <p className="mt-1 text-2xl font-bold">{progress.longestStreak}</p>
          <p className="text-xs text-foreground-muted">days</p>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-purple-500/10 to-pink-500/10 p-3">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-purple-500" />
            <span className="text-xs text-foreground-muted">Perfect Days</span>
          </div>
          <p className="mt-1 text-2xl font-bold">{progress.perfectDays}</p>
          <p className="text-xs text-foreground-muted">total</p>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-green-500/10 to-emerald-500/10 p-3">
          <div className="flex items-center gap-2">
            <Flame size={16} className="text-green-500" />
            <span className="text-xs text-foreground-muted">Perfect Streak</span>
          </div>
          <p className="mt-1 text-2xl font-bold">{progress.perfectDayStreak}</p>
          <p className="text-xs text-foreground-muted">days</p>
        </div>
      </div>

      {/* Next Milestone Progress */}
      {nextMilestone && (
        <div className="mb-4 rounded-xl border border-border bg-background/50 p-3">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-foreground-muted">Next milestone</span>
            <span className="font-medium">{nextMilestone.milestone} days</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-background">
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-red-500 transition-all duration-500"
              style={{ width: `${Math.min(100, (progress.globalStreak / nextMilestone.milestone) * 100)}%` }}
            />
          </div>
          <p className="mt-2 text-center text-xs text-foreground-muted">
            {nextMilestone.milestone - progress.globalStreak} days to go • +{nextMilestone.xp} XP, +{nextMilestone.coins} coins
          </p>
        </div>
      )}

      {/* Claimable Milestones */}
      {claimableMilestones.length > 0 && (
        <div className="mb-4 space-y-2">
          {claimableMilestones.map((m) => (
            <button
              key={m.milestone}
              onClick={() => handleClaimMilestone(m.milestone)}
              disabled={claiming === m.milestone}
              className="flex w-full items-center justify-between rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-3 transition hover:bg-yellow-500/20"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-yellow-500/20 p-2">
                  <Gift size={16} className="text-yellow-500" />
                </div>
                <div className="text-left">
                  <p className="font-medium text-yellow-500">{m.milestone} Day Milestone!</p>
                  <p className="text-xs text-foreground-muted">
                    +{m.xp} XP, +{m.coins} coins
                  </p>
                </div>
              </div>
              <span className="rounded-lg bg-yellow-500 px-3 py-1 text-sm font-medium text-black">
                {claiming === m.milestone ? 'Claiming...' : 'Claim'}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Milestones List */}
      {showMilestones && (
        <div className="mb-4">
          <p className="mb-2 text-sm font-medium text-foreground-muted">Milestones</p>
          <div className="flex flex-wrap gap-2">
            {milestones.map((m) => (
              <div
                key={m.milestone}
                className={`rounded-lg px-3 py-1.5 text-sm ${
                  m.claimed
                    ? 'bg-accent-success/20 text-accent-success'
                    : progress.globalStreak >= m.milestone
                      ? 'bg-yellow-500/20 text-yellow-500'
                      : 'bg-background text-foreground-muted'
                }`}
              >
                {m.milestone}d
              </div>
            ))}
          </div>
        </div>
      )}

      {showLink && (
        <Link
          href="/achievements"
          className="flex items-center justify-center gap-1 rounded-lg bg-orange-500/10 py-2 text-sm font-medium text-orange-500 transition hover:bg-orange-500/20"
        >
          View All Achievements
          <ChevronRight size={16} />
        </Link>
      )}
    </div>
  )
}
