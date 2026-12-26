import type { ReactNode } from 'react'

export function Callout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="note" className="my-8 rounded-2xl border border-border bg-gradient-to-r from-blue-500/15 via-cyan-500/10 to-sky-500/5 p-5">
      <p className="font-semibold text-foreground">{title}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  )
}
