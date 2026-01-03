'use client'

import {
  Target,
  CheckCircle2,
  Flame,
  Trophy,
  Award,
  Calendar,
  TrendingUp,
} from 'lucide-react'

interface ProfileStatsProps {
  stats: {
    total_xp?: number
    coins?: number
    level?: number
    current_streak?: number
    longest_streak?: number
    perfect_days?: number
    total_habits?: number
    total_completions?: number
    badges_earned?: number
  } | null
}

export function ProfileStats({ stats }: ProfileStatsProps) {
  if (!stats) return null

  const statCards = [
    {
      label: 'Total Habits',
      value: stats.total_habits || 0,
      icon: Target,
      color: 'text-blue-500',
      bg: 'bg-blue-500/10',
    },
    {
      label: 'Completions',
      value: (stats.total_completions || 0).toLocaleString(),
      icon: CheckCircle2,
      color: 'text-green-500',
      bg: 'bg-green-500/10',
    },
    {
      label: 'Current Streak',
      value: `${stats.current_streak || 0} days`,
      icon: Flame,
      color: 'text-orange-500',
      bg: 'bg-orange-500/10',
    },
    {
      label: 'Longest Streak',
      value: `${stats.longest_streak || 0} days`,
      icon: Trophy,
      color: 'text-yellow-500',
      bg: 'bg-yellow-500/10',
    },
    {
      label: 'Perfect Days',
      value: stats.perfect_days || 0,
      icon: Calendar,
      color: 'text-purple-500',
      bg: 'bg-purple-500/10',
    },
    {
      label: 'Badges Earned',
      value: stats.badges_earned || 0,
      icon: Award,
      color: 'text-pink-500',
      bg: 'bg-pink-500/10',
    },
    {
      label: 'Level',
      value: stats.level || 1,
      icon: TrendingUp,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
  ]

  return (
    <div className="rounded-2xl border border-border bg-surface p-6">
      <h2 className="mb-4 text-lg font-semibold">Statistics</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-border bg-background p-4 transition hover:border-primary/30"
            >
              <div className="mb-2 flex items-center gap-2">
                <div className={`rounded-lg p-2 ${stat.bg}`}>
                  <Icon size={18} className={stat.color} />
                </div>
                <span className="text-sm text-foreground-muted">{stat.label}</span>
              </div>
              <p className="text-2xl font-bold">{stat.value}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
