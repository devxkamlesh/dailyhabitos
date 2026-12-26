import type { LucideIcon } from 'lucide-react'

const TONES = {
  blue: 'bg-primary/10 text-primary',
  green: 'bg-accent-success/10 text-accent-success',
  amber: 'bg-accent-warning/10 text-accent-warning',
  cyan: 'bg-accent-cyan/10 text-accent-cyan',
  red: 'bg-accent-error/10 text-accent-error',
}

/** One setting on a card of its own: what it is, its main button or switch beside that, and anything larger below. */
export function SettingBlock({ icon: Icon, tone, title, text, action, children }: {
  icon: LucideIcon
  tone: keyof typeof TONES
  title: React.ReactNode
  text: React.ReactNode
  action?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <section className={`rounded-2xl border bg-card p-4 sm:p-5 ${tone === 'red' ? 'border-accent-error/30' : 'border-border'}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-[1_1_15rem] items-start gap-3.5">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONES[tone]}`}><Icon className="h-5 w-5" aria-hidden /></span>
          <div className="min-w-0">
            <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-foreground [overflow-wrap:anywhere]">{title}</h3>
            <p className="mt-0.5 text-sm text-foreground-muted">{text}</p>
          </div>
        </div>
        {action}
      </div>
      {/* Lines up with the title when there is room. */}
      {children && <div className="mt-4 space-y-4 empty:hidden sm:pl-[3.375rem]">{children}</div>}
    </section>
  )
}

/** A word about how something stands, beside its title. */
export const Status = ({ good, children }: { good: boolean; children: React.ReactNode }) => (
  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${good ? 'bg-accent-success/10 text-accent-success' : 'bg-accent-warning/10 text-accent-warning'}`}>{children}</span>
)

export function Switch({ label, on, disabled, onChange }: { label: string; on: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:opacity-50 ${on ? 'bg-primary' : 'bg-foreground/45'}`}
    >
      <span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : ''}`} />
    </button>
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
