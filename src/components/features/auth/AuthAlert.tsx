'use client'

import { AlertCircle, CheckCircle2, Info } from 'lucide-react'

type Tone = 'error' | 'success' | 'info'

const TONES: Record<Tone, { wrapper: string; icon: string }> = {
  error: {
    wrapper: 'border-accent-error/25 bg-accent-error/10 text-accent-error',
    icon: 'text-accent-error',
  },
  success: {
    wrapper: 'border-accent-success/25 bg-accent-success/10 text-accent-success',
    icon: 'text-accent-success',
  },
  info: {
    wrapper: 'border-primary/25 bg-primary/10 text-foreground',
    icon: 'text-primary',
  },
}

const ICONS: Record<Tone, typeof AlertCircle> = {
  error: AlertCircle,
  success: CheckCircle2,
  info: Info,
}

/**
 * Inline form feedback.
 *
 * `role="alert"` on errors so a screen reader announces a failed sign-in
 * immediately; success and info use the polite default, because they arrive with
 * a visible change the user already caused.
 */
export function AuthAlert({
  tone = 'error',
  title,
  children,
}: {
  tone?: Tone
  title?: string
  children: React.ReactNode
}) {
  const styles = TONES[tone]
  const Icon = ICONS[tone]

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border p-3.5 ${styles.wrapper}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${styles.icon}`} aria-hidden="true" />
      <div className="space-y-0.5 text-sm">
        {title && <p className="font-medium">{title}</p>}
        <div className={title ? 'opacity-80' : undefined}>{children}</div>
      </div>
    </div>
  )
}
