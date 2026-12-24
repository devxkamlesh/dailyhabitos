'use client'

import { Pause, Timer } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { clock, useFocus, useSecondsLeft } from '@/components/providers/FocusProvider'

/** The timer in the top bar, on every page but its own. */
export function RunningTimer() {
  const { timer } = useFocus()
  const left = useSecondsLeft(timer)
  if (usePathname() === '/focus' || !timer) return null
  const Icon = timer.paused ? Pause : Timer
  return (
    <Link
      href="/focus" aria-label={`Focus timer, ${timer.paused ? 'paused' : 'running'}`}
      className="flex h-10 items-center gap-2 rounded-xl bg-primary/10 px-3 text-sm font-medium tabular-nums text-primary transition-colors hover:bg-primary/20"
    >
      <Icon className="h-4 w-4" aria-hidden /> {clock(left)}
    </Link>
  )
}
