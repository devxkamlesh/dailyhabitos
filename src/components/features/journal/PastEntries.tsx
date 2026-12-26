'use client'

import { FileText, Search } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { INPUT, PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import { api } from '@/lib/api/client'
import type { Day } from '@/lib/habits/day'
import { dayName, shortDay } from '@/lib/habits/words'
import { FIELDS, type Entry, type EntryPage, type Mood } from '@/lib/journal/types'
import { moodOf, MOODS } from './moods'

const AROUND = 70

/** The part of the text with the word that was searched for, or the beginning. */
export function snippet(text: string, q: string): { before: string; found: string; after: string } {
  const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1
  if (at < 0) return { before: text.slice(0, 220) + (text.length > 220 ? '...' : ''), found: '', after: '' }
  const [from, to] = [Math.max(0, at - AROUND), at + q.length + 2 * AROUND]
  return {
    before: (from ? '...' : '') + text.slice(from, at), found: text.slice(at, at + q.length),
    after: text.slice(at + q.length, to) + (to < text.length ? '...' : ''),
  }
}

export function PastEntries({ first, saved, open, hasEntries, onOpen }: {
  first: EntryPage
  /** What was just saved in the boxes above. */
  saved: Entry | null
  /** The day in the boxes above. */
  open: Day
  hasEntries: boolean
  onOpen: (day: Day) => void
}) {
  const { today } = useHabits()
  const [{ entries, more }, setPage] = useState(first)
  const [q, setQ] = useState('')
  const [mood, setMood] = useState<Mood | null>(null)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const searching = Boolean(q.trim() || mood)

  // An answer that comes after a newer question is not used.
  const asked = useRef(0)
  const ask = useCallback(async (before?: Day) => {
    const order = ++asked.current
    setBusy(true)
    const { success, data, error } = await api.journal.search({ q: q.trim(), mood, before })
    if (order !== asked.current) return
    setBusy(false)
    setError(success ? undefined : error)
    if (success && data) setPage((old) => (before ? { entries: [...old.entries, ...data.entries], more: data.more } : data))
  }, [q, mood])

  const isFirst = useRef(true)
  useEffect(() => {
    if (isFirst.current) return void (isFirst.current = false)
    const timer = setTimeout(() => void ask(), 300)
    return () => clearTimeout(timer)
  }, [ask])

  // Shows a saved entry here too. While searching, only one that is in the list already.
  const [shown, setShown] = useState(saved)
  if (saved !== shown) {
    setShown(saved)
    if (saved) setPage(({ entries, more }) => {
      const others = entries.filter((e) => e.day !== saved.day)
      const wasHere = others.length < entries.length
      const belongs = saved.version && (wasHere || (!searching && (!more || saved.day > entries[entries.length - 1].day)))
      return { more, entries: belongs ? [...others, saved].sort((a, b) => (a.day < b.day ? 1 : -1)) : others }
    })
  }

  if (!hasEntries && !entries.length) return null
  return (
    <section aria-labelledby="past" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 id="past" className="font-semibold text-foreground">Past entries</h2>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search your journal</span>
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground-muted" aria-hidden />
          <input type="search" value={q} maxLength={200} onChange={(event) => setQ(event.target.value)} placeholder="Search your journal" className={`${INPUT} !pl-11`} />
        </label>
        <select aria-label="Mood" value={mood ?? ''} onChange={(event) => setMood((Number(event.target.value) || null) as Mood | null)} className={`${INPUT} sm:!w-40`}>
          <option value="">Any mood</option>
          {MOODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
      </div>
      {error && <div className="mt-4"><Result error={error} /></div>}

      {entries.length ? (
        <ul className={`mt-4 grid grid-cols-1 gap-3 transition-opacity @3xl:grid-cols-2 ${busy ? 'opacity-60' : ''}`}>
          {entries.map((entry) => {
            const mood = moodOf(entry.mood)
            const Icon = mood?.icon ?? FileText
            const texts = FIELDS.map((field) => entry[field]).filter(Boolean)
            const { before, found, after } = snippet(texts.find((t) => q.trim() && t.toLowerCase().includes(q.trim().toLowerCase())) ?? texts[0] ?? '', q.trim())
            return (
              <li key={entry.day}>
                <button
                  type="button" onClick={() => onOpen(entry.day)} aria-current={entry.day === open ? 'true' : undefined}
                  className={`flex h-full w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-colors hover:border-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${entry.day === open ? 'border-primary bg-primary/5' : 'border-border'}`}
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${mood ? `${mood.tint} ${mood.color}` : 'bg-surface text-foreground-muted'}`}><Icon size={20} aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-foreground">
                      {dayName(entry.day, today)}{entry.day.slice(0, 4) !== today.slice(0, 4) && `, ${entry.day.slice(0, 4)}`}
                      {mood && <span className="font-normal text-foreground-muted">, {mood.label.toLowerCase()}</span>}
                    </span>
                    <span className="mt-1 line-clamp-2 break-words text-sm text-foreground-muted">
                      {texts.length ? <>{before}{found && <mark className="rounded bg-primary/20 text-foreground">{found}</mark>}{after}</> : 'Only a mood'}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : <p className="py-8 text-center text-sm text-foreground-muted" role="status">{busy ? 'Searching...' : searching ? 'Nothing found.' : 'No entries yet.'}</p>}
      {more && entries.length > 0 && (
        <button type="button" disabled={busy} onClick={() => void ask(entries[entries.length - 1].day)} className={`${PLAIN_BUTTON} mt-4 w-full`}>
          {`Show entries before ${shortDay(entries[entries.length - 1].day)}`}
        </button>
      )}
    </section>
  )
}
