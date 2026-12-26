'use client'

import { useState } from 'react'
import Link from 'next/link'
import { KeyRound, Lock, LogOut, Mail, MessageSquare, Newspaper, Shield, Unlock, type LucideIcon } from 'lucide-react'
import { PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import type { LogEntry } from '@/lib/admin/log'
import { dateIn, timeIn } from '@/lib/admin/words'

/** The first one that fits what was done. */
const ICONS: [RegExp, LucideIcon][] = [
  [/^Closed an account/, Lock], [/^Opened an account/, Unlock], [/^Logged somebody out/, LogOut], [/password link/, KeyRound],
  [/message/i, MessageSquare], [/newsletter/i, Mail], [/post|draft/i, Newspaper],
]
const iconOf = (action: string) => ICONS.find(([pattern]) => pattern.test(action))?.[1] ?? Shield
const FIRST = 8

/** What admins did, day by day, the newest first. */
export function History({ entries, timeZone }: { entries: LogEntry[]; timeZone: string }) {
  const [all, setAll] = useState(false)
  const days = Map.groupBy(all ? entries : entries.slice(0, FIRST), (entry) => dateIn(entry.at, timeZone))
  return (
    <div className="space-y-6">
      {[...days].map(([day, list]) => (
        <div key={day}>
          <h3 className="mb-3 text-xs font-medium text-foreground-muted">{day}</h3>
          <ol className="relative space-y-4 before:absolute before:bottom-4 before:left-4 before:top-4 before:w-px before:bg-border-hover">
            {list.map((entry) => <Entry key={entry.id} entry={entry} timeZone={timeZone} />)}
          </ol>
        </div>
      ))}
      {!all && entries.length > FIRST && (
        <button type="button" onClick={() => setAll(true)} className={`${PLAIN_BUTTON} w-full`}>Show {entries.length - FIRST} more</button>
      )}
    </div>
  )
}

function Entry({ entry, timeZone }: { entry: LogEntry; timeZone: string }) {
  const Icon = iconOf(entry.action)
  const details = Object.entries(entry.detail)
  return (
    <li className="relative flex gap-3 text-sm">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border-hover bg-card text-foreground-muted"><Icon className="h-4 w-4" aria-hidden /></span>
      <div className="min-w-0 flex-1 pt-1 [overflow-wrap:anywhere]">
        <p className="text-foreground">
          <span className="font-medium">{entry.action}</span>
          {entry.about && <>: {entry.href ? <Link href={entry.href} className="underline decoration-foreground/30 underline-offset-4 hover:text-primary">{entry.about}</Link> : entry.about}</>}
        </p>
        <p className="text-foreground-muted">
          {entry.admin ?? 'A former admin'}, {timeIn(entry.at, timeZone)}
          {details.length > 0 && <> · {details.map(([name, value]) => `${name}: ${value}`).join(', ')}</>}
        </p>
      </div>
    </li>
  )
}
