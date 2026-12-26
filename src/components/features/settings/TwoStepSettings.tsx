'use client'

import { useState } from 'react'
import { Check, Copy, Download, ShieldCheck } from 'lucide-react'
import { api } from '@/lib/api/client'
import { Field, MAIN_BUTTON, PLAIN_BUTTON, Result, SettingBlock, Status } from './SettingBlock'

type Step =
  | { name: 'idle' }
  /** Proving who they are before anything changes. */
  | { name: 'confirm' }
  | { name: 'scan'; secret: string; qrCode: string }
  | { name: 'codes'; codes: string[] }
  | { name: 'off' }
  | { name: 'new-codes' }

interface Props {
  on: boolean
  backupCodesLeft: number
  hasPassword: boolean
  onChanged: (status: { on: boolean; backupCodesLeft: number }) => void
}

export function TwoStepSettings({ on, backupCodesLeft, hasPassword, onChanged }: Props) {
  const [step, setStep] = useState<Step>({ name: 'idle' })
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const go = (next: Step) => {
    setStep(next)
    setInput('')
    setError(null)
  }

  /** Runs one request, and moves on when it worked. */
  const submit = <T,>(request: () => Promise<{ success: boolean; data?: T; error?: string }>, done: (data: T) => void) =>
    async (event: React.FormEvent) => {
      event.preventDefault()
      setBusy(true)
      const { success, data, error } = await request()
      setBusy(false)
      if (success) return done(data as T)
      setError(error ?? 'That did not work. Try again.')
      setInput('')
    }

  const cancel = <button type="button" onClick={() => go({ name: 'idle' })} disabled={busy} className={PLAIN_BUTTON}>Cancel</button>

  const codeForm = (label: string, button: string, onSubmit: (event: React.FormEvent) => void) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label={label} value={input} onChange={(e) => setInput(e.target.value)} autoComplete="one-time-code" inputMode="text" autoFocus disabled={busy} placeholder="123456" />
      <Result error={error} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy || !input.trim()} className={MAIN_BUTTON}>{busy ? 'Checking...' : button}</button>
        {cancel}
      </div>
    </form>
  )

  return (
    <SettingBlock
      icon={ShieldCheck}
      tone="green"
      title={<>Two-step login{on ? ' is on' : <Status good={false}>Off</Status>}</>}
      text={on
        ? `Logging in needs a code from your authenticator app. You have ${backupCodesLeft} backup ${backupCodesLeft === 1 ? 'code' : 'codes'} left.`
        : 'Ask for a code from an app on your phone as well as your password.'}
      action={step.name === 'idle' && !on && <button type="button" onClick={() => go({ name: 'confirm' })} className={PLAIN_BUTTON}>Set up</button>}
    >
      {step.name === 'idle' && on && (
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => go({ name: 'new-codes' })} className={PLAIN_BUTTON}>New backup codes</button>
          <button type="button" onClick={() => go({ name: 'off' })} className={PLAIN_BUTTON}>Turn off</button>
        </div>
      )}

      {step.name === 'confirm' && (
        <form
          onSubmit={submit(() => api.settings.startTwoStep(input), (data) => go({ name: 'scan', ...data }))}
          className="space-y-4"
        >
          <Field
            label={hasPassword ? 'Your password' : 'Type your email address to confirm'}
            type={hasPassword ? 'password' : 'email'}
            autoComplete={hasPassword ? 'current-password' : 'off'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            autoFocus
            disabled={busy}
          />
          <Result error={error} />
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy || !input} className={MAIN_BUTTON}>{busy ? 'Checking...' : 'Continue'}</button>
            {cancel}
          </div>
        </form>
      )}

      {step.name === 'scan' && (
        <div className="space-y-4">
          <p className="text-sm text-foreground">
            Scan this with an authenticator app, such as Google Authenticator or 1Password. Then type the code it shows.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element -- made on the spot, so there is nothing to optimise */}
          <img src={step.qrCode} alt="QR code for your authenticator app" width={200} height={200} className="rounded-xl border border-border bg-white" />
          <p className="text-sm text-foreground-muted">
            Cannot scan it? Type this into the app: <code className="break-all font-mono text-foreground">{step.secret.match(/.{1,4}/g)?.join(' ')}</code>
          </p>
          {codeForm('6-digit code', 'Turn on', submit(() => api.settings.turnOnTwoStep(input), (data) => {
            go({ name: 'codes', codes: data.backupCodes })
            onChanged({ on: true, backupCodesLeft: data.backupCodes.length })
          }))}
        </div>
      )}

      {step.name === 'off' && codeForm('Code from your app, or a backup code', 'Turn off', submit(() => api.settings.turnOffTwoStep(input), () => {
        go({ name: 'idle' })
        onChanged({ on: false, backupCodesLeft: 0 })
      }))}

      {step.name === 'new-codes' && codeForm('Code from your app, or a backup code', 'Make new codes', submit(() => api.settings.newBackupCodes(input), (data) => {
        go({ name: 'codes', codes: data.backupCodes })
        onChanged({ on: true, backupCodesLeft: data.backupCodes.length })
      }))}

      {step.name === 'codes' && <BackupCodes codes={step.codes} onDone={() => go({ name: 'idle' })} />}
    </SettingBlock>
  )
}

function BackupCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState(false)
  const text = codes.join('\n')

  const save = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([`Habitos backup codes. Each works once.\n\n${text}\n`], { type: 'text/plain' }))
    link.download = 'habitos-backup-codes.txt'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-foreground">
        Save these backup codes now. Each one logs you in once if you lose your phone, and you will not see them again.
      </p>
      <ul className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-surface p-4 font-mono text-sm text-foreground">
        {codes.map((code) => <li key={code}>{code}</li>)}
      </ul>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={save} className={PLAIN_BUTTON}><Download className="h-4 w-4" aria-hidden="true" />Save as a file</button>
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => undefined)}
          className={PLAIN_BUTTON}
        >
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button type="button" onClick={onDone} className={MAIN_BUTTON}>I have saved them</button>
      </div>
    </div>
  )
}
