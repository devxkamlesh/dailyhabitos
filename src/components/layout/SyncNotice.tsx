'use client'

import { CloudOff, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useHabits } from '@/components/providers/HabitsProvider'
import { plural } from '@/lib/habits/words'
import { Notice } from './AccountNotices'

/** Says that there is no internet, and how many ticks wait for it. */
export function SyncNotice() {
  const { waiting, sendNow } = useHabits()
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    const look = () => setOffline(!navigator.onLine)
    look()
    window.addEventListener('online', look)
    window.addEventListener('offline', look)
    return () => {
      window.removeEventListener('online', look)
      window.removeEventListener('offline', look)
    }
  }, [])

  const count = waiting.count
  if (!offline && !count) return null
  const kept = count === 1 ? '1 tick is kept on this device and sent' : `${plural(count, 'tick')} are kept on this device and sent`
  if (offline || waiting.state === 'offline') {
    return <Notice icon={CloudOff}>No internet. {count ? `${kept} when you are back online.` : 'You can still tick. It is saved when you are back online.'}</Notice>
  }
  return <Notice icon={RefreshCw} action="Try now" onAction={sendNow}>Habitos has a problem right now. {kept} as soon as it works again.</Notice>
}
