'use client'

import { PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { useChange } from './useChange'

export function TestEmail() {
  const { busy, error, done, change } = useChange()
  return (
    <div className="space-y-4">
      <Result error={error} done={done} />
      <button type="button" disabled={busy !== null} onClick={() => change('test', 'Sent. If it does not arrive within a few minutes, look in spam.', 'POST', 'test-email')} className={PLAIN_BUTTON}>
        {busy ? 'Sending...' : 'Send it'}
      </button>
    </div>
  )
}
