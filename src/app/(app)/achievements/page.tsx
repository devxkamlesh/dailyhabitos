'use client'

import { Award, Lock } from 'lucide-react'
import { useHabits } from '@/components/providers/HabitsProvider'
import { STREAK_BADGES } from '@/lib/badges'
import { longDay } from '@/lib/habits/words'

export default function BadgesPage() {
  const { streak, badges: earned } = useHabits()
  const badges = STREAK_BADGES.map((badge) => ({ ...badge, earned: earned.has(badge.days) }))
  const { current, longest } = streak

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Badges</h1>
        <p className="text-sm text-foreground-muted">
          {badges.filter((b) => b.earned).length} of {badges.length} earned. Your longest streak is {longest}{' '}
          {longest === 1 ? 'day' : 'days'}.
        </p>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {badges.map((badge) => (
          <li
            key={badge.days}
            className={`rounded-2xl border p-5 ${
              badge.earned ? 'border-accent-success/40 bg-accent-success/5' : 'border-border bg-card'
            }`}
          >
            {badge.earned ? (
              <Award className="h-8 w-8 text-accent-success" aria-hidden />
            ) : (
              <Lock className="h-8 w-8 text-foreground-muted" aria-hidden />
            )}
            <h2 className="mt-3 font-semibold text-foreground">{badge.name}</h2>
            <p className="text-sm text-foreground-muted">
              {badge.earned ? `${badge.days} days in a row, on ${longDay(earned.get(badge.days)!)}` : `${badge.days} days in a row. You are at ${current}.`}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
