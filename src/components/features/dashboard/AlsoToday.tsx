'use client'

import { BookOpen, ChevronRight, Timer, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { moodOf } from '@/components/features/journal/moods'
import { useFocus } from '@/components/providers/FocusProvider'
import { useHabits } from '@/components/providers/HabitsProvider'
import { hours, plural } from '@/lib/habits/words'
import type { Entry } from '@/lib/journal/types'

/** The focus time and the journal of today, each with the way there. `entry` is the one the page was loaded with. */
export function AlsoToday({ entry }: { entry: Entry }) {
  const { today } = useHabits()
  const { focus, timer } = useFocus()
  const mood = moodOf(entry.mood)
  // After midnight it is the entry of yesterday.
  const written = entry.version !== null && entry.day === today
  return (
    <nav aria-label="Also today" className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
      <Way href="/focus" icon={Timer} title="Focus timer">
        {timer ? (timer.paused ? 'Paused' : 'Running now')
          : !focus ? 'Today'
          : focus.today.sessions ? `${hours(focus.today.minutes)} today, ${plural(focus.today.sessions, 'session')}` : 'Nothing yet today'}
      </Way>
      <Way href="/journal" icon={BookOpen} title="Journal">
        {!written ? 'Nothing yet today' : mood ? `Written today, mood: ${mood.label.toLowerCase()}` : 'Written today'}
      </Way>
    </nav>
  )
}

function Way({ href, icon: Icon, title, children }: { href: string; icon: LucideIcon; title: string; children: string }) {
  return (
    <Link href={href} className="group flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-foreground/[0.06] text-foreground"><Icon size={18} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-foreground">{title}</span>
        <span className="block truncate text-xs text-foreground-muted">{children}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-foreground-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  )
}
