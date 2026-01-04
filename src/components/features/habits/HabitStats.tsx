'use client'

import { Flame, Zap, Target, TrendingUp } from 'lucide-react'

interface HabitStatsProps {
  totalHabits: number
  completedToday: number
  currentStreak: number
  totalXpToday: number
  coinsToday?: number
  longestStreak?: number
}

export function HabitStats({
  totalHabits,
  completedToday,
  currentStreak,
  totalXpToday,
  coinsToday = 0,
}: HabitStatsProps) {
  const completionRate = totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {/* Active Habits */}
      <div className="rounded-xl border border-border bg-surface/50 p-4 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/20 p-2">
            <Target size={20} className="text-primary" />
          </div>
          <div>
            <p className="text-2xl font-bold">{totalHabits}</p>
            <p className="text-sm text-foreground-muted">Active Habits</p>
          </div>
        </div>
      </div>

      {/* Today's Progress */}
      <div className="rounded-xl border border-border bg-surface/50 p-4 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-accent-success/20 p-2">
            <TrendingUp size={20} className="text-accent-success" />
          </div>
          <div>
            <p className="text-2xl font-bold">{completionRate}%</p>
            <p className="text-sm text-foreground-muted">Today's Progress</p>
          </div>
        </div>
      </div>

      {/* Day Streak */}
      <div className="rounded-xl border border-border bg-surface/50 p-4 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-orange-500/20 p-2">
            <Flame size={20} className="text-orange-500" />
          </div>
          <div>
            <p className="text-2xl font-bold">{currentStreak}</p>
            <p className="text-sm text-foreground-muted">Day Streak</p>
          </div>
        </div>
      </div>
    </div>
  )
}
