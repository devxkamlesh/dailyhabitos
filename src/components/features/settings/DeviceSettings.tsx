'use client'

import { useEffect, useState } from 'react'
import { Monitor, Smartphone } from 'lucide-react'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { api } from '@/lib/api/client'
import type { ActiveSession } from '@/lib/auth/service'
import { describeBrowser } from '@/lib/describe-browser'
import { PLAIN_BUTTON, Result, SettingBlock } from './SettingBlock'

export function DeviceSettings() {
  const [sessions, setSessions] = useState<ActiveSession[] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const show = ({ success, data, error }: Awaited<ReturnType<typeof api.settings.getSessions>>) => {
    if (success && data) setSessions(data.sessions)
    setError(success ? null : error ?? 'That did not work. Try again.')
    setBusy(null)
  }
  useEffect(() => void api.settings.getSessions().then(show), [])

  const logOut = (id: string) => {
    setBusy(id)
    void (id === 'others' ? api.settings.revokeOtherSessions() : api.settings.revokeSession(id)).then(show)
  }

  return (
    <SettingBlock icon={Monitor} tone="cyan" title="Where you are logged in" text="Log out anything you do not recognise, then change your password.">
      <Result error={error} />
      {!sessions && !error && <div className="flex justify-center p-6"><LoadingSpinner /></div>}
      {sessions && (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {sessions.map((session) => {
            const { name, phone } = describeBrowser(session.userAgent)
            const Icon = phone ? Smartphone : Monitor
            return (
              <li key={session.id} className="flex items-center gap-3 bg-surface/50 p-4">
                <Icon className="h-5 w-5 shrink-0 text-foreground-muted" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">{name}</p>
                  <p className="text-sm text-foreground-muted">
                    {session.isCurrent ? 'This device' : `Last used ${new Date(session.lastSeenAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`}
                  </p>
                </div>
                {!session.isCurrent && (
                  <button
                    type="button"
                    onClick={() => logOut(session.id)}
                    disabled={busy !== null}
                    aria-label={`Log out ${name}`}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-accent-error transition-colors hover:bg-accent-error/10 disabled:opacity-50"
                  >
                    {busy === session.id ? 'Logging out...' : 'Log out'}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {sessions && sessions.length > 1 && (
        <button type="button" onClick={() => logOut('others')} disabled={busy !== null} className={PLAIN_BUTTON}>
          Log out all other devices
        </button>
      )}
    </SettingBlock>
  )
}
