'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { api } from '@/lib/api/client'
import type { AuthUser } from '@/types/api'
import { Field, MAIN_BUTTON, PLAIN_BUTTON, RED_BUTTON, Result, SettingBlock } from './SettingBlock'

export function AccountDeletion({ user: { deleteAt, timeZone }, hasPassword, onChanged }: { user: AuthUser; hasPassword: boolean; onChanged: () => void }) {
  const [asking, setAsking] = useState(false)
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async (request: Promise<{ success: boolean; error?: string }>) => {
    setBusy(true)
    const result = await request
    setBusy(false)
    setConfirm('')
    setError(result.success ? null : result.error ?? 'That did not work. Try again.')
    if (!result.success) return
    setAsking(false)
    onChanged()
  }

  if (deleteAt) {
    const date = new Date(deleteAt).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone })
    return (
      <SettingBlock icon={Trash2} tone="red" title="Your account will be deleted" text={`Everything goes on ${date}. Until then you can keep using the app or change your mind.`}>
        <Result error={error} />
        <button type="button" disabled={busy} onClick={() => run(api.settings.keepAccount())} className={MAIN_BUTTON}>
          {busy ? 'Saving...' : 'Keep my account'}
        </button>
      </SettingBlock>
    )
  }

  return (
    <SettingBlock
      icon={Trash2} tone="red" title="Delete my account"
      text="You have 7 days to change your mind. Then your habits, journal and settings are deleted for good."
      action={!asking && <button type="button" onClick={() => setAsking(true)} aria-label="Delete my account" className={`${PLAIN_BUTTON} text-accent-error`}>Delete</button>}
    >
      {asking && (
        <form onSubmit={(event) => { event.preventDefault(); void run(api.settings.deleteAccount(confirm)) }} className="space-y-4">
          <Field
            label={hasPassword ? 'Your password' : 'Type your email address to confirm'}
            type={hasPassword ? 'password' : 'email'}
            autoComplete={hasPassword ? 'current-password' : 'off'}
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            autoFocus
            disabled={busy}
          />
          <Result error={error} />
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy || !confirm} className={RED_BUTTON}>{busy ? 'Saving...' : 'Delete in 7 days'}</button>
            <button type="button" disabled={busy} onClick={() => { setAsking(false); setConfirm(''); setError(null) }} className={PLAIN_BUTTON}>Cancel</button>
          </div>
        </form>
      )}
    </SettingBlock>
  )
}
