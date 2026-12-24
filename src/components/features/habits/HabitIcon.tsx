import { createElement } from 'react'
import { iconFor } from '@/lib/habits/icons'

/** The habit's icon on a soft patch of its own colour. */
export function HabitIcon({ icon, color, size = 'md' }: { icon: string | null; color: string | null; size?: 'sm' | 'md' }) {
  const tint = color ?? 'var(--primary)'
  return (
    <span
      className={`flex shrink-0 items-center justify-center ${size === 'sm' ? 'h-6 w-6 rounded-lg' : 'h-10 w-10 rounded-xl'}`}
      style={{ backgroundColor: `color-mix(in srgb, ${tint} 14%, transparent)`, color: tint }}
      aria-hidden
    >
      {createElement(iconFor(icon), { size: size === 'sm' ? 14 : 18 })}
    </span>
  )
}
