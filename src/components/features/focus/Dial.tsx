import type { ReactNode } from 'react'
import { clock } from '@/components/providers/FocusProvider'

const MIDDLE = 160
const RADIUS = 122
const AROUND = 2 * Math.PI * RADIUS
const HOUR = [[60, 160, 16], [15, 306, 160], [30, 160, 304], [45, 14, 160]] as const

/** One for each minute, and a larger one for every fifth. */
const MARKS = Array.from({ length: 60 }, (_, i) => {
  const at = (distance: number) => [Math.sin((i * Math.PI) / 30), -Math.cos((i * Math.PI) / 30)].map((part) => (MIDDLE + distance * part).toFixed(2)).join(' ')
  return { from: at(i % 5 ? 106 : 108), to: at(i % 5 ? 102 : 99), large: i % 5 === 0 }
})

/**
 * Like a kitchen timer: the whole ring is an hour, and the coloured part is the time that is left. More than an hour
 * does not fit on it, so then the whole ring is the length of the session.
 */
export function Dial({ minutes, seconds, running, paused, children }: { minutes: number; seconds: number; running: boolean; paused: boolean; children: ReactNode }) {
  const whole = Math.max(60, minutes)
  const share = seconds / (whole * 60)
  const text = clock(seconds)
  return (
    <div className={`relative aspect-square w-full ${running || paused ? 'max-w-[21rem]' : 'max-w-60 sm:max-w-[21rem]'} group-[:fullscreen]:max-w-[min(62vh,34rem)]`}>
      <svg viewBox="0 0 320 320" fill="none" className="h-full w-full" aria-hidden>
        {MARKS.map(({ from, to, large }) => (
          <path key={from} d={`M${from}L${to}`} strokeWidth={large ? 2 : 1} strokeLinecap="round" className={large ? 'stroke-foreground/50' : 'stroke-foreground/25'} />
        ))}
        {whole === 60 && HOUR.map(([label, x, y]) => (
          <text key={label} x={x} y={y} textAnchor="middle" dominantBaseline="central" className="fill-foreground-muted text-[13px] font-medium tabular-nums">{label}</text>
        ))}
        <g transform={`rotate(-90 ${MIDDLE} ${MIDDLE})`} strokeWidth="14">
          <circle cx={MIDDLE} cy={MIDDLE} r={RADIUS} className="stroke-foreground/10" />
          {share > 0 && (
            <circle
              cx={MIDDLE} cy={MIDDLE} r={RADIUS} strokeLinecap="round" strokeDasharray={AROUND} strokeDashoffset={AROUND * (1 - share)}
              className={`transition-[stroke-dashoffset,stroke] duration-500 ease-out ${paused ? 'stroke-foreground-muted' : 'stroke-primary'}`}
            />
          )}
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span role="timer" className={`font-bold tabular-nums tracking-tight ${text.length > 5 ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-6xl'} group-[:fullscreen]:text-7xl ${running ? 'text-primary' : 'text-foreground'}`}>{text}</span>
        <span className="mt-1.5 text-sm font-medium text-foreground-muted group-[:fullscreen]:text-lg" aria-live="polite">{children}</span>
      </div>
    </div>
  )
}
