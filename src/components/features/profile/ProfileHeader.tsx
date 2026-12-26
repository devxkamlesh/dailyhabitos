'use client'

import { CalendarCheck, CheckCheck, Flame, Pencil, Trophy } from 'lucide-react'
import { Fact, FACTS } from '@/components/shared/Fact'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { MAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import { fullDays, isDone } from '@/lib/habits/rules'
import { cityOf } from '@/lib/time-zones'
import type { AuthUser } from '@/types/api'

/** Who this is, and the four numbers that say how it is going. */
export function ProfileHeader({ user, onEdit }: { user: AuthUser; onEdit: () => void }) {
  const { habits, today, streak } = useHabits()
  // In the person's own zone, so the server and the browser write the same month.
  const joined = new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: user.timeZone })
  const ticks = habits.reduce((sum, habit) => sum + [...habit.amounts.keys()].filter((day) => isDone(habit, day)).length, 0)
  const days = (count: number) => (count === 1 ? 'day' : 'days')

  return (
    <section aria-label="You" className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-col items-center gap-5 bg-gradient-to-br from-primary/10 via-transparent to-accent-purple/10 p-6 text-center sm:flex-row sm:p-8 sm:text-left">
        <UserAvatar userId={user.id} avatar={user.avatar} size={104} className="shrink-0 ring-4 ring-card" />
        <div className="min-w-0 max-w-full flex-1">
          <h1 className="text-2xl font-bold text-foreground [overflow-wrap:anywhere] sm:text-3xl">{user.fullName}</h1>
          <p className="mt-1 text-sm text-foreground-muted">{cityOf(user.timeZone)} time. With Habitos since {joined}.</p>
        </div>
        <button type="button" onClick={onEdit} className={`${MAIN_BUTTON} shrink-0`}><Pencil size={16} aria-hidden /> Edit profile</button>
      </div>
      <ul className={`${FACTS} border-t border-border`}>
        <Fact icon={Flame} color="text-accent-warning" label="Streak" value={streak.current} unit={days(streak.current)} />
        <Fact icon={Trophy} color="text-accent-purple" label="Longest streak" value={streak.longest} unit={days(streak.longest)} />
        <Fact icon={CalendarCheck} color="text-accent-success" label="Full days" value={fullDays(habits, today)} unit="in all" />
        <Fact icon={CheckCheck} color="text-primary" label="Ticks" value={ticks} unit="in all" />
      </ul>
    </section>
  )
}
