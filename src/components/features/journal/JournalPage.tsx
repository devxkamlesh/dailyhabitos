'use client'

import { AlertTriangle, BookOpen, Calendar as CalendarIcon, CheckCircle2, ChevronLeft, ChevronRight, Heart, Save, Trophy, type LucideIcon } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { MAIN_BUTTON, PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import { Modal } from '@/components/ui/modal'
import { api } from '@/lib/api/client'
import { addDays, dayToNumber, isDay, type Day } from '@/lib/habits/day'
import { dayName, longDay, monthOf, plural } from '@/lib/habits/words'
import { createKeeper, wordsIn, type Slot } from '@/lib/journal/keeper'
import { MAX_TEXT, type Entry, type EntryPage, type Field, type JournalOverview } from '@/lib/journal/types'
import { JournalCalendar } from './JournalCalendar'
import { moodOf, MOODS } from './moods'
import { PastEntries } from './PastEntries'

const BOXES: { field: Field; label: string; hint: string; icon: LucideIcon; color: string }[] = [
  { field: 'reflection', label: 'Reflection', hint: 'How was your day? What did you learn?', icon: BookOpen, color: 'text-primary' },
  { field: 'gratitude', label: 'Gratitude', hint: 'What are you grateful for?', icon: Heart, color: 'text-accent-pink' },
  { field: 'wins', label: 'Wins', hint: 'What went well?', icon: Trophy, color: 'text-accent-warning' },
  { field: 'challenges', label: 'Challenges', hint: 'What was hard?', icon: AlertTriangle, color: 'text-orange-500' },
]
const DAY_BUTTON = 'flex h-11 w-11 items-center justify-center rounded-xl border border-border text-foreground transition-colors hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-30'

interface JournalPageProps { accountId: string; first: Entry; overview: JournalOverview; past: EntryPage }

export function JournalPage({ accountId, first, overview, past }: JournalPageProps) {
  const { today } = useHabits()
  const [days, setDays] = useState(() => new Map(overview.days.map(({ day, mood }) => [day, mood])))
  const [words, setWords] = useState(overview.words)
  const [lastSaved, setLastSaved] = useState<Entry | null>(null)
  const [calendar, setCalendar] = useState(false)

  const [keeper] = useState(() => {
    const keeper = createKeeper({ load: api.journal.entry, save: (entry) => api.journal.save(accountId, entry) }, (before, after) => {
      setDays((days) => {
        const next = new Map(days)
        if (after.version) next.set(after.day, after.mood)
        else next.delete(after.day)
        return next
      })
      setWords((words) => words + wordsIn(after) - wordsIn(before))
      setLastSaved(after)
    })
    keeper.put(first)
    return keeper
  })

  // The day is in the address, so it stays after a reload. Without one it is the day this page was opened, also
  // after midnight, or the words of the evening would move to the next day.
  const [opened, setOpened] = useState(today)
  const inAddress = useSearchParams().get('day')
  const day = isDay(inAddress) && inAddress <= today ? inAddress : opened
  const goTo = useCallback((next: Day) => {
    void keeper.save(day)
    if (next === today) setOpened(today)
    window.history.replaceState(null, '', next === today ? '/journal' : `/journal?day=${next}`)
  }, [keeper, day, today])

  const slot = useSyncExternalStore(keeper.subscribe, () => keeper.get(day), () => keeper.get(day))
  const loaded = useRef(first.day)
  useEffect(() => {
    if (loaded.current !== day) void keeper.open(day)
    loaded.current = ''
  }, [keeper, day])

  useEffect(() => {
    keeper.close(false)
    const onLook = () => (document.visibilityState === 'hidden' ? keeper.saveAll() : void keeper.open(day))
    const onLeave = (event: BeforeUnloadEvent) => {
      keeper.saveAll()
      if (keeper.unsaved()) event.preventDefault()
    }
    document.addEventListener('visibilitychange', onLook)
    window.addEventListener('beforeunload', onLeave)
    window.addEventListener('online', keeper.saveAll)
    return () => {
      document.removeEventListener('visibilitychange', onLook)
      window.removeEventListener('beforeunload', onLeave)
      window.removeEventListener('online', keeper.saveAll)
    }
  }, [keeper, day])
  useEffect(() => () => {
    keeper.close(true)
    keeper.saveAll()
  }, [keeper])

  const usual = useMemo(() => {
    const counts = MOODS.map((mood) => ({ mood, count: [...days.values()].filter((m) => m === mood.value).length }))
    const most = counts.reduce((a, b) => (b.count > a.count ? b : a))
    return most.count ? most.mood.label : '–'
  }, [days])

  const writable = slot && slot.state !== 'loading' && slot.state !== 'missing'
  const isToday = day === today
  const ago = dayToNumber(today) - dayToNumber(day)
  const written = slot ? wordsIn(slot.entry) : 0
  const choose = (next: Day) => {
    goTo(next)
    setCalendar(false)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8 @container">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Journal</h1>
          <p className="text-sm text-foreground-muted">It saves while you write.</p>
        </div>
        <SaveButton slot={slot} onSave={() => void keeper.save(day)} />
      </div>

      <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-6">
          {slot?.state === 'missing' && (
            <Notice text={`This day could not be loaded. ${slot.error ?? ''}`}>
              <button type="button" onClick={() => void keeper.open(day)} className={PLAIN_BUTTON}>Try again</button>
            </Notice>
          )}
          {slot?.state === 'failed' && <Notice text={`Not saved yet. ${slot.error ?? ''}`} />}
          {slot?.other && (
            <Notice text={slot.other.version ? 'This day was also changed on another device.' : 'This entry was deleted on another device.'}>
              {slot.other.version && <p className="mb-4 line-clamp-3 whitespace-pre-line text-sm text-foreground-muted">{preview(slot.other)}</p>}
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => keeper.choose(day, true)} className={MAIN_BUTTON}>Keep mine</button>
                <button type="button" onClick={() => keeper.choose(day, false)} className={PLAIN_BUTTON}>Use the other one</button>
              </div>
            </Notice>
          )}

          {/* One page for the day, like in a paper journal. */}
          <div id="entry" className="scroll-mt-4 overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between gap-3 p-5 sm:p-6">
              <div className="min-w-0">
                <p className="text-sm font-medium text-primary">{isToday ? 'Today' : ago === 1 ? 'Yesterday' : `${ago.toLocaleString('en-US')} days ago`}</p>
                <h2 className="text-xl font-bold text-foreground sm:text-2xl">{dateOf(day, today)}</h2>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button type="button" onClick={() => goTo(addDays(day, -1))} aria-label="Day before" className={DAY_BUTTON}><ChevronLeft size={20} aria-hidden /></button>
                <button type="button" onClick={() => setCalendar(true)} aria-label="Choose another day" className={`${DAY_BUTTON} @4xl:hidden`}><CalendarIcon size={18} aria-hidden /></button>
                <button type="button" onClick={() => goTo(addDays(day, 1))} disabled={day >= today} aria-label="Day after" className={DAY_BUTTON}><ChevronRight size={20} aria-hidden /></button>
              </div>
            </div>

            <fieldset disabled={!writable} className={`transition-opacity ${writable ? '' : 'opacity-50'}`} aria-label={`Entry for ${dayName(day, today)}`}>
              <div className="px-5 pb-6 sm:px-6">
                <h3 id="mood" className="mb-3 text-sm font-medium text-foreground-muted">{isToday ? 'How are you feeling today?' : 'How did you feel?'}</h3>
                <div role="group" aria-labelledby="mood" className="grid grid-cols-5 gap-1.5 sm:gap-3">
                  {MOODS.map(({ value, label, icon: Icon, color, tint, border }) => {
                    const selected = slot?.entry.mood === value
                    return (
                      <button
                        key={value} type="button" aria-pressed={selected} onClick={() => keeper.edit(day, { mood: selected ? null : value })}
                        className={`flex min-w-0 flex-col items-center gap-2 rounded-xl border py-3 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-sm ${
                          selected ? `${border} ${tint} font-semibold text-foreground` : 'border-border font-medium text-foreground-muted hover:bg-surface hover:text-foreground'
                        }`}
                      >
                        <Icon size={26} className={color} aria-hidden /> {label}
                      </button>
                    )
                  })}
                </div>
              </div>
              {BOXES.map((box) => <Box key={box.field} {...box} value={slot?.entry[box.field] ?? ''} onChange={(text) => keeper.edit(day, { [box.field]: text })} />)}
            </fieldset>
            <p className="border-t border-border px-5 py-3 text-xs text-foreground-muted sm:px-6">{written ? `${plural(written, 'word')} on this day` : 'Write as much or as little as you like. One line is enough.'}</p>
          </div>
        </div>

        <div className="space-y-6">
          <section aria-label="Calendar" className="hidden rounded-2xl border border-border bg-card p-5 @4xl:block">
            <JournalCalendar days={days} day={day} today={today} onChoose={goTo} />
          </section>
          <section aria-labelledby="so-far" className="rounded-2xl border border-border bg-card p-5">
            <h2 id="so-far" className="font-semibold text-foreground">So far</h2>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4">
              <Stat label="Entries" value={days.size.toLocaleString('en-US')} />
              <Stat label="This month" value={[...days.keys()].filter((d) => monthOf(d) === monthOf(today)).length} />
              <Stat label="Words written" value={words.toLocaleString('en-US')} />
              <Stat label="Most common mood" value={usual} />
            </dl>
          </section>
        </div>
      </div>

      <PastEntries
        first={past} saved={lastSaved} open={day} hasEntries={days.size > 0}
        onOpen={(next) => {
          goTo(next)
          document.getElementById('entry')?.scrollIntoView()
        }}
      />
      {calendar && (
        <Modal title="Choose a day" subtitle="Days with an entry show your mood" onClose={() => setCalendar(false)}>
          <JournalCalendar days={days} day={day} today={today} onChoose={choose} />
        </Modal>
      )}
    </div>
  )
}

