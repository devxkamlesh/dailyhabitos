'use client'

import { useLevel } from '@/lib/hooks/use-levels'
import { Zap, ChevronRight } from 'lucide-react'
import Link from 'next/link'

interface LevelProgressProps {
  compact?: boolean
  showLink?: boolean
}

export function LevelProgress({ compact = false, showLink = true }: LevelProgressProps) {
  const { progress, loading } = useLevel()

  if (loading || !progress) {
    return (
      <div className={`animate-pulse rounded-xl bg-surface ${compact ? 'p-3' : 'p-4'}`}>
        <div className="h-4 w-20 rounded bg-background" />
        <div className="mt-2 h-2 rounded-full bg-background" />
      </div>
    )
  }

  if (compact) {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-surface p-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-purple-500 text-sm font-bold text-white">
          {progress.level}
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{progress.title}</span>
            <span className="text-xs text-foreground-muted">{progress.progress}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-background">
            <div
              className="h-full bg-gradient-to-r from-primary to-purple-500 transition-all duration-500"
              style={{ width: `${progress.progress}%` }}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary to-purple-500 text-lg font-bold text-white shadow-lg shadow-primary/30">
            {progress.level}
          </div>
          <div>
            <p className="font-semibold">{progress.title}</p>
            <p className="text-sm text-foreground-muted">Level {progress.level}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-sm text-primary">
          <Zap size={14} />
          {progress.totalXp.toLocaleString()} XP
        </div>
      </div>

      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-foreground-muted">Progress to Level {progress.level + 1}</span>
        <span className="font-medium">
          {progress.currentXp.toLocaleString()} / {progress.nextLevelXp.toLocaleString()}
        </span>
      </div>

      <div className="h-3 overflow-hidden rounded-full bg-background">
        <div
          className="h-full bg-gradient-to-r from-primary to-purple-500 transition-all duration-500"
          style={{ width: `${progress.progress}%` }}
        />
      </div>

      <p className="mt-2 text-center text-xs text-foreground-muted">
        {(progress.nextLevelXp - progress.currentXp).toLocaleString()} XP to next level
      </p>

      {showLink && (
        <Link
          href="/achievements"
          className="mt-4 flex items-center justify-center gap-1 rounded-lg bg-primary/10 py-2 text-sm font-medium text-primary transition hover:bg-primary/20"
        >
          View Achievements
          <ChevronRight size={16} />
        </Link>
      )}
    </div>
  )
}
