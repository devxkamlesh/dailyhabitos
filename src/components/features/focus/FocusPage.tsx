'use client'

import { CheckCircle2, Clock, Flame, History, Maximize2, Minimize2, Pause, Play, Sparkles, Square, Target, Timer, TrendingUp, Volume2, VolumeX } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { HabitIcon } from '@/components/features/habits/HabitIcon'
import { MAIN_BUTTON, PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { clock, useFocus, useSecondsLeft } from '@/components/providers/FocusProvider'
import { useHabits } from '@/components/providers/HabitsProvider'
import { useDialog } from '@/components/ui/dialog'
import { DURATIONS, inMinutes, isTimed, MAX_MINUTES } from '@/lib/focus/types'
import { dayResult, isDone } from '@/lib/habits/rules'
import type { Habit } from '@/lib/habits/types'
import { dayName, isPaused, plural, targetOn } from '@/lib/habits/words'
import FocusLoading from '@/app/(app)/focus/loading'

const RADIUS = 130
const AROUND = 2 * Math.PI * RADIUS
const SIDE_BUTTON = 'flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-surface text-foreground transition-colors hover:bg-card-hover disabled:cursor-not-allowed disabled:opacity-30'
const BIG_BUTTON = 'flex h-20 w-20 items-center justify-center rounded-full transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 disabled:opacity-50'

export function FocusPage({ habitFromLink }: { habitFromLink: string | null }) {
  const { focus, timer, over, start, change, closeOver, setSound, load } = useFocus()
  const { habits, today } = useHabits()
  const dialog = useDialog()
  const left = useSecondsLeft(timer)
  /** Null is free focus. Until somebody chooses, it is the habit of the timer that was just over. */
  const [chosen, setChosenId] = useState<string | null | undefined>(habitFromLink ?? undefined)
  const chosenId = chosen === undefined ? over?.habitId : chosen
  const [length, setLength] = useState<number | null>(null)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  // What is due today and not done comes first.
  const possible = habits.filter((h) => isTimed(h) && !isPaused(h))
  const open = (h: Habit) => dayResult(h, today) === 'missed'
  const listed = [...possible.filter(open), ...possible.filter((h) => !open(h))]
  const habit = habits.find((h) => h.id === (timer ? timer.habitId : possible.some((p) => p.id === chosenId) ? chosenId : null))
  const missing = habit && inMinutes(habit) ? targetOn(habit, today) - (habit.amounts.get(today) ?? 0) : 0
  const rest = missing > 0 && missing <= MAX_MINUTES && !DURATIONS.some((d) => d === missing) ? missing : null
  const usual = DURATIONS.some((d) => d === focus?.usual) ? focus!.usual : 25
  const lengths = rest ? [...DURATIONS, rest].sort((a, b) => a - b) : [...DURATIONS]
  // What is left of another habit is not a length for this one.
  const minutes = timer?.minutes ?? lengths.find((d) => d === length) ?? rest ?? usual

  const act = useCallback(async (action: () => Promise<string | undefined>) => {
    setBusy(true)
    setError(await action())
    setBusy(false)
  }, [])
  const main = () => act(() => (timer ? change(timer.paused ? 'resume' : 'pause') : start(minutes, habit?.id ?? null)))

  const stop = async () => {
    if (!timer) return
    const kept = Math.floor((timer.minutes * 60 - left) / 60)
    const sure = !kept || (await dialog.showDialog({
      title: 'Stop now?', type: 'confirm', confirmText: 'Stop', cancelText: 'Go on',
      message: `${plural(kept, 'minute')} ${kept === 1 ? 'is' : 'are'} kept.${habit && !inMinutes(habit) ? ` ${habit.name} is not ticked.` : ''}`,
    }))
    if (sure) await act(() => change('stop'))
  }

  // The space bar starts and pauses, unless something else would use it.
  const press = useRef(main)
  useEffect(() => void (press.current = main))
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const inUse = (event.target as Element).closest('button, a, input, textarea, select, [role=dialog]') || document.querySelector('[role=dialog]')
      if (event.key !== ' ' || event.repeat || inUse) return
      event.preventDefault()
      void press.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // The time also shows on the tab.
  const tab = timer ? `${clock(left)} ${timer.paused ? 'Paused' : 'Focus'} | Habitos` : null
  useEffect(() => {
    if (tab) document.title = tab
    else if (/^\d\d+:\d\d /.test(document.title)) document.title = 'Focus timer | Habitos'
  }, [tab])
  useEffect(() => () => void (/^\d\d+:\d\d /.test(document.title) && (document.title = 'Habitos')), [])

  if (!focus) return <Loading load={load} />
  const seconds = timer ? left : minutes * 60
  const progress = timer ? 1 - left / (timer.minutes * 60) : 0
  const status = !timer ? 'Ready to start' : timer.paused ? 'Paused' : 'Focusing...'

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Focus Timer</h1>
          <p className="text-sm text-foreground-muted">It goes on when you close the app.</p>
        </div>
        <Fullscreen />
      </div>

      <dl className="grid grid-cols-3 gap-3 sm:gap-4">
        <Stat icon={Clock} tone="bg-primary/10 text-primary" label="Minutes today" value={focus.today.minutes} />
        <Stat icon={Timer} tone="bg-accent-purple/10 text-accent-purple" label="Sessions today" value={focus.today.sessions} />
        <Stat icon={TrendingUp} tone="bg-accent-success/10 text-accent-success" label="Minutes in 7 days" value={focus.week} />
      </dl>

      <div className="grid gap-6 lg:grid-cols-3">
        <section aria-label="Timer" className="min-w-0 rounded-2xl border border-border bg-gradient-to-br from-card via-card to-surface p-5 sm:p-8 lg:col-span-2">
          {over && !timer ? <Over over={over} onAgain={() => { setChosenId(over.habitId); closeOver() }} /> : (
            <>
              <p className="mx-auto mb-8 flex w-fit max-w-full items-center gap-3 rounded-full border border-primary/20 bg-primary/5 px-5 py-2.5">
                {habit ? <Target size={18} className="shrink-0 text-primary" aria-hidden /> : <Sparkles size={18} className="shrink-0 text-primary" aria-hidden />}
                <span className="truncate font-medium text-foreground">{habit?.name ?? 'Free focus'}</span>
                <span className="shrink-0 text-sm text-foreground-muted">{minutes} min</span>
              </p>

              <div className="relative mx-auto mb-8 aspect-square w-full max-w-[280px]">
                <svg viewBox="0 0 280 280" className="-rotate-90" aria-hidden>
                  <circle cx="140" cy="140" r={RADIUS} fill="none" stroke="var(--border-hover)" strokeWidth="12" />
                  <circle
                    cx="140" cy="140" r={RADIUS} fill="none" stroke="var(--primary)" strokeWidth="12" strokeLinecap="round" opacity={progress ? 1 : 0}
                    strokeDasharray={AROUND} strokeDashoffset={AROUND * (1 - progress)} className="transition-[stroke-dashoffset] duration-500 ease-linear"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span role="timer" className={`font-mono text-5xl font-bold tabular-nums sm:text-6xl ${timer && !timer.paused ? 'text-primary' : 'text-foreground'}`}>{clock(seconds)}</span>
                  <span className="mt-2 flex items-center gap-2 text-sm font-medium text-foreground-muted" aria-live="polite">
                    {!timer ? <Clock size={16} aria-hidden /> : timer.paused ? <Pause size={16} aria-hidden /> : <Flame size={16} className="text-accent-warning" aria-hidden />}
                    {status}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-4">
                <button type="button" onClick={stop} disabled={!timer || busy} aria-label="Stop" className={SIDE_BUTTON}><Square size={20} aria-hidden /></button>
                {timer && !timer.paused ? (
                  <button type="button" onClick={main} disabled={busy} aria-label="Pause" className={`${BIG_BUTTON} border-4 border-primary text-primary hover:bg-primary/10`}><Pause size={32} aria-hidden /></button>
                ) : (
                  <button type="button" onClick={main} disabled={busy} aria-label={timer ? 'Go on' : 'Start'} className={`${BIG_BUTTON} bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg shadow-primary/30`}><Play size={32} className="ml-1" aria-hidden /></button>
                )}
                <button type="button" role="switch" aria-checked={focus.sound} aria-label="Sound at the end" onClick={() => setSound(!focus.sound)} className={`${SIDE_BUTTON} ${focus.sound ? '!border-primary/30 !bg-primary/5 !text-primary' : ''}`}>
                  {focus.sound ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
                </button>
              </div>
              {error && <div className="mx-auto mt-6 max-w-md"><Result error={error} /></div>}

              {!timer && (
                <div role="group" aria-label="How long" className="mt-8 flex flex-wrap justify-center gap-2 border-t border-border pt-6">
                  {lengths.map((d) => (
                    <button
                      key={d} type="button" aria-pressed={d === minutes} onClick={() => setLength(d)}
                      className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${d === minutes ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-surface text-foreground hover:border-primary/30'}`}
                    >
                      {d} min{d === rest && ' left today'}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        <div className="min-w-0 space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5" aria-labelledby="focus-for">
            <h2 id="focus-for" className="flex items-center gap-2 font-semibold text-foreground"><Target size={18} className="text-primary" aria-hidden /> What for?</h2>
            <div className="scrollbar-slim -mx-1 mt-4 max-h-80 space-y-2 overflow-y-auto px-1">
              <Choice selected={!habit} disabled={Boolean(timer)} onClick={() => setChosenId(null)}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Sparkles size={18} aria-hidden /></span>
                <span className="min-w-0 flex-1 text-sm font-medium">Free focus</span>
              </Choice>
              {listed.map((h) => (
                <Choice key={h.id} selected={habit?.id === h.id} disabled={Boolean(timer)} onClick={() => setChosenId(h.id)}>
                  <HabitIcon icon={h.icon} color={h.color} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{h.name}</span>
                    <span className="block text-xs text-foreground-muted">
                      {inMinutes(h) ? `${h.amounts.get(today) ?? 0} of ${targetOn(h, today)} min today` : isDone(h, today) ? 'Done today' : 'Ticked when the timer is over'}
                    </span>
                  </span>
                  {isDone(h, today) && <CheckCircle2 size={18} className="shrink-0 text-accent-success" aria-label="Done" />}
                </Choice>
              ))}
            </div>
            {!possible.some(inMinutes) && (
              <p className="mt-4 text-xs text-foreground-muted">A habit counted in minutes gets the minutes of each session. <Link href="/habits/new" className="text-primary hover:underline">Add one</Link></p>
            )}
          </section>
          <Recent />
        </div>
      </div>
    </div>
  )
}

function Over({ over, onAgain }: { over: { habitId: string | null; minutes: number }; onAgain: () => void }) {
  const { habits, today } = useHabits()
  const habit = habits.find((h) => h.id === over.habitId)
  return (
    <div className="flex min-h-96 flex-col items-center justify-center text-center" role="status">
      <span className="mb-6 flex h-24 w-24 animate-fade-in items-center justify-center rounded-full bg-accent-success text-white"><CheckCircle2 size={48} aria-hidden /></span>
      <h2 className="text-2xl font-bold text-foreground">{plural(over.minutes, 'minute')} done</h2>
      <p className="mt-2 text-foreground-muted">
        {!habit ? 'Time for a break.' : inMinutes(habit) ? `${habit.name}: ${habit.amounts.get(today) ?? 0} of ${targetOn(habit, today)} minutes today.` : `${habit.name} is ticked.`}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onAgain} className={MAIN_BUTTON}><Timer size={18} aria-hidden /> Another one</button>
        <Link href="/dashboard" className={PLAIN_BUTTON}>Dashboard</Link>
      </div>
    </div>
  )
}

function Recent() {
  const { focus } = useFocus()
  const { habits, today } = useHabits()
  const [all, setAll] = useState(false)
  const sessions = focus?.sessions ?? []
  return (
    <section className="rounded-2xl border border-border bg-card p-5" aria-labelledby="focus-recent">
      <h2 id="focus-recent" className="flex items-center gap-2 font-semibold text-foreground"><History size={18} className="text-primary" aria-hidden /> Recent</h2>
      {sessions.length ? (
        <ul className="mt-4 space-y-2">
          {sessions.slice(0, all ? undefined : 4).map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-xl bg-surface p-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">{habits.find((h) => h.id === s.habitId)?.name ?? 'Free focus'}</span>
                <span className="block text-xs text-foreground-muted">
                  {dayName(s.day, today)}, {new Date(s.endedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}{!s.finished && ', stopped early'}
                </span>
              </span>
              <span className="shrink-0 text-sm font-medium tabular-nums text-foreground">{s.minutes} min</span>
            </li>
          ))}
        </ul>
      ) : <p className="py-6 text-center text-sm text-foreground-muted">No sessions yet.</p>}
      {sessions.length > 4 && !all && <button type="button" onClick={() => setAll(true)} className="mt-3 w-full rounded-xl py-2 text-sm font-medium text-primary hover:bg-primary/10">Show more</button>}
    </section>
  )
}

function Stat({ icon: Icon, tone, label, value }: { icon: typeof Clock; tone: string; label: string; value: number }) {
  return (
    <div className="flex flex-col rounded-2xl border border-border bg-gradient-to-br from-card to-surface p-4 sm:p-5">
      <dt className="order-last text-xs text-foreground-muted sm:text-sm">{label}</dt>
      <dd className="text-2xl font-bold tabular-nums text-foreground">
        <span className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon size={20} aria-hidden /></span>
        {value.toLocaleString('en-US')}
      </dd>
    </div>
  )
}

function Choice({ selected, disabled, onClick, children }: { selected: boolean; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button" aria-pressed={selected} disabled={disabled} onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left text-foreground transition-colors disabled:cursor-not-allowed ${selected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30 disabled:opacity-50'}`}
    >
      {children}
    </button>
  )
}

function Fullscreen() {
  const [full, setFull] = useState(false)
  const [possible, setPossible] = useState(false)
  useEffect(() => {
    // iPhones cannot do this.
    setPossible(document.fullscreenEnabled === true)
    const look = () => setFull(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', look)
    return () => document.removeEventListener('fullscreenchange', look)
  }, [])
  if (!possible) return null
  const toggle = () => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined)
  return (
    <button type="button" onClick={toggle} aria-label={full ? 'Leave full screen' : 'Full screen'} className="rounded-xl border border-border bg-card p-3 text-foreground transition-colors hover:bg-surface">
      {full ? <Minimize2 size={20} aria-hidden /> : <Maximize2 size={20} aria-hidden />}
    </button>
  )
}

/** The first answer is on its way, or did not come. */
function Loading({ load }: { load: () => Promise<string | undefined> }) {
  const [late, setLate] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), 8000)
    return () => clearTimeout(timer)
  }, [])
  if (!late) return <FocusLoading />
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 text-center">
      <p className="mb-5 text-sm text-foreground-muted">The timer could not be loaded. If one is running, it goes on.</p>
      <button type="button" onClick={() => void load()} className={PLAIN_BUTTON}>Try again</button>
    </div>
  )
}