/** Sunday, December 27. With the year when it is another one. */
const dateOf = (day: Day, today: Day) => (day.slice(0, 4) === today.slice(0, 4) ? longDay(day).replace(/, \d{4}$/, '') : longDay(day))
const preview = (entry: Entry) => [moodOf(entry.mood)?.label, ...BOXES.map((box) => entry[box.field])].filter(Boolean).join('\n')

function SaveButton({ slot, onSave }: { slot: Slot | undefined; onSave: () => void }) {
  const state = slot?.state
  const saved = state === 'saved' && slot?.entry.version
  const open = state === 'changed' || state === 'failed'
  return (
    <button
      type="button" onClick={onSave} disabled={!open}
      className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
        open ? 'bg-primary text-white hover:bg-primary-hover' : saved ? 'bg-accent-success/10 text-accent-success' : 'bg-surface text-foreground-muted'
      }`}
    >
      {saved ? <CheckCircle2 size={18} aria-hidden /> : <Save size={18} aria-hidden />}
      <span aria-live="polite">{state === 'saving' ? 'Saving...' : saved ? 'Saved' : state === 'failed' ? 'Try again' : 'Save'}</span>
    </button>
  )
}

function Box({ field, label, hint, icon: Icon, color, value, onChange }: { field: Field; label: string; hint: string; icon: LucideIcon; color: string; value: string; onChange: (text: string) => void }) {
  const id = useId()
  return (
    <div className="border-t border-border transition-colors focus-within:bg-surface/60 focus-within:shadow-[inset_2px_0_0_var(--primary)]">
      <label htmlFor={id} className="flex cursor-text items-center gap-2 px-5 pt-4 text-sm font-semibold text-foreground sm:px-6"><Icon size={16} className={color} aria-hidden /> {label}</label>
      <textarea
        id={id} value={value} onChange={(event) => onChange(event.target.value)} placeholder={hint} maxLength={MAX_TEXT}
        className={`field-sizing-content block max-h-[60vh] w-full resize-none bg-transparent px-5 pb-4 pt-2 text-base leading-relaxed text-foreground placeholder:text-foreground-muted focus:outline-none sm:px-6 ${field === 'reflection' ? 'min-h-32' : 'min-h-20'}`}
      />
      {value.length > MAX_TEXT - 500 && <p className="px-5 pb-3 text-xs text-foreground-muted sm:px-6">{(MAX_TEXT - value.length).toLocaleString('en-US')} letters left</p>}
    </div>
  )
}

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <div className="flex flex-col">
    <dt className="order-last text-xs text-foreground-muted">{label}</dt>
    <dd className="text-xl font-bold tabular-nums text-foreground">{value}</dd>
  </div>
)

function Notice({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-2xl border border-accent-warning/40 bg-accent-warning/5 p-5">
      <p className={`text-sm font-medium text-foreground ${children ? 'mb-4' : ''}`}>{text}</p>
      {children}
    </div>
  )
}
