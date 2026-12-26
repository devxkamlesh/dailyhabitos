'use client'

import { RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'

export function CheckAgain() {
  const router = useRouter()
  const [busy, start] = useTransition()
  return (
    <button type="button" disabled={busy} onClick={() => start(() => router.refresh())} className={`${PLAIN_BUTTON} shrink-0`}>
      <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} aria-hidden />{busy ? 'Checking...' : 'Check again'}
    </button>
  )
}
