import type { LucideIcon } from 'lucide-react'

const TONES = {
  blue: 'bg-blue-500/10 text-blue-500',
  green: 'bg-emerald-500/10 text-emerald-500',
  amber: 'bg-amber-500/10 text-amber-500',
  cyan: 'bg-cyan-500/10 text-cyan-500',
  red: 'bg-red-500/10 text-red-500',
}

/** One setting: an icon, what it is, and its controls. */
export function SettingBlock({ icon: Icon, tone, title, text, children }: {
  icon: LucideIcon
  tone: keyof typeof TONES
  title: string
  text: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <section className="space-y-4 border-t border-border pt-6 first:border-0 first:pt-0">
      <div className="flex items-start gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONES[tone]}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
          <p className="mt-0.5 text-sm text-foreground-muted">{text}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

/** The result of an action. Read out by screen readers. */
export function Result({ error, done }: { error?: string | null; done?: string | null }) {
  if (!error && !done) return null
  return (
    <p
      role={error ? 'alert' : 'status'}
      className={`rounded-xl border p-3 text-sm ${error ? 'border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400' : 'border-green-500/20 bg-green-500/10 text-green-700 dark:text-green-400'}`}
    >
      {error ?? done}
    </p>
  )
}

export const INPUT =
  'w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-foreground-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60'
const BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50'
export const MAIN_BUTTON = `${BUTTON} bg-primary text-white hover:bg-primary-hover`
export const PLAIN_BUTTON = `${BUTTON} border border-border bg-surface text-foreground hover:bg-card-hover`
export const RED_BUTTON = `${BUTTON} bg-red-600 text-white hover:bg-red-700`

export function Field({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <input {...input} className={INPUT} />
    </label>
  )
}
