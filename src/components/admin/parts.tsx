/** Small pieces that every admin page uses. */

import Link from 'next/link'
import { ArrowLeft, ArrowRight, Search, type LucideIcon } from 'lucide-react'
import { INPUT, PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { link } from '@/lib/admin/words'

export const CARD = 'rounded-2xl border border-border bg-card'

export function PageHead({ title, text, back, children }: { title: string; text?: React.ReactNode; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div>
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1.5 rounded text-sm font-medium text-foreground-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden />{back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-foreground [overflow-wrap:anywhere]">{title}</h1>
          {text && <p className="text-sm text-foreground-muted">{text}</p>}
        </div>
        {children}
      </div>
    </div>
  )
}

/** A search box and one row of filters. Both live in the address, so a list can be shared and the back button works. */
export function Filters({ path, q, name, current, options, placeholder }: {
  path: string
  q: string
  /** The name of the filter in the address. The first option is the usual one and is left out there. */
  name: string
  current: string
  options: readonly { value: string; label: string; count?: number }[]
  placeholder: string
}) {
  const first = options[0].value
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center">
      <form action={path} role="search" className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" aria-hidden />
        <input key={q} type="search" name="q" defaultValue={q} placeholder={placeholder} aria-label={placeholder} maxLength={200} className={`${INPUT} pl-11`} />
        {current !== first && <input type="hidden" name={name} value={current} />}
      </form>
      <nav aria-label="Show" className="flex gap-1 overflow-x-auto rounded-xl bg-surface p-1">
        {options.map((option) => (
          <Link
            key={option.value} href={link(path, { q, [name]: option.value === first ? null : option.value })} aria-current={option.value === current ? 'page' : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${option.value === current ? 'bg-card text-foreground shadow-sm' : 'text-foreground-muted hover:text-foreground'}`}
          >
            {option.label}
            {option.count !== undefined && <span className="ml-1.5 text-xs tabular-nums text-foreground-muted">{option.count.toLocaleString('en-US')}</span>}
          </Link>
        ))}
      </nav>
    </div>
  )
}

export const List = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <ul aria-label={label} className={`${CARD} divide-y divide-border overflow-hidden`}>{children}</ul>
)

export const Empty = ({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) => (
  <div className={`${CARD} flex flex-col items-center gap-3 px-6 py-14 text-center`}>
    <Icon className="h-8 w-8 text-foreground-muted" aria-hidden />
    <p className="text-sm text-foreground-muted">{children}</p>
  </div>
)

export function Pages({ path, parts, after, next }: { path: string; parts: Record<string, string | null>; after?: string; next: string | null }) {
  if (!after && !next) return null
  return (
    <nav aria-label="Pages" className="flex justify-between gap-3">
      {after ? <Link href={link(path, parts)} className={PLAIN_BUTTON}>Back to the newest</Link> : <span />}
      {next && <Link href={link(path, { ...parts, after: next })} className={PLAIN_BUTTON}>Older<ArrowRight className="h-4 w-4" aria-hidden /></Link>}
    </nav>
  )
}

const TONES = {
  plain: 'bg-surface text-foreground-muted',
  blue: 'bg-primary/10 text-primary',
  green: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  red: 'bg-red-500/10 text-red-700 dark:text-red-400',
}
export type Tone = keyof typeof TONES
export const Tag = ({ tone = 'plain', children }: { tone?: Tone; children: React.ReactNode }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${TONES[tone]}`}>{children}</span>
)

/** Names and values, such as "Joined" and a date. */
export const Facts = ({ rows }: { rows: [string, React.ReactNode][] }) => (
  <dl className="divide-y divide-border text-sm">
    {rows.map(([name, value]) => (
      <div key={name} className="flex justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
        <dt className="shrink-0 text-foreground-muted">{name}</dt>
        <dd className="min-w-0 text-right font-medium text-foreground [overflow-wrap:anywhere]">{value}</dd>
      </div>
    ))}
  </dl>
)

export function Section({ title, text, id, children }: { title: string; text?: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={`${CARD} min-w-0 p-5 sm:p-6`}>
      <h2 className="font-semibold text-foreground">{title}</h2>
      {text && <p className="mt-0.5 text-sm text-foreground-muted">{text}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}
