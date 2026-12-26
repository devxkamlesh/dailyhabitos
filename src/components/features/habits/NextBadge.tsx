'use client'

import { useHabits } from '@/components/providers/HabitsProvider'
import { STREAK_BADGES } from '@/lib/badges'
import { plural } from '@/lib/habits/words'

/** How far the streak is on its way to the first badge that is not earned yet. Nothing when all are earned. */
export function NextBadge() {
  const { streak: { current }, badges } = useHabits()
  const next = STREAK_BADGES.find((b) => !badges.has(b.days))
  if (!next) return null
  const reached = Math.min(current, next.days)
  return (
    <div>
      <p className="mb-2 flex justify-between gap-3 text-xs text-foreground-muted"><span>{plural(next.days - reached, 'more day')} to {next.name}</span> <span className="whitespace-nowrap tabular-nums">{reached} of {next.days}</span></p>
      <div role="progressbar" aria-label={`To the ${next.name} badge`} aria-valuemin={0} aria-valuemax={next.days} aria-valuenow={reached} className="h-2 overflow-hidden rounded-full bg-foreground/10">
        <i className="block h-full rounded-full bg-accent-warning transition-[width] duration-500" style={{ width: `${(reached / next.days) * 100}%` }} />
      </div>
    </div>
  )
}
