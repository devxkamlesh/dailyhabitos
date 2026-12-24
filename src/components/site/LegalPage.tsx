import type { ReactNode } from 'react'
import Link from 'next/link'
import { PageShell } from './PageShell'
import { PageHero, PROSE } from './ui'

export interface LegalSection { id: string; title: string; body: ReactNode }

const LEGAL = [
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Cookies', href: '/cookies' },
  { label: 'GDPR', href: '/gdpr' },
  { label: 'Licenses', href: '/licenses' },
]

/** A long document: the app's sidebar lists its sections, the text sits in one readable column. */
export function LegalPage({ title, path, updated, intro, short, sections }: {
  title: string
  path: string
  updated?: string
  intro: ReactNode
  /** The document in a few plain lines, above the full text. */
  short?: ReactNode
  sections: LegalSection[]
}) {
  return (
    <PageShell sections={[{ title: 'On this page', items: sections.map(({ id, title: label }) => ({ id, label })) }]}>
      <PageHero title={title}>
        <p>{intro}</p>
        {updated && <p className="text-sm text-foreground/65">Last updated {updated}</p>}
      </PageHero>
      {short}
      <div className="max-w-3xl space-y-12">
        {sections.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-32 lg:scroll-mt-24">
            <h2 id={`${s.id}-title`} className="mb-3 text-2xl font-bold tracking-tight">{s.title}</h2>
            <div className={PROSE}>{s.body}</div>
          </section>
        ))}
        <nav aria-label="Legal pages" className="flex flex-wrap gap-2 border-t border-border-hover pt-6">
          {LEGAL.filter((l) => l.href !== path).map((l) => (
            <Link key={l.href} href={l.href} className="rounded-xl border border-border-hover px-4 py-2 text-sm font-medium transition-colors hover:bg-surface">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </PageShell>
  )
}

export function MailTo({ address }: { address: string }) {
  return <a href={`mailto:${address}`}>{address}</a>
}
