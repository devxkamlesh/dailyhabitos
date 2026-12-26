'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { api } from '@/lib/api/client'

/** Sends one change at a time, says how it went, and then shows the page as it is now. */
export function useChange() {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  // Until the page is new, its buttons still belong to how it was before.
  const [refreshing, refresh] = useTransition()

  // The React inside Next.js 16.1 sometimes has the new page ready and does not show it until something else on the
  // page changes. So something changes. Check whether this is still needed after updating Next.js.
  const [, wake] = useState(0)
  useEffect(() => {
    if (!refreshing) return
    const timer = setInterval(() => wake((n) => n + 1), 200)
    return () => clearInterval(timer)
  }, [refreshing])
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  /** `name` says which button is busy, and `then` what to say when it worked. Null when it did not. */
  const change = async <T,>(name: string, then: string | null, ...request: Parameters<typeof api.admin>): Promise<T | null> => {
    setBusy(name)
    setError(null)
    setDone(null)
    const result = await api.admin<T>(...request)
    setBusy(null)
    if (!result.success) {
      setError(result.error ?? 'That did not work. Try again.')
      return null
    }
    setDone(then)
    refresh(() => router.refresh())
    return result.data as T
  }
  return { busy: busy ?? (refreshing ? 'refresh' : null), error, done, change }
}
