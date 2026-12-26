import type { LucideIcon } from 'lucide-react'

/** A row of numbers with thin lines between them, two beside each other on a phone. */
export const FACTS = 'grid grid-cols-2 gap-px bg-border lg:grid-cols-4'

export function Fact({ icon: Icon, color, label, value, unit }: { icon: LucideIcon; color: string; label: string; value: number | string; unit: string }) {
  return (
    <li className="bg-card p-4 sm:p-5">
      <p className="flex items-center gap-2 text-sm text-foreground-muted"><Icon size={16} className={`shrink-0 ${color}`} aria-hidden /> {label}</p>
      <p className="mt-1.5 text-foreground">
        <span className="text-2xl font-bold tabular-nums">{typeof value === 'number' ? value.toLocaleString('en-US') : value}</span> <span className="text-sm text-foreground-muted">{unit}</span>
      </p>
    </li>
  )
}
