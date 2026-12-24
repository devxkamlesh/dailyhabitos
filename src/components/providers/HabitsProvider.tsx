'use client'

/**
 * The habits of the person who is logged in, once for the whole app. Today, the month view, streaks and badges are
 * all worked out from this copy, so one tick changes every number at the same moment.
 *
 * A tick shows at once, is kept on this device, and is sent behind it. Without internet it waits there and is sent
 * later, also after the app was closed.
 */

import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Award, Timer, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '@/components/providers/AuthProvider'
import { api } from '@/lib/api/client'
import { STREAK_BADGES } from '@/lib/badges'
import { dayIn, type Day } from '@/lib/habits/day'
import { keepTick, saveCopy, waitingTicks, type WaitingTick } from '@/lib/habits/device'
import { isDone, streaks, type Streaks } from '@/lib/habits/rules'
import { sendTicks, type SendState } from '@/lib/habits/send'
import { packHabit, unpackHabit, type Habit, type HabitInput, type HabitsAnswer } from '@/lib/habits/types'
import { targetOn } from '@/lib/habits/words'
import type { ApiResponse } from '@/types/api'

export interface Message { kind: 'problem' | 'badge' | 'focus'; text: string }

interface HabitsValue {
  /** In the person's own order, paused ones included. */
  habits: Habit[]
  /** The date where the person is. Changes by itself at midnight. */
  today: Day
  /** Of the days on which everything due was done. */
  streak: Streaks
  /** Badges earned, with the day of each. */
  badges: ReadonlyMap<number, Day>
  tick: (habit: Habit, day: Day, amount: number) => void
  /** Done if it was not, and back to how it was before if it was. */
  toggle: (habit: Habit, day: Day) => void
  saveNote: (habit: Habit, day: Day, note: string) => Promise<string | undefined>
  /** These say what went wrong, or nothing when it worked. */
  create: (habits: HabitInput[]) => Promise<string | undefined>
  update: (id: string, habit: HabitInput) => Promise<string | undefined>
  pause: (id: string, paused: boolean) => Promise<string | undefined>
  remove: (id: string) => Promise<string | undefined>
  order: (ids: string[]) => Promise<string | undefined>
  /** Ticks that are only on this device so far, and why. */
  waiting: { count: number; state: SendState }
  /** Tries to send them now. */
  sendNow: () => Promise<SendState>
  /** Asks the server again, after something else changed the habits. */
  reload: () => Promise<unknown>
  /** Shows a line at the bottom for a few seconds. */
  say: (message: Message) => void
}

/** Background sync is not in every browser, nor in the types. */
type WithSync = ServiceWorkerRegistration & { sync?: { register(tag: string): Promise<void> } }

const HabitsContext = createContext<HabitsValue | null>(null)

export function useHabits(): HabitsValue {
  const value = useContext(HabitsContext)
  if (!value) throw new Error('useHabits must be used inside HabitsProvider')
  return value
}

/** A tick made here, kept so that an answer that was already on its way cannot undo it. */
interface Edit extends WaitingTick { order: number; sent: boolean }

const withAmount = (habits: Habit[], id: string, day: Day, amount: number) =>
  habits.map((habit) => {
    if (habit.id !== id) return habit
    const amounts = new Map(habit.amounts)
    if (amount) amounts.set(day, amount)
    else amounts.delete(day)
    return { ...habit, amounts }
  })

const STALE_AFTER = 30_000
const RETRY_AFTER = [5_000, 15_000, 30_000, 60_000]

interface HabitsProviderProps {
  initial: HabitsAnswer
  /** Used until the browser knows who is logged in, and all the time without internet. */
  person: { name: string; timeZone: string }
  children: ReactNode
}

