'use client'

/**
 * The focus timer, once for the whole app. The server keeps the time: this only shows it, and asks again when it
 * is over. So it goes on when the page is closed, and is the same on every device.
 */

import { usePathname } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '@/components/providers/AuthProvider'
import { useHabits } from '@/components/providers/HabitsProvider'
import { api } from '@/lib/api/client'
import { playChime, readyChime } from '@/lib/focus/chime'
import type { FocusAnswer, Timer } from '@/lib/focus/types'
import { plural } from '@/lib/habits/words'
import type { ApiResponse } from '@/types/api'

/** `endsAt` is by the clock of this device, worked out from the time that was left. */
export type ShownTimer = Timer & { endsAt: number }
type Focus = Omit<FocusAnswer, 'timer'>

interface FocusValue {
  /** Nothing until the server has answered for the first time. */
  focus: Focus | null
  timer: ShownTimer | null
  /** The one that was over while this page was open. */
  over: Pick<Timer, 'id' | 'habitId' | 'minutes'> | null
  closeOver: () => void
  /** These say what went wrong, or nothing when it worked. */
  start: (minutes: number, habitId: string | null) => Promise<string | undefined>
  change: (action: 'pause' | 'resume' | 'stop') => Promise<string | undefined>
  setSound: (sound: boolean) => void
  load: () => Promise<string | undefined>
}

const FocusContext = createContext<FocusValue | null>(null)
export function useFocus(): FocusValue {
  const value = useContext(FocusContext)
  if (!value) throw new Error('useFocus must be used inside FocusProvider')
  return value
}

const RETRY = 10_000

export function FocusProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { reload, say, habits } = useHabits()
  const [focus, setFocus] = useState<Focus | null>(null)
  const [timer, setTimer] = useState<ShownTimer | null>(null)
  const [over, setOver] = useState<FocusValue['over']>(null)
  const now = useRef({ timer, focus, habits, reload, say, page: '', announced: '' })
  const page = usePathname()
  useEffect(() => void Object.assign(now.current, { timer, focus, habits, reload, say, page }))

  /** Sound and message, once for each timer. Also without internet: the server ends it at the same moment. */
  const announce = useCallback((done: ShownTimer) => {
    const { announced, focus, habits, say, page } = now.current
    if (announced === done.id) return
    now.current.announced = done.id
    setOver({ id: done.id, habitId: done.habitId, minutes: done.minutes })
    // Not when somebody comes back to it an hour later.
    if (focus?.sound && Date.now() - done.endsAt < 60_000) playChime()
    const name = habits.find((h) => h.id === done.habitId)?.name
    if (page !== '/focus') say({ kind: 'focus', text: `Your focus time is over: ${plural(done.minutes, 'minute')}${name ? ` for ${name}` : ''}.` })
  }, [])

  const accept = useCallback(({ timer: next, ...rest }: FocusAnswer) => {
    const before = now.current.timer
    if (before && before.id !== next?.id && rest.sessions.some((s) => s.id === before.id && s.finished)) announce(before)
    if (rest.ended || (before?.habitId && !next)) void now.current.reload()
    setFocus(rest)
    setTimer(next && { ...next, endsAt: Date.now() + next.left })
  }, [announce])

  // Answers that arrive in the wrong order would show an older timer.
  const asked = useRef(0)
  const run = useCallback(async (question: () => Promise<ApiResponse<FocusAnswer>>) => {
    const order = ++asked.current
    const { success, data, error } = await question()
    if (!success || !data) return error ?? 'That did not work. Try again.'
    if (order === asked.current) accept(data)
  }, [accept])
  const load = useCallback(() => run(api.focus.load), [run])

  // Another person on this tab gets a timer of their own.
  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    now.current.timer = null
    void load()
    const look = () => document.visibilityState === 'visible' && void load()
    document.addEventListener('visibilitychange', look)
    return () => {
      document.removeEventListener('visibilitychange', look)
      setFocus(null)
      setTimer(null)
      setOver(null)
    }
  }, [userId, load])

  useEffect(() => {
    if (!timer || timer.paused) return
    let wait: ReturnType<typeof setTimeout>
    const look = async () => {
      if (timer.endsAt > Date.now()) return void (wait = setTimeout(look, timer.endsAt - Date.now()))
      // Another device may have paused it, so the server has the last word. Without internet this device has.
      if (await load()) {
        announce(timer)
        wait = setTimeout(look, RETRY)
      }
    }
    wait = setTimeout(look, Math.max(0, timer.endsAt - Date.now()) + 200)
    return () => clearTimeout(wait)
  }, [timer, load, announce])

  const value = useMemo<FocusValue>(() => ({
    focus, timer, over, load,
    closeOver: () => setOver(null),
    start: (minutes, habitId) => {
      readyChime()
      setOver(null)
      return run(() => api.focus.start(minutes, habitId)).then((problem) => {
        // It may be one that runs on another device. Then show that.
        if (problem) void load()
        return problem
      })
    },
    change: async (action) => {
      const { timer } = now.current
      readyChime()
      if (timer) return run(() => api.focus.change(timer.id, action))
    },
    setSound: (sound) => {
      setFocus((focus) => focus && { ...focus, sound })
      readyChime()
      void api.settings.update({ sound })
    },
  }), [focus, timer, over, load, run])

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>
}

/** Whole seconds that are left. Changes every second while the timer counts. */
export function useSecondsLeft(timer: ShownTimer | null): number {
  const seconds = () => (timer ? Math.max(0, Math.ceil((timer.paused ? timer.left : timer.endsAt - Date.now()) / 1000)) : 0)
  const [, tell] = useState(0)
  useEffect(() => {
    if (!timer || timer.paused) return
    const everySecond = setInterval(() => tell((n) => n + 1), 250)
    return () => clearInterval(everySecond)
  }, [timer])
  return seconds()
}

export const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
