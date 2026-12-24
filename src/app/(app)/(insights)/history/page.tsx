'use client'

import { Check, CheckCircle2, Flame, TrendingUp, Trophy } from 'lucide-react'
import Link from 'next/link'
import { HabitIcon } from '@/components/features/habits/HabitIcon'
import { useHabits } from '@/components/providers/HabitsProvider'
import { addDays } from '@/lib/habits/day'
import { consistency, dayResult, daySummary, isDone, streaks } from '@/lib/habits/rules'
import { isActiveOn, plural, targetOn, weekdayName } from '@/lib/habits/words'

const DAYS = 7

export default function HistoryPage() {
  const { habits, today, streak } = useHabits()
  const days = Array.from({ length: DAYS }, (_, i) => addDays(today, i - DAYS + 1))
  const shown = habits.filter((h) => days.some((day) => isActiveOn(h, day) || h.amounts.has(day)))
  const week = consistency(habits, today, DAYS)
  const facts = [
    { icon: TrendingUp, tone: 'text-primary', label: 'Done', value: week.percent === null ? 'None due' : `${week.percent}%` },
    { icon: CheckCircle2, tone: 'text-accent-success', label: 'Habits done', value: `${week.done}/${week.due}` },
    { icon: Trophy, tone: 'text-accent-purple', label: 'Full days', value: days.filter((day) => daySummary(habits, day) === 'kept').length },
    { icon: Flame, tone: 'text-accent-warning', label: 'Streak', value: plural(streak.current, 'day') },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Last 7 days</h1>
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {facts.map(({ icon: Icon, tone, label, value }) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-4">
            <dt className="flex items-center gap-2 text-xs text-foreground-muted"><Icon className={`h-4 w-4 ${tone}`} aria-hidden /> {label}</dt>
            <dd className="mt-2 text-2xl font-bold text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
      {shown.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-12 text-center text-sm text-foreground-muted">
          Nothing to show yet. <Link href="/dashboard" className="text-primary hover:underline">Add your first habit</Link>
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-foreground-muted">
                <th className="p-4 text-left font-medium">Habit</th>
                {days.map((day) => (
                  <th key={day} className={`p-2 text-center font-medium ${day === today ? 'text-primary' : ''}`}>
                    {weekdayName(day)}<span className="block text-sm">{Number(day.slice(8))}</span>
                  </th>
                ))}
                <th className="p-4 text-right font-medium">Streak</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((habit) => (
                <tr key={habit.id} className="border-b border-border last:border-0">
                  <th scope="row" className="p-4 text-left font-medium">
                    <Link href={`/habits/${habit.id}`} className="flex items-center gap-3 text-foreground hover:text-primary">
                      <HabitIcon icon={habit.icon} color={habit.color} size="sm" />
                      <span className="max-w-[10rem] truncate">{habit.name}</span>
                    </Link>
                  </th>
                  {days.map((day) => {
                    const amount = habit.amounts.get(day)
                    return (
                      <td key={day} className="p-2 text-center text-xs text-foreground-muted">
                        {isDone(habit, day) ? (
                          <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full bg-accent-success text-white"><Check className="h-3.5 w-3.5" strokeWidth={3} aria-label="Done" /></span>
                        ) : amount ? `${Math.round((amount / targetOn(habit, day)) * 100)}%` : dayResult(habit, day) === 'rest' ? (isActiveOn(habit, day) ? 'Rest' : '') : (
                          <span className="mx-auto block h-6 w-6 rounded-full border border-foreground-muted/40" role="img" aria-label="Not done" />
                        )}
                      </td>
                    )
                  })}
                  <td className="p-4 text-right font-medium text-foreground">{streaks([habit], today).current}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm text-foreground-muted">
        For older days, use the <Link href="/dashboard#month" className="text-primary hover:underline">month view</Link>.
      </p>
    </div>
  )
}
