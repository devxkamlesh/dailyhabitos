import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { CARD, FOCUS } from './ui'

export interface Question { q: string; a: ReactNode }

export function Faq({ items, name }: { items: Question[]; name?: string }) {
  return (
    <div className={`${CARD} divide-y divide-border-hover`}>
      {items.map((f) => (
        <details key={f.q} name={name} className="group">
          <summary className={`flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-medium [&::-webkit-details-marker]:hidden ${FOCUS}`}>
            {f.q}
            <ChevronDown className="h-4 w-4 shrink-0 text-foreground/65 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="max-w-2xl px-5 pb-5 leading-relaxed text-foreground/70">{f.a}</div>
        </details>
      ))}
    </div>
  )
}
