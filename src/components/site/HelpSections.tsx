'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { BookOpen, CheckSquare, Flame, Rocket, Smartphone, Search, Timer, User, type LucideIcon } from 'lucide-react'
import { Faq } from './Faq'
import { IconTile, TEXT_LINK, type Tone } from './ui'
import { HELP, type HelpAnswer } from './help'

/** Turns [text](/link) in an answer into a real link. */
function withLinks(answer: string): ReactNode {
  return answer.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    return link ? <Link key={i} href={link[2]} className={TEXT_LINK}>{link[1]}</Link> : part
  })
}

const matches = (item: HelpAnswer, words: string[]) => {
  const text = `${item.q} ${item.a} ${item.also ?? ''}`.toLowerCase()
  return words.every((w) => text.includes(w))
}

const TILES: Record<string, { icon: LucideIcon; tone: Tone }> = {
  start: { icon: Rocket, tone: 'blue' },
  habits: { icon: CheckSquare, tone: 'green' },
  phone: { icon: Smartphone, tone: 'cyan' },
  streaks: { icon: Flame, tone: 'orange' },
  focus: { icon: Timer, tone: 'purple' },
  journal: { icon: BookOpen, tone: 'pink' },
  account: { icon: User, tone: 'blue' },
}

export function HelpSections() {
  const [query, setQuery] = useState('')
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const topics = HELP.map((t) => ({ ...t, items: words.length ? t.items.filter((i) => matches(i, words)) : t.items })).filter((t) => t.items.length)
  const found = topics.reduce((n, t) => n + t.items.length, 0)

  return (
    <>
      <div>
        <label className="relative block max-w-2xl">
          <span className="sr-only">Search the help pages</span>
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground/60" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search, for example: streak"
            className="h-14 w-full rounded-2xl border border-border-hover bg-card pl-12 pr-4 text-base placeholder:text-foreground/55 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </label>
        <p role="status" className="mt-3 text-sm text-foreground/70">
          {!words.length ? '' : found ? `${found} ${found === 1 ? 'answer' : 'answers'}` : (
            <>Nothing found. Try another word, or <Link href="/contact?reason=support" className={TEXT_LINK}>ask us</Link>.</>
          )}
        </p>
      </div>
      {topics.map((t) => (
        <section key={t.id} id={t.id} aria-labelledby={`${t.id}-title`} className="scroll-mt-32 lg:scroll-mt-24">
          <div className="mb-4 flex items-center gap-3">
            <IconTile {...TILES[t.id]} size="sm" />
            <h2 id={`${t.id}-title`} className="text-xl font-bold tracking-tight md:text-2xl">{t.title}</h2>
          </div>
          <Faq items={t.items.map((i) => ({ q: i.q, a: withLinks(i.a) }))} />
        </section>
      ))}
    </>
  )
}