export function HabitsProvider({ initial, person, children }: HabitsProviderProps) {
  const { user } = useAuth()
  const [habits, setHabits] = useState(() => initial.habits.map(unpackHabit))
  const [savedBadges, setSavedBadges] = useState(initial.badges)
  const [today, setToday] = useState(initial.today)
  const [message, setMessage] = useState<Message | null>(null)
  const edits = useRef(new Map<string, Edit>())
  const count = useRef(0)
  const owner = useRef(initial.accountId)
  const [ownerId, setOwnerId] = useState(initial.accountId)
  const loadedAt = useRef(initial.loadedAt)

  /** Shows what the server sent, with the ticks made since the question was asked on top. */
  const accept = useCallback((answer: HabitsAnswer, askedAt: number) => {
    if (owner.current !== answer.accountId) edits.current.clear()
    owner.current = answer.accountId
    setOwnerId(answer.accountId)
    loadedAt.current = Date.now()
    let next = answer.habits.map(unpackHabit)
    for (const edit of edits.current.values()) {
      if (!edit.sent || edit.order > askedAt) next = withAmount(next, edit.habitId, edit.day, edit.amount)
    }
    setHabits(next)
    setSavedBadges(answer.badges)
  }, [])

  const run = useCallback(async (question: () => Promise<ApiResponse<HabitsAnswer>>) => {
    const askedAt = count.current
    const { success, data, error } = await question()
    if (!success || !data) return error ?? 'That did not work. Try again.'
    accept(data, askedAt)
  }, [accept])

  // The day changes at midnight, and another device may have ticked something in the meantime.
  const timeZone = user?.timeZone ?? person.timeZone
  const name = user?.fullName ?? person.name
  useEffect(() => {
    const look = () => {
      setToday(dayIn(timeZone))
      if (document.visibilityState === 'visible' && Date.now() - loadedAt.current > STALE_AFTER) {
        loadedAt.current = Date.now()
        void run(api.habits.load)
      }
    }
    look()
    const everyMinute = setInterval(() => setToday(dayIn(timeZone)), 60_000)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(everyMinute)
      document.removeEventListener('visibilitychange', look)
    }
  }, [timeZone, run])

  // Somebody else logged in on this tab: never show them the habits that were here before.
  const userId = user?.id
  useEffect(() => {
    if (!userId || userId === owner.current) return
    setHabits([])
    setSavedBadges([])
    void run(api.habits.load)
  }, [userId, run])

  const streak = useMemo(() => streaks(habits, today), [habits, today])
  const badges = useMemo(() => new Map([...streak.reached, ...savedBadges]), [streak, savedBadges])

  const [waiting, setWaiting] = useState<HabitsValue['waiting']>({ count: 0, state: 'sent' })
  const sending = useRef<Promise<SendState> | null>(null)
  const again = useRef(false)
  const tries = useRef(0)

  const sendNow = useCallback((): Promise<SendState> => {
    again.current = true
    sending.current ??= (async () => {
      let state: SendState = 'sent'
      while (again.current) {
        again.current = false
        const accountId = owner.current
        state = await sendTicks(accountId, (results) => {
          if (accountId !== owner.current) return
          let refused = false
          for (const { tick, amount } of results) {
            const edit = edits.current.get(tick.key)
            // Tapped again since: the newer tick is on its way.
            if (edit?.at !== tick.at) continue
            edit.sent = true
            if (amount === null) refused = true
            // Another device changed this day later than we did.
            else if (amount !== tick.amount) setHabits((now) => withAmount(now, tick.habitId, tick.day, amount))
          }
          if (!refused) return
          setMessage({ kind: 'problem', text: 'That tick was not saved. The habit was changed on another device.' })
          void run(api.habits.load)
        })
      }
      sending.current = null
      // Also those that the background script or another tab has sent.
      if (state === 'sent') for (const edit of edits.current.values()) edit.sent = true
      tries.current = state === 'sent' ? 0 : tries.current + 1
      const count = state === 'sent' ? 0 : (await waitingTicks(owner.current)).length
      setWaiting({ count, state })
      // Where the browser can do it, the background script sends them even after the app was closed.
      if (count) void navigator.serviceWorker?.getRegistration().then((r) => (r as WithSync | undefined)?.sync?.register('ticks')).catch(() => undefined)
      return state
    })()
    return sending.current
  }, [run])

  // Ticks from the last time, when there was no internet.
  useEffect(() => {
    let here = true
    void waitingTicks(ownerId).then((ticks) => {
      if (!here || !ticks.length) return
      const missed = ticks.filter((tick) => !edits.current.has(tick.key))
      for (const tick of missed) edits.current.set(tick.key, { ...tick, order: 0, sent: false })
      setHabits((now) => missed.reduce((habits, tick) => withAmount(habits, tick.habitId, tick.day, tick.amount), now))
      void sendNow()
    })
    return () => {
      here = false
    }
  }, [ownerId, sendNow])

  useEffect(() => {
    if (!waiting.count) return
    const timer = setTimeout(sendNow, RETRY_AFTER[Math.min(tries.current, RETRY_AFTER.length) - 1] ?? RETRY_AFTER[0])
    const back = () => document.visibilityState === 'visible' && void sendNow()
    window.addEventListener('online', back)
    document.addEventListener('visibilitychange', back)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('online', back)
      document.removeEventListener('visibilitychange', back)
    }
  }, [waiting, sendNow])

  // A reminder was ticked from the notification.
  useEffect(() => {
    const changed = (event: MessageEvent) => event.data === 'habits-changed' && void sendNow().then(() => run(api.habits.load))
    navigator.serviceWorker?.addEventListener('message', changed)
    return () => navigator.serviceWorker?.removeEventListener('message', changed)
  }, [run, sendNow])

  // The copy for the next time there is no internet. Not after logging out, while this page is still going away: then
  // it would bring back what logging out has just removed.
  const wasLoggedIn = useRef(false)
  useEffect(() => {
    if (userId ? userId !== owner.current : wasLoggedIn.current) return
    wasLoggedIn.current = Boolean(userId)
    const accountId = owner.current
    const timer = setTimeout(() => void saveCopy({
      accountId, name, timeZone, loadedAt: loadedAt.current, today, habits: habits.map(packHabit), badges: savedBadges,
    }), 300)
    return () => clearTimeout(timer)
  }, [userId, name, timeZone, today, habits, savedBadges])

  const lastAt = useRef(0)
  const tick = useCallback((habit: Habit, day: Day, amount: number) => {
    // Never the same number twice, because it says which of two taps was later.
    const at = (lastAt.current = Math.max(Date.now(), lastAt.current + 1))
    const accountId = owner.current
    const waitingTick: WaitingTick = { key: `${accountId} ${habit.id} ${day}`, accountId, habitId: habit.id, day, amount, at }
    edits.current.set(waitingTick.key, { ...waitingTick, order: ++count.current, sent: false })
    void keepTick(waitingTick).then(sendNow)

    const next = withAmount(habits, habit.id, day, amount)
    setHabits((now) => withAmount(now, habit.id, day, amount))
    const earned = STREAK_BADGES.findLast((b) => !badges.has(b.days) && streaks(next, today).reached.has(b.days))
    if (earned) setMessage({ kind: 'badge', text: `${earned.days} days in a row. You earned the ${earned.name} badge.` })
  }, [habits, badges, today, sendNow])

  const partly = useRef(new Map<string, number>())
  const toggle = useCallback((habit: Habit, day: Day) => {
    const key = `${habit.id} ${day}`
    if (isDone(habit, day)) return tick(habit, day, partly.current.get(key) ?? 0)
    partly.current.set(key, habit.amounts.get(day) ?? 0)
    tick(habit, day, targetOn(habit, day))
  }, [tick])

  const value = useMemo<HabitsValue>(() => ({
    habits, today, streak, badges, tick, toggle, waiting, sendNow, say: setMessage,
    // What waits on this device first, or the answer would be without it.
    reload: () => sendNow().then(() => run(api.habits.load)),
    saveNote: async (habit, day, note) => {
      const { success, error } = await api.habits.note(habit.id, day, note)
      return success ? undefined : (error ?? 'That note was not saved. Try again.')
    },
    create: (inputs) => run(() => api.habits.create(inputs)),
    update: (id, input) => run(() => api.habits.update(id, input)),
    pause: (id, paused) => run(() => api.habits.pause(id, paused)),
    remove: (id) => run(() => api.habits.remove(id)),
    order: (ids) => {
      setHabits((now) => ids.flatMap((id) => now.find((h) => h.id === id) ?? []))
      return run(() => api.habits.order(ids))
    },
  }), [habits, today, streak, badges, tick, toggle, waiting, sendNow, run])

  return (
    <HabitsContext.Provider value={value}>
      {children}
      <MessageLine message={message} onClose={() => setMessage(null)} />
    </HabitsContext.Provider>
  )
}

function MessageLine({ message, onClose }: { message: Message | null; onClose: () => void }) {
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => close.current(), 7000)
    return () => clearTimeout(timer)
  }, [message])

  const Icon = message?.kind === 'badge' ? Award : message?.kind === 'focus' ? Timer : AlertCircle
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-20 z-[60] flex justify-center lg:bottom-6" role="status">
      <AnimatePresence>
        {message && (
          <motion.div
            key={message.text}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl border border-border bg-background p-3 pl-4 shadow-xl"
          >
            <Icon className={`h-5 w-5 shrink-0 ${message.kind === 'problem' ? 'text-accent-error' : 'text-accent-success'}`} aria-hidden />
            <p className="text-sm text-foreground">{message.text}</p>
            <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-foreground-muted hover:text-foreground">
              <X className="h-4 w-4" aria-hidden />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
