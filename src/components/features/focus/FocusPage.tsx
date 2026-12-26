'use client'

import { CheckCircle2, Hourglass, Maximize2, Minimize2, Pause, Play, Sparkles, Square, Timer, Volume2, VolumeX } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react'
import { HabitIcon } from '@/components/features/habits/HabitIcon'
import { MAIN_BUTTON, PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { clock, useFocus, useSecondsLeft } from '@/components/providers/FocusProvider'
import { useHabits } from '@/components/providers/HabitsProvider'
import { useDialog } from '@/components/ui/dialog'
import { DURATIONS, inMinutes, isTimed, MAX_MINUTES } from '@/lib/focus/types'
import { addDays } from '@/lib/habits/day'
import { dayResult, isDone } from '@/lib/habits/rules'
import type { Habit } from '@/lib/habits/types'
import { dayName, hours, isPaused, plural, shortDay, targetOn, weekdayName } from '@/lib/habits/words'
import FocusLoading from '@/app/(app)/focus/loading'
import { Dial } from './Dial'

const CARD = 'min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6'
const LARGE = '!rounded-full !px-8 !py-4 !text-base'
const ROUND = 'flex h-11 w-11 items-center justify-center rounded-full text-foreground-muted transition-colors hover:bg-foreground/5 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary'
const time = (at: number | string) => new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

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
  const card = useRef<HTMLElement>(null)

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
    // The question would be behind a timer that fills the screen.
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined)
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
  const choose = (id: string | null) => {
    setChosenId(id)
    closeOver()
  }

  // After a click the button would keep the space bar for itself. With the keyboard it has to stay where it is.
  const release = (event: MouseEvent) => event.detail > 0 && (event.target as Element).closest('button')?.blur()

  return (
    <div onClick={release} className="mx-auto max-w-6xl space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Focus timer</h1>
        <p className="text-sm text-foreground-muted">It goes on when you close the app.</p>
      </div>

      {/* Once it runs there is nothing left to choose, so the timer gets all the room. */}
      <div className={`grid gap-6 ${timer ? '' : 'lg:grid-cols-[minmax(0,1fr)_21rem]'}`}>
        {!timer && <WhatFor habits={possible} listed={listed} chosen={habit} onChoose={choose} />}

        <section
          ref={card} aria-label="Timer"
          className={`group relative flex min-w-0 flex-col items-center justify-center overflow-hidden rounded-2xl border border-border bg-card px-4 pb-6 text-center sm:px-8 sm:pb-8 sm:pt-16 lg:order-first ${timer || over ? 'pt-16' : 'pt-5'} [&:fullscreen]:rounded-none [&:fullscreen]:border-0 [&:fullscreen]:bg-background`}
        >
          <div className="absolute right-3 top-3 flex gap-1">
            <button type="button" role="switch" aria-checked={focus.sound} aria-label="Sound at the end" title={`Sound at the end: ${focus.sound ? 'on' : 'off'}`} onClick={() => setSound(!focus.sound)} className={ROUND}>
              {focus.sound ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
            </button>
            <Fullscreen card={card} />
          </div>

          {over && !timer ? <Over over={over} onAgain={() => choose(over.habitId)} /> : (
            <>
              {/* On a phone the choice is right above. */}
              <div className={`mb-6 max-w-full items-center gap-3 ${timer ? 'flex' : 'hidden sm:flex'}`}>
                {habit ? <HabitIcon icon={habit.icon} color={habit.color} /> : <FreeIcon />}
                <div className="min-w-0 text-left">
                  <h2 className="truncate text-lg font-semibold text-foreground">{habit?.name ?? 'Free focus'}</h2>
                  <p className="truncate text-sm text-foreground-muted">{habit ? <Progress habit={habit} /> : 'For anything you like'}</p>
                </div>
              </div>

              <Dial minutes={minutes} seconds={timer ? left : minutes * 60} running={Boolean(timer && !timer.paused)} paused={Boolean(timer?.paused)}>
                {!timer ? 'Ready to start' : timer.paused ? 'Paused' : `Until ${time(timer.endsAt)}`}
              </Dial>

              {!timer && (
                <div role="group" aria-label="How long" className="mt-4 flex flex-wrap justify-center gap-1.5 sm:mt-6 sm:gap-2">
                  {lengths.map((d) => (
                    <button
                      key={d} type="button" aria-pressed={d === minutes} onClick={() => setLength(d)}
                      className={`min-h-11 rounded-full border px-3 sm:px-4 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${d === minutes ? 'border-primary bg-primary/10 text-primary' : 'border-border text-foreground-muted hover:border-primary/40 hover:text-foreground'}`}
                    >
                      {d} min{d === rest && ' left today'}
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:mt-6">
                {timer && <button type="button" onClick={stop} disabled={busy} className={`${PLAIN_BUTTON} ${LARGE}`}><Square size={18} aria-hidden /> Stop</button>}
                <button type="button" onClick={main} disabled={busy} className={`${MAIN_BUTTON} ${LARGE}`}>
                  {timer && !timer.paused ? <><Pause size={20} aria-hidden /> Pause</> : <><Play size={20} aria-hidden /> {timer ? 'Go on' : 'Start'}</>}
                </button>
              </div>
              <p className="mt-4 hidden text-xs text-foreground-muted lg:block">Or press the space bar</p>
              {error && <div className="mt-6 w-full max-w-md"><Result error={error} /></div>}
            </>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Week />
        <Recent />
      </div>
    </div>
  )
}

const FreeIcon = () => <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Sparkles size={18} aria-hidden /></span>

/** What the session will do for a habit, or has done already. */
function Progress({ habit }: { habit: Habit }) {
  const { today } = useHabits()
  if (inMinutes(habit)) return <>{(habit.amounts.get(today) ?? 0).toLocaleString('en-US')} of {targetOn(habit, today).toLocaleString('en-US')} min today</>
  return <>{isDone(habit, today) ? 'Done today' : 'Ticked at the end'}</>
}

/** A row to swipe above the timer on a phone, and a list beside it on a computer. */
function WhatFor({ habits, listed, chosen, onChoose }: { habits: Habit[]; listed: Habit[]; chosen: Habit | undefined; onChoose: (id: string | null) => void }) {
  const { today } = useHabits()
  const row = useRef<HTMLDivElement>(null)
  // The one from the link may be further along the row.
  useEffect(() => {
    const [box, button] = [row.current, row.current?.querySelector<HTMLElement>('[aria-pressed=true]')]
    if (box && button) box.scrollTo({ left: button.offsetLeft - box.offsetLeft - 20, top: button.offsetTop - box.offsetTop - 8 })
  }, [])

  const choice = (selected: boolean) =>
    `flex w-56 shrink-0 items-center gap-3 rounded-xl border p-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary lg:w-full ${selected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`
  return (
    <section className={`${CARD} flex flex-col`} aria-labelledby="focus-for">
      <h2 id="focus-for" className="font-semibold text-foreground">What for?</h2>
      <div ref={row} className="scrollbar-slim -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-2 sm:-mx-6 sm:px-6 lg:max-h-[30rem] lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden">
        <button type="button" aria-pressed={!chosen} onClick={() => onChoose(null)} className={choice(!chosen)}>
          <FreeIcon />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-foreground">Free focus</span>
            <span className="block text-xs text-foreground-muted">For anything you like</span>
          </span>
        </button>
        {listed.map((habit) => (
          <button key={habit.id} type="button" aria-pressed={chosen?.id === habit.id} onClick={() => onChoose(habit.id)} className={choice(chosen?.id === habit.id)}>
            <HabitIcon icon={habit.icon} color={habit.color} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">{habit.name}</span>
              <span className="block truncate text-xs text-foreground-muted"><Progress habit={habit} /></span>
            </span>
            {isDone(habit, today) && <CheckCircle2 size={18} className="shrink-0 text-accent-success" aria-hidden />}
          </button>
        ))}
      </div>
      {!habits.some(inMinutes) && (
        <p className="mt-3 text-xs text-foreground-muted">A habit counted in minutes gets the minutes of each session. <Link href="/habits/new" className="text-primary underline underline-offset-4">Add one</Link></p>
      )}
    </section>
  )
}

function Over({ over, onAgain }: { over: { habitId: string | null; minutes: number }; onAgain: () => void }) {
  const { habits, today } = useHabits()
  const habit = habits.find((h) => h.id === over.habitId)
  return (
    <div className="flex min-h-96 flex-col items-center justify-center" role="status">
      <span className="mb-6 flex h-24 w-24 animate-fade-in items-center justify-center rounded-full bg-accent-success/15 text-accent-success ring-8 ring-accent-success/10"><CheckCircle2 size={48} aria-hidden /></span>
      <h2 className="text-3xl font-bold text-foreground">{plural(over.minutes, 'minute')} done</h2>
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

/** Minutes on each of the last 7 days. */
function Week() {
  const { focus } = useFocus()
  const { today } = useHabits()
  if (!focus) return null
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((day) => ({ day, minutes: focus.days.find((d) => d.day === day)?.minutes ?? 0 }))
  const most = Math.max(...days.map((d) => d.minutes), 1)
  return (
    <section className={CARD} aria-labelledby="focus-week">
      <h2 id="focus-week" className="font-semibold text-foreground">Last 7 days</h2>
      <p className="text-sm text-foreground-muted">
        {focus.week ? `${hours(focus.week)} in all.` : 'Your minutes show here after the first session.'} {focus.today.sessions > 0 && `Today ${hours(focus.today.minutes)} in ${plural(focus.today.sessions, 'session')}.`}
      </p>
      <ul className="mt-5 grid grid-cols-7 gap-2">
        {days.map(({ day, minutes }) => (
          <li key={day} title={`${shortDay(day)}: ${hours(minutes)}`} className="flex flex-col items-center gap-2 text-xs">
            <span className="sr-only">{shortDay(day)}: {hours(minutes)}</span>
            <span className={`flex w-full flex-col items-center justify-end gap-1.5 ${focus.week ? 'h-32 lg:h-48' : 'h-16'}`} aria-hidden>
              {minutes > 0 && <span className="tabular-nums text-foreground-muted">{minutes}</span>}
              <i className={`block w-full max-w-9 rounded-t ${minutes ? (day === today ? 'bg-primary' : 'bg-primary/45') : 'bg-foreground/10'}`} style={{ height: minutes ? `${Math.max(4, (minutes / most) * 80)}%` : 3 }} />
            </span>
            <span className={day === today ? 'font-semibold text-primary' : 'text-foreground-muted'} aria-hidden>{day === today ? 'Today' : weekdayName(day)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Recent() {
  const { focus } = useFocus()
  const { habits, today } = useHabits()
  const [all, setAll] = useState(false)
  const sessions = focus?.sessions ?? []
  return (
    <section className={CARD} aria-labelledby="focus-recent">
      <h2 id="focus-recent" className="font-semibold text-foreground">Recent</h2>
      {sessions.length ? (
        <ul className="mt-2 divide-y divide-border">
          {sessions.slice(0, all ? undefined : 4).map((s) => {
            const habit = habits.find((h) => h.id === s.habitId)
            return (
              <li key={s.id} className="flex items-center gap-3 py-2.5">
                {habit ? <HabitIcon icon={habit.icon} color={habit.color} /> : <FreeIcon />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{habit?.name ?? 'Free focus'}</span>
                  <span className="block text-xs text-foreground-muted">{dayName(s.day, today)}, {time(s.endedAt)}{!s.finished && ', stopped early'}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{s.minutes} min</span>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-3 py-10 text-center text-sm text-foreground-muted"><Hourglass size={24} aria-hidden /> No sessions yet.</div>
      )}
      {sessions.length > 4 && !all && <button type="button" onClick={() => setAll(true)} className="mt-2 w-full rounded-xl py-2.5 text-sm font-medium text-primary hover:bg-primary/10">Show more</button>}
    </section>
  )
}

/** Only the timer, on the whole screen. */
function Fullscreen({ card }: { card: RefObject<HTMLElement | null> }) {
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
  const label = full ? 'Leave full screen' : 'Full screen'
  const toggle = () => void (full ? document.exitFullscreen() : card.current?.requestFullscreen())?.catch(() => undefined)
  return <button type="button" onClick={toggle} aria-label={label} title={label} className={ROUND}>{full ? <Minimize2 size={20} aria-hidden /> : <Maximize2 size={20} aria-hidden />}</button>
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
