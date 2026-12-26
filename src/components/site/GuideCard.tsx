import Link from 'next/link'
import { CARD, FOCUS } from './ui'

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const COVER_COLORS = ['bg-primary', 'bg-accent-success', 'bg-accent-purple', 'bg-accent-warning', 'bg-accent-pink']

/** Which squares are filled, and in which colour. The same text always gives the same picture. */
function coverFor(seed: string) {
  let n = 7
  for (const c of seed) n = (n * 31 + c.charCodeAt(0)) >>> 0
  const color = COVER_COLORS[n % COVER_COLORS.length]
  const cells: boolean[] = []
  while (cells.length < 42) {
    n = (Math.imul(n, 1103515245) + 12345) >>> 0
    cells.push((n >>> 16) % 10 < 7)
  }
  return { color, cells }
}

export function SquaresCover({ seed, className = '' }: { seed: string; className?: string }) {
  const { color, cells } = coverFor(seed)
  return (
    <div aria-hidden className={`grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5 bg-surface p-4 ${className}`}>
      {cells.map((on, i) => <i key={i} className={`aspect-square rounded-[4px] ${on ? color : 'bg-foreground/10'}`} />)}
    </div>
  )
}

export function GuideCard({ slug, title, excerpt, category, published, minutes, level: Heading = 'h3' }: {
  slug: string
  title: string
  excerpt?: string | null
  category?: string | null
  published: string
  minutes?: number | null
  level?: 'h2' | 'h3'
}) {
  return (
    <Link href={`/blog/${slug}`} className={`${CARD} group flex h-full flex-col overflow-hidden transition-colors hover:border-primary/40 ${FOCUS}`}>
      <SquaresCover seed={slug} />
      <div className="flex flex-1 flex-col p-5">
        <Heading className="text-balance text-lg font-semibold leading-snug group-hover:text-primary">{title}</Heading>
        {excerpt && <p className="mt-2 text-sm leading-relaxed text-foreground/70">{excerpt}</p>}
        <p className="mt-auto pt-4 text-xs text-foreground/65">
          {[category, formatDate(published), minutes ? `${minutes} min read` : null].filter(Boolean).join(', ')}
        </p>
      </div>
    </Link>
  )
}
