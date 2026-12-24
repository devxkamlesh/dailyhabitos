'use client'

import { useMemo, useState } from 'react'
import { HomeScreenCard } from '@/components/features/phone/HomeScreenCard'
import { MonthTracker } from '@/components/features/habits/MonthTracker'
import { useHabits } from '@/components/providers/HabitsProvider'
import { addDays } from '@/lib/habits/day'
import { consistency, dayCount } from '@/lib/habits/rules'
import { AnimatedStatCard } from './AnimatedStatCard'
import { DashboardAnimationWrapper } from './DashboardAnimationWrapper'
import { DashboardChart } from './DashboardChart'
import { FirstDay } from './FirstDay'
import { PersonalizedGreeting } from './PersonalizedGreeting'
import { QuickActionsFAB } from './QuickActionsFAB'
import { TodayHabits } from './TodayHabits'

export function Dashboard({ name }: { name: string }) {
  const { habits, today, streak } = useHabits()
  // Stays open after the habits are made, for the first tick.
  const [firstDay, setFirstDay] = useState(habits.length === 0)
  const { done, due } = dayCount(habits, today)
  const score = useMemo(() => consistency(habits, today).percent, [habits, today])
  const chart = useMemo(
    () => Array.from({ length: 30 }, (_, i) => addDays(today, i - 29)).map((day) => ({ day, ...dayCount(habits, day) })),
    [habits, today]
  )

  if (firstDay || !habits.length) return <FirstDay name={name.split(' ')[0]} onDone={() => setFirstDay(false)} />

  return (
    <>
      <DashboardAnimationWrapper>
        <PersonalizedGreeting userName={name} currentStreak={streak.current} completedToday={done} totalHabits={due} />
        <TodayHabits />
        <HomeScreenCard />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <AnimatedStatCard label="Done today" value={done} suffix={`/${due}`} iconName="check" color="text-accent-success" bgColor="bg-accent-success/10" index={0} />
          <AnimatedStatCard label="Last 30 days" value={score ?? 0} suffix="%" iconName="target" color="text-primary" bgColor="bg-primary/10" index={1} />
          <AnimatedStatCard label="Streak" value={streak.current} suffix={streak.current === 1 ? ' day' : ' days'} iconName="flame" color="text-accent-warning" bgColor="bg-accent-warning/10" index={2} />
          <AnimatedStatCard label="Longest streak" value={streak.longest} suffix={streak.longest === 1 ? ' day' : ' days'} iconName="trophy" color="text-accent-purple" bgColor="bg-accent-purple/10" index={3} />
        </div>
        <MonthTracker />
        <DashboardChart days={chart} />
      </DashboardAnimationWrapper>
      <QuickActionsFAB />
    </>
  )
}
