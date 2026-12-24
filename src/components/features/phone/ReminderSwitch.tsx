'use client'

import Link from 'next/link'
import { useState } from 'react'
import { MAIN_BUTTON, PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { useAuth } from '@/components/providers/AuthProvider'
import { api } from '@/lib/api/client'
import { turnOffReminders, turnOnReminders, usePhone } from '@/lib/phone'

const TEXT = 'text-sm text-foreground-muted'

/** Turns notifications on for this browser. In the habit form (`short`) it disappears once they are on. */
export function ReminderSwitch({ short }: { short?: boolean }) {
  const { user } = useAuth()
  const { reminders } = usePhone()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ error?: string; done?: string }>({})

  const run = async (action: () => Promise<{ error?: string; done?: string }>) => {
    setBusy(true)
    setResult({})
    setResult(await action())
    setBusy(false)
  }

  if (reminders === 'unknown' || (short && reminders === 'on')) return null
  if (reminders === 'unsupported') return <p className={TEXT}>This browser cannot show reminders. Try Chrome, Edge, Firefox or Safari.</p>
  if (reminders === 'needs-home-screen') {
    return (
      <p className={TEXT}>
        An iPhone or iPad only shows reminders for apps on the home screen. That is Apple&apos;s rule.{' '}
        {short ? <Link href="/settings?section=phone" className="text-primary hover:underline">See how to add Habitos</Link> : 'Add Habitos with the steps above, and open it from there.'}
      </p>
    )
  }
  if (reminders === 'blocked') {
    return <p className={TEXT}>Notifications from Habitos are blocked on this device. Allow them in the settings of your browser or phone, then load this page again.</p>
  }

  return (
    <div className="space-y-3">
      <Result {...result} />
      {reminders === 'off' ? (
        <>
          {short && <p className={TEXT}>This device does not show reminders yet.</p>}
          <button
            type="button" disabled={busy || !user} className={short ? PLAIN_BUTTON : MAIN_BUTTON}
            onClick={() => user && run(async () => ({ error: await turnOnReminders(user.id) }))}
          >
            {busy ? 'One moment' : 'Turn on for this device'}
          </button>
        </>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button
            type="button" disabled={busy} className={PLAIN_BUTTON}
            onClick={() => run(async () => {
              const { success, error } = await api.reminders.test()
              return success ? { done: 'Sent. It should show up in a few seconds.' } : { error }
            })}
          >
            Send a test
          </button>
          <button type="button" disabled={busy} className={PLAIN_BUTTON} onClick={() => run(async () => ({ error: await turnOffReminders() }))}>
            Turn off for this device
          </button>
        </div>
      )}
    </div>
  )
}
