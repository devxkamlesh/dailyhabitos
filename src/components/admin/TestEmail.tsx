'use client'

import { Send } from 'lucide-react'
import { PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { useChange } from './useChange'

export function TestEmail({ to }: { to: string }) {
  const { busy, error, done, change } = useChange()
  return (
    <div className="mt-3 space-y-3">
      <Result error={error} done={done} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" disabled={busy !== null} onClick={() => change('test', 'Sent. If it does not arrive within a few minutes, look in spam.', 'POST', 'test-email')} className={`${PLAIN_BUTTON} !px-4 !py-2.5`}>
          <Send className="h-4 w-4" aria-hidden />{busy ? 'Sending...' : 'Send a test email'}
        </button>
        <span className="min-w-0 text-sm text-foreground-muted [overflow-wrap:anywhere]">to {to}</span>
      </div>
    </div>
  )
}
