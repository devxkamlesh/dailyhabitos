'use client'

import { Award, Lock, Plus } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState, type ReactNode } from 'react'
import { HabitIcon } from '@/components/features/habits/HabitIcon'
import { PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { useAuth } from '@/components/providers/AuthProvider'
import { useHabits } from '@/components/providers/HabitsProvider'
import { STREAK_BADGES } from '@/lib/badges'
import { consistency } from '@/lib/habits/rules'
import { isPaused, longDay, plural } from '@/lib/habits/words'
import type { AuthUser } from '@/types/api'
import { ActivityHeatmap } from './ActivityHeatmap'
import { ProfileEditModal } from './ProfileEditModal'
import { ProfileHeader } from './ProfileHeader'

/** `user` is shown until the browser has asked for the account itself. */
export function ProfilePageClient({ user: initialUser }: { user: AuthUser }) {
  const user = useAuth().user ?? initialUser
  const [editing, setEditing] = useState(false)
  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <ProfileHeader user={user} onEdit={() => setEditing(true)} />
      <ActivityHeatmap />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Badges />
        <BestKept />
      </div>
      {editing && <ProfileEditModal user={user} onClose={() => setEditing(false)} />}
    </div>
  )
}

function Card({ title, text, link, children }: { title: string; text: string; link: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-semibold text-foreground">{title}</h2>
          <p className="text-sm text-foreground-muted">{text}</p>
        </div>
        {link}
      </div>
      {children}
    </section>
  )
}
const LINK = 'shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline'

function Badges() {
  const { streak, badges } = useHabits()
  const next = STREAK_BADGES.find((badge) => !badges.has(badge.days))
  const left = next ? Math.max(0, next.days - streak.current) : 0
  return (
    <Card
      title="Badges" text={next ? `${plural(left, 'more day', 'more days')} in a row to ${next.name}.` : 'You have earned every one of them.'}
      link={<Link href="/analytics#badges" className={LINK}>See badges</Link>}
    >
      <ul className="grid grid-cols-3 gap-x-2 gap-y-5">
        {STREAK_BADGES.map(({ days, name }) => {
          const earnedOn = badges.get(days)
          const Icon = earnedOn ? Award : Lock
          return (
            <li key={days} title={earnedOn ? `Earned on ${longDay(earnedOn)}` : undefined} className="flex flex-col items-center gap-2 text-center">
              <span className={`flex h-14 w-14 items-center justify-center rounded-full ${earnedOn ? 'bg-accent-success/15 text-accent-success ring-2 ring-accent-success/40' : 'bg-foreground/[0.06] text-foreground-muted'}`}>
                <Icon size={earnedOn ? 26 : 20} aria-hidden />
              </span>
              <span className="text-xs leading-snug text-foreground-muted">
                <span className="block font-medium text-foreground">{name}</span>
                {days} days<span className="sr-only">{earnedOn ? ', earned' : ', not yet'}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function BestKept() {
  const { habits, today } = useHabits()
  const best = useMemo(
    () => habits
      .filter((habit) => !isPaused(habit))
      .map((habit) => ({ habit, ...consistency([habit], today) }))
      .sort((a, b) => (b.percent ?? -1) - (a.percent ?? -1) || b.done - a.done)
      .slice(0, 5),
    [habits, today]
  )
  return (
    <Card title="Best kept" text={best.length ? 'Your steadiest habits in the last 30 days.' : 'The habits you keep best show here.'} link={best.length > 0 && <Link href="/habits" className={LINK}>All habits</Link>}>
      {best.length ? (
        <ul className="space-y-4">
          {best.map(({ habit, percent, done, due }) => (
            <li key={habit.id}>
              <Link href={`/habits/${habit.id}`} className="group flex items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <HabitIcon icon={habit.icon} color={habit.color} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-medium text-foreground group-hover:text-primary">{habit.name}</span>
                    <span className="shrink-0 tabular-nums text-foreground-muted">{due ? <>{done} of {due} <span className="ml-1 font-semibold text-foreground">{percent}%</span></> : 'Not due yet'}</span>
                  </span>
                  <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
                    <i className="block h-full rounded-full bg-primary" style={{ width: `${percent ?? 0}%` }} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <Link href="/habits/new" className={PLAIN_BUTTON}><Plus size={18} aria-hidden /> Add a habit</Link>}
    </Card>
  )
}
