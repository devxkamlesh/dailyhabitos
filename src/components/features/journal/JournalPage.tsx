'use client'

import { AlertTriangle, BookOpen, Calendar as CalendarIcon, CheckCircle2, ChevronLeft, ChevronRight, FileText, Heart, Save, Smile, TrendingUp, Trophy } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { MAIN_BUTTON, PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import { api } from '@/lib/api/client'
import { addDays, isDay, type Day } from '@/lib/habits/day'
import { dayName, longDay, monthOf, shortDay } from '@/lib/habits/words'
import { createKeeper, wordsIn, type Slot } from '@/lib/journal/keeper'
import { MAX_TEXT, type Entry, type EntryPage, type Field, type JournalOverview } from '@/lib/journal/types'
import { JournalCalendar } from './JournalCalendar'
import { moodOf, MOODS } from './moods'
import { PastEntries } from './PastEntries'

const BOXES: { field: Field; label: string; hint: string; icon: typeof Heart; color: string }[] = [
  { field: 'reflection', label: 'Reflection', hint: 'How was your day? What did you learn?', icon: BookOpen, color: 'text-primary' },
  { field: 'gratitude', label: 'Gratitude', hint: 'What are you grateful for?', icon: Heart, color: 'text-accent-pink' },
  { field: 'wins', label: 'Wins', hint: 'What went well?', icon: Trophy, color: 'text-accent-warning' },
  { field: 'challenges', label: 'Challenges', hint: 'What was hard?', icon: AlertTriangle, color: 'text-orange-500' },
]
const DAY_BUTTON = 'flex h-11 items-center justify-center rounded-xl border border-border bg-card transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-30'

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

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Journal</h1>
          <p className="text-sm text-foreground-muted">It saves while you write.</p>
        </div>
        <SaveButton slot={slot} onSave={() => void keeper.save(day)} />
      </div>

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={BookOpen} tone="bg-primary/10 text-primary" label="Entries" value={days.size.toLocaleString('en-US')} />
        <Stat icon={TrendingUp} tone="bg-accent-warning/10 text-accent-warning" label="This month" value={[...days.keys()].filter((d) => monthOf(d) === monthOf(today)).length} />
        <Stat icon={Smile} tone="bg-accent-success/10 text-accent-success" label="Most common mood" value={usual} />
        <Stat icon={FileText} tone="bg-accent-purple/10 text-accent-purple" label="Words written" value={words.toLocaleString('en-US')} />
      </dl>

      <div id="entry" className="flex scroll-mt-20 items-center justify-center gap-3">
        <button type="button" onClick={() => goTo(addDays(day, -1))} aria-label="Day before" className={`${DAY_BUTTON} w-11`}><ChevronLeft size={20} aria-hidden /></button>
        <button type="button" onClick={() => setCalendar(true)} aria-label={`${longDay(day)}. Choose another day`} className={`${DAY_BUTTON} min-w-52 gap-2 px-5 font-medium`}>
          <CalendarIcon size={16} className="text-foreground-muted" aria-hidden />
          {shortDay(day)}
          {isToday && <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs text-primary">Today</span>}
        </button>
        <button type="button" onClick={() => goTo(addDays(day, 1))} disabled={day >= today} aria-label="Day after" className={`${DAY_BUTTON} w-11`}><ChevronRight size={20} aria-hidden /></button>
      </div>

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

      <fieldset disabled={!writable} className={`space-y-6 transition-opacity ${writable ? '' : 'opacity-50'}`} aria-label={`Entry for ${dayName(day, today)}`}>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 id="mood" className="mb-4 font-semibold text-foreground">{isToday ? 'How are you feeling today?' : 'How did you feel?'}</h2>
          <div role="group" aria-labelledby="mood" className="grid grid-cols-5 gap-2 sm:flex sm:flex-wrap">
            {MOODS.map(({ value, label, icon: Icon, color }) => {
              const selected = slot?.entry.mood === value
              return (
                <button
                  key={value} type="button" aria-pressed={selected} onClick={() => keeper.edit(day, { mood: selected ? null : value })}
                  className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl border px-1 py-3 text-xs font-medium transition-colors sm:flex-row sm:gap-2 sm:px-5 sm:text-sm ${
                    selected ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-surface text-foreground-muted hover:border-primary/30 hover:text-foreground'
                  }`}
                >
                  <Icon size={20} className={selected ? 'text-primary' : color} aria-hidden /> {label}
                </button>
              )
            })}
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {BOXES.map((box) => <Box key={box.field} {...box} value={slot?.entry[box.field] ?? ''} onChange={(text) => keeper.edit(day, { [box.field]: text })} />)}
        </div>
      </fieldset>

      <PastEntries
        first={past} saved={lastSaved} open={day} hasEntries={days.size > 0}
        onOpen={(next) => {
          goTo(next)
          document.getElementById('entry')?.scrollIntoView()
        }}
      />
      {calendar && <JournalCalendar days={days} day={day} today={today} onClose={() => setCalendar(false)} onChoose={(next) => { goTo(next); setCalendar(false) }} />}
    </div>
  )
}

const preview = (entry: Entry) => [moodOf(entry.mood)?.label, ...BOXES.map((box) => entry[box.field])].filter(Boolean).join('\n')

function SaveButton({ slot, onSave }: { slot: Slot | undefined; onSave: () => void }) {
  const state = slot?.state
  const saved = state === 'saved' && slot?.entry.version
  return (
    <button type="button" onClick={onSave} disabled={state !== 'changed' && state !== 'failed'} className={`${MAIN_BUTTON} shrink-0`}>
      {saved ? <CheckCircle2 size={18} aria-hidden /> : <Save size={18} aria-hidden />}
      <span aria-live="polite">{state === 'saving' ? 'Saving...' : saved ? 'Saved' : state === 'failed' ? 'Try again' : 'Save'}</span>
    </button>
  )
}

function Box({ label, hint, icon: Icon, color, value, onChange }: { label: string; hint: string; icon: typeof Heart; color: string; value: string; onChange: (text: string) => void }) {
  const id = useId()
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <label htmlFor={id} className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground"><Icon size={16} className={color} aria-hidden /> {label}</label>
      <textarea
        id={id} value={value} onChange={(event) => onChange(event.target.value)} placeholder={hint} maxLength={MAX_TEXT}
        className="field-sizing-content max-h-[60vh] min-h-28 w-full resize-y rounded-xl border border-border bg-surface p-3 text-base text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none sm:text-sm"
      />
      {value.length > MAX_TEXT - 500 && <p className="mt-2 text-xs text-foreground-muted">{(MAX_TEXT - value.length).toLocaleString('en-US')} letters left</p>}
    </div>
  )
}

function Stat({ icon: Icon, tone, label, value }: { icon: typeof Heart; tone: string; label: string; value: string | number }) {
  return (
    <div className="flex flex-col rounded-2xl border border-border bg-card p-5">
      <dt className="order-last text-sm text-foreground-muted">{label}</dt>
      <dd className="text-2xl font-semibold text-foreground">
        <span className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon size={20} aria-hidden /></span>
        {value}
      </dd>
    </div>
  )
}

function Notice({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-2xl border border-accent-warning/40 bg-accent-warning/5 p-5">
      <p className={`text-sm font-medium text-foreground ${children ? 'mb-4' : ''}`}>{text}</p>
      {children}
    </div>
  )
}

