'use client'

import { CloudOff } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { MonthTracker } from '@/components/features/habits/MonthTracker'
import { TodayHabits } from '@/components/features/dashboard/TodayHabits'
import { PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { SyncNotice } from '@/components/layout/SyncNotice'
import { HabitsProvider, useHabits } from '@/components/providers/HabitsProvider'
import { Logo } from '@/components/shared/Logo'
import { dayIn } from '@/lib/habits/day'
import { readCopy, type SavedCopy } from '@/lib/habits/device'

const LOOK_EVERY = 5_000

/** Whether our server answers. The browser only knows that there is some network, not that it leads anywhere. */
const isBack = () =>
  navigator.onLine
    ? fetch('/api/auth/me', { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then((r) => r.ok, () => false)
    : Promise.resolve(false)

const always = async () => true
const openApp = () => window.location.replace('/dashboard')

/** The app without internet: ticking today and any day before, from the copy on this device. */
export function OfflineApp() {
  const [copy, setCopy] = useState<SavedCopy | null>()
  useEffect(() => void readCopy().then((found) => setCopy(found ?? null)), [])

  if (copy === undefined) return null
  if (!copy?.habits.length) {
    return (
      <Shell>
        <GoBack ready={always} />
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <CloudOff className="h-10 w-10 text-foreground-muted" aria-hidden />
          <h1 className="text-xl font-semibold text-foreground">No internet</h1>
          <p className="max-w-sm text-sm text-foreground-muted">
            Your habits are not on this device yet. Open Habitos once while you are online, and after that it also works without internet.
          </p>
          <button type="button" onClick={openApp} className={PLAIN_BUTTON}>Try again</button>
        </div>
      </Shell>
    )
  }
  return (
    <HabitsProvider initial={{ ...copy, today: dayIn(copy.timeZone) }} person={copy}>
      <Habits />
    </HabitsProvider>
  )
}

function Habits() {
  const { sendNow } = useHabits()
  // Ticks first, so that the real page shows them at once. Somebody who is typing is left alone.
  const ready = useCallback(async () => !document.querySelector('[role=dialog]') && (await sendNow()) !== 'offline', [sendNow])
  return (
    <Shell notice={<SyncNotice />}>
      <GoBack ready={ready} />
      <h1 className="sr-only">Your habits, without internet</h1>
      <TodayHabits />
      <MonthTracker />
      <p className="pb-6 text-center text-xs text-foreground-muted">The rest of Habitos opens by itself when you are back online.</p>
    </Shell>
  )
}

function Shell({ notice, children }: { notice?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="flex h-14 items-center justify-center border-b border-border"><Logo /></header>
      {notice}
      <main className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">{children}</main>
    </div>
  )
}

/** Opens the real app once the server answers again. */
function GoBack({ ready }: { ready: () => Promise<boolean> }) {
  useEffect(() => {
    let looking = false
    const look = async () => {
      if (looking || document.visibilityState !== 'visible') return
      looking = true
      if ((await isBack()) && (await ready())) openApp()
      looking = false
    }
    void look()
    const timer = setInterval(look, LOOK_EVERY)
    window.addEventListener('online', look)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', look)
      document.removeEventListener('visibilitychange', look)
    }
  }, [ready])
  return null
}
