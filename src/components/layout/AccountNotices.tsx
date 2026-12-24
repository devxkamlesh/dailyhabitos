'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Globe, Mail, Trash2, X, type LucideIcon } from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { useTheme } from '@/components/providers/ThemeProvider'
import { api } from '@/lib/api/client'
import { browserTimeZone, cityOf, sameClock } from '@/lib/time-zones'

/** Remembers the zone somebody said no to, so they are asked again only after moving somewhere else. */
const ZONE_KEY = 'habitos:zone-kept'

/** Things about the account that need an answer, above every page of the app. */
export function AccountNotices() {
  const router = useRouter()
  const { user, refresh } = useAuth()
  const { setTheme } = useTheme()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mail, setMail] = useState<'ask' | 'sent' | 'hidden'>('ask')
  const [zone, setZone] = useState<string | null>(null)

  // A new device starts with the theme they chose on the last one.
  const theme = user?.theme
  useEffect(() => {
    if (theme && !localStorage.getItem('theme')) setTheme(theme)
  }, [theme, setTheme])

  const saved = user?.timeZone
  useEffect(() => {
    const here = browserTimeZone()
    const moved = here && saved && !sameClock(here, saved) && localStorage.getItem(ZONE_KEY) !== here
    setZone(moved ? here : null)
  }, [saved])

  if (!user) return null

  const run = async (request: Promise<{ success: boolean; error?: string }>) => {
    setBusy(true)
    const result = await request
    setBusy(false)
    setError(result.success ? null : result.error ?? 'That did not work. Try again.')
    if (!result.success) return false
    await refresh()
    router.refresh()
    return true
  }

  return (
    <>
      {error && <Notice icon={X} red onClose={() => setError(null)}>{error}</Notice>}
      {user.deleteAt && (
        <Notice icon={Trash2} red action="Keep my account" busy={busy} onAction={() => run(api.settings.keepAccount())}>
          Your account will be deleted on {new Date(user.deleteAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: user.timeZone })}.
        </Notice>
      )}
      {!user.emailVerified && mail !== 'hidden' && (
        <Notice
          icon={Mail}
          action={mail === 'ask' ? 'Send it again' : undefined}
          busy={busy}
          onAction={async () => {
            if (await run(api.auth.resendVerification())) setMail('sent')
          }}
          onClose={() => setMail('hidden')}
        >
          {mail === 'sent' ? 'Sent. Look in your inbox, and in spam.' : <>Confirm your email with the link we sent to <span className="break-all font-medium">{user.email}</span>.</>}
        </Notice>
      )}
      {zone && (
        <Notice
          icon={Globe}
          action={`Use ${cityOf(zone)}`}
          busy={busy}
          onAction={() => run(api.settings.update({ timeZone: zone }))}
          onClose={() => {
            localStorage.setItem(ZONE_KEY, zone)
            setZone(null)
          }}
        >
          This device is on {cityOf(zone)} time, and your days follow {cityOf(user.timeZone)}.
        </Notice>
      )}
    </>
  )
}

export function Notice({ icon: Icon, red, action, busy, onAction, onClose, children }: {
  icon: LucideIcon
  red?: boolean
  action?: string
  busy?: boolean
  onAction?: () => void
  onClose?: () => void
  children: React.ReactNode
}) {
  return (
    <div role="status" className={`flex items-center gap-3 border-b px-4 py-2.5 text-sm text-foreground md:px-6 ${red ? 'border-red-500/20 bg-red-500/10' : 'border-primary/20 bg-primary/10'}`}>
      <Icon className={`h-4 w-4 shrink-0 ${red ? 'text-red-500' : 'text-primary'}`} aria-hidden="true" />
      <p className="min-w-0 flex-1">{children}</p>
      {action && (
        <button type="button" onClick={onAction} disabled={busy} className="shrink-0 rounded-lg px-3 py-1.5 font-medium text-primary transition-colors hover:bg-primary/10 disabled:opacity-50">
          {action}
        </button>
      )}
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Hide" className="shrink-0 rounded-lg p-1.5 text-foreground-muted transition-colors hover:text-foreground">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
