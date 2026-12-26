'use client'

import { Plus } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { MonthTracker } from '@/components/features/habits/MonthTracker'
import { HomeScreenCard } from '@/components/features/phone/HomeScreenCard'
import { PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import { dayCount } from '@/lib/habits/rules'
import { longDay, plural } from '@/lib/habits/words'
import type { Entry } from '@/lib/journal/types'
import { AlsoToday } from './AlsoToday'
import { FirstDay } from './FirstDay'
import { ScoreCard, StreakCard } from './SideCards'
import { TodayHabits } from './TodayHabits'

/** `hour` is the hour where the person is, from the server, so that the right greeting is there from the start. */
export function Dashboard({ name, hour, entry }: { name: string; hour: number; entry: Entry }) {
  const { habits } = useHabits()
  // Stays open after the habits are made, for the first tick.
  const [firstDay, setFirstDay] = useState(habits.length === 0)
  const firstName = name.split(' ')[0]

  if (firstDay || !habits.length) return <FirstDay name={firstName} onDone={() => setFirstDay(false)} />

  return (
    // The columns look at the width of the page, not of the window: the sidebar can be open or closed.
    <div className="mx-auto max-w-6xl space-y-6 pb-8 @container">
      <Greeting name={firstName} hour={hour} />
      <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <TodayHabits />
          <AlsoToday entry={entry} />
          <HomeScreenCard />
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-6 @2xl:grid-cols-2 @4xl:flex @4xl:flex-col">
          <StreakCard />
          <ScoreCard />
        </div>
      </div>
      <MonthTracker />
    </div>
  )
}

const greetingAt = (hour: number) => (hour >= 4 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 17 ? 'Good afternoon' : 'Good evening')

function Greeting({ name, hour }: { name: string; hour: number }) {
  const { habits, today } = useHabits()
  const [now, setNow] = useState(hour)
  // For a page that stays open.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date().getHours()), 60_000)
    return () => clearInterval(timer)
  }, [])
  const { done, due } = dayCount(habits, today)
  const left = due - done
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-foreground [overflow-wrap:anywhere]">{greetingAt(now)}{name && `, ${name}`}</h1>
        <p className="mt-0.5 text-sm text-foreground-muted">
          {longDay(today).replace(/, \d+$/, '')}.{' '}
          <span className="whitespace-nowrap">{!due ? 'Nothing is due today.' : left ? `${plural(left, 'habit')} to go.` : 'Everything is done for today.'}</span>
        </p>
      </div>
      <Link href="/habits/new" className={`${PLAIN_BUTTON} shrink-0 whitespace-nowrap max-sm:!px-3.5`}><Plus className="h-4 w-4" aria-hidden /> <span className="max-sm:sr-only">New habit</span></Link>
    </div>
  )
}
