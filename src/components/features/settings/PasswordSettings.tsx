'use client'

import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { MIN_PASSWORD_LENGTH, PasswordStrength } from '@/components/features/auth'
import { api } from '@/lib/api/client'
import { Field, MAIN_BUTTON, PLAIN_BUTTON, Result, SettingBlock } from './SettingBlock'

export function PasswordSettings({ hasPassword, onChanged }: { hasPassword: boolean; onChanged: () => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<{ error?: string; done?: string }>({})

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (next.length < MIN_PASSWORD_LENGTH) return setResult({ error: `Use at least ${MIN_PASSWORD_LENGTH} characters.` })
    setSaving(true)
    const { success, error, data } = await api.settings.changePassword(current, next)
    setSaving(false)
    if (!success) return setResult({ error })
    setCurrent('')
    setNext('')
    setResult({ done: data?.message })
    setOpen(false)
    onChanged()
  }

  return (
    <SettingBlock
      icon={KeyRound}
      tone="amber"
      title={hasPassword ? 'Password' : 'Add a password'}
      text={hasPassword ? 'Changing it logs out your other devices.' : 'You log in with Google. With a password you can also get in without it.'}
      action={!open && (
        <button type="button" onClick={() => { setOpen(true); setResult({}) }} aria-label={hasPassword ? 'Change password' : 'Add a password'} className={PLAIN_BUTTON}>
          {hasPassword ? 'Change' : 'Add'}
        </button>
      )}
    >
      {!open && result.done && <Result done={result.done} />}
      {open && <form onSubmit={save} className="max-w-md space-y-4">
        {hasPassword && (
          <Field label="Current password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} disabled={saving} autoFocus />
        )}
        <div className="space-y-2.5">
          <Field label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} disabled={saving} />
          <PasswordStrength password={next} />
        </div>
        <Result {...result} />
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving || !next || (hasPassword && !current)} className={MAIN_BUTTON}>
            {saving ? 'Saving...' : hasPassword ? 'Change password' : 'Add password'}
          </button>
          <button type="button" disabled={saving} onClick={() => { setOpen(false); setCurrent(''); setNext(''); setResult({}) }} className={PLAIN_BUTTON}>Cancel</button>
        </div>
      </form>}
    </SettingBlock>
  )
}
