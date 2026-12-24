'use client'

/**
 * The habits of the person who is logged in, once for the whole app. Today, the month view, streaks and badges are
 * all worked out from this copy, so one tick changes every number at the same moment.
 *
 * A tick shows at once and is sent behind it. If it cannot be saved it is put back, and a message says so.
 */

import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Award, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '@/components/providers/AuthProvider'
import { api } from '@/lib/api/client'
import { STREAK_BADGES } from '@/lib/badges'
import { dayIn, type Day } from '@/lib/habits/day'
import { isDone, streaks, type Streaks } from '@/lib/habits/rules'
import { unpackHabit, type Habit, type HabitInput, type HabitsAnswer } from '@/lib/habits/types'
import { targetOn } from '@/lib/habits/words'
import type { ApiResponse } from '@/types/api'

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
}

const HabitsContext = createContext<HabitsValue | null>(null)

export function useHabits(): HabitsValue {
  const value = useContext(HabitsContext)
  if (!value) throw new Error('useHabits must be used inside HabitsProvider')
  return value
}

/** A tick made here, kept so that an answer that was already on its way cannot undo it. */
interface Edit { habitId: string; day: Day; amount: number; /** What the server has. */ saved: number; order: number; sending: boolean }

const withAmount = (habits: Habit[], id: string, day: Day, amount: number) =>
  habits.map((habit) => {
    if (habit.id !== id) return habit
    const amounts = new Map(habit.amounts)
    if (amount) amounts.set(day, amount)
    else amounts.delete(day)
    return { ...habit, amounts }
  })

const STALE_AFTER = 30_000

export function HabitsProvider({ initial, children }: { initial: HabitsAnswer; children: ReactNode }) {
  const { user } = useAuth()
  const [habits, setHabits] = useState(() => initial.habits.map(unpackHabit))
  const [savedBadges, setSavedBadges] = useState(initial.badges)
  const [today, setToday] = useState(initial.today)
  const [message, setMessage] = useState<{ kind: 'problem' | 'badge'; text: string } | null>(null)
  const edits = useRef(new Map<string, Edit>())
  const count = useRef(0)
  const owner = useRef(initial.accountId)
  const loadedAt = useRef(initial.loadedAt)

  /** Shows what the server sent, with the ticks made since the question was asked on top. */
  const accept = useCallback((answer: HabitsAnswer, askedAt: number) => {
    if (owner.current !== answer.accountId) edits.current.clear()
    owner.current = answer.accountId
    loadedAt.current = Date.now()
    let next = answer.habits.map(unpackHabit)
    for (const edit of edits.current.values()) {
      if (edit.sending || edit.order > askedAt) next = withAmount(next, edit.habitId, edit.day, edit.amount)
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
  const timeZone = user?.timeZone
  useEffect(() => {
    const look = () => {
      if (timeZone) setToday(dayIn(timeZone))
      if (document.visibilityState === 'visible' && Date.now() - loadedAt.current > STALE_AFTER) {
        loadedAt.current = Date.now()
        void run(api.habits.load)
      }
    }
    look()
    const everyMinute = setInterval(() => timeZone && setToday(dayIn(timeZone)), 60_000)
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

  /** Sends the changes to one day one after the other, so that quick taps cannot overtake each other. */
  const send = useCallback(async (key: string, edit: Edit) => {
    edit.sending = true
    while (edit.saved !== edit.amount) {
      const { amount } = edit
      const { success, error } = await api.habits.tick(edit.habitId, edit.day, { amount })
      if (success) {
        edit.saved = amount
        continue
      }
      edit.amount = edit.saved
      edits.current.delete(key)
      setHabits((now) => withAmount(now, edit.habitId, edit.day, edit.saved))
      setMessage({ kind: 'problem', text: `That tick was not saved. ${error ?? 'Try again.'}` })
    }
    edit.sending = false
  }, [])

  const tick = useCallback((habit: Habit, day: Day, amount: number) => {
    const key = `${habit.id} ${day}`
    const before = habit.amounts.get(day) ?? 0
    const edit = edits.current.get(key) ?? { habitId: habit.id, day, amount: before, saved: before, order: 0, sending: false }
    edit.amount = amount
    edit.order = ++count.current
    edits.current.set(key, edit)
    if (!edit.sending) void send(key, edit)

    const next = withAmount(habits, habit.id, day, amount)
    setHabits((now) => withAmount(now, habit.id, day, amount))
    const earned = STREAK_BADGES.findLast((b) => !badges.has(b.days) && streaks(next, today).reached.has(b.days))
    if (earned) setMessage({ kind: 'badge', text: `${earned.days} days in a row. You earned the ${earned.name} badge.` })
  }, [habits, badges, today, send])

  const partly = useRef(new Map<string, number>())
  const toggle = useCallback((habit: Habit, day: Day) => {
    const key = `${habit.id} ${day}`
    if (isDone(habit, day)) return tick(habit, day, partly.current.get(key) ?? 0)
    partly.current.set(key, habit.amounts.get(day) ?? 0)
    tick(habit, day, targetOn(habit, day))
  }, [tick])

  const value = useMemo<HabitsValue>(() => ({
    habits, today, streak, badges, tick, toggle,
    saveNote: async (habit, day, note) => {
      const { success, error } = await api.habits.tick(habit.id, day, { note })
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
  }), [habits, today, streak, badges, tick, toggle, run])

  return (
    <HabitsContext.Provider value={value}>
      {children}
      <Message message={message} onClose={() => setMessage(null)} />
    </HabitsContext.Provider>
  )
}

function Message({ message, onClose }: { message: { kind: 'problem' | 'badge'; text: string } | null; onClose: () => void }) {
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => close.current(), 7000)
    return () => clearTimeout(timer)
  }, [message])

  const Icon = message?.kind === 'badge' ? Award : AlertCircle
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
            <Icon className={`h-5 w-5 shrink-0 ${message.kind === 'badge' ? 'text-accent-success' : 'text-accent-error'}`} aria-hidden />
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
