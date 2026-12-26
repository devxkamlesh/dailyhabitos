/** A ring that fills up with the day: blue on the way, green when everything is done. */
export function DayRing({ done, due, size, width = 3, children }: { done: number; due: number; size: number; width?: number; children?: React.ReactNode }) {
  const radius = (size - width) / 2
  const around = 2 * Math.PI * radius
  const share = due ? done / due : 0
  return (
    <span className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90" fill="none" strokeWidth={width} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} className="stroke-foreground/10" strokeDasharray={due ? undefined : '2 4'} />
        {share > 0 && (
          <circle
            cx={size / 2} cy={size / 2} r={radius} strokeLinecap="round" strokeDasharray={around} strokeDashoffset={around * (1 - share)}
            className={`transition-[stroke-dashoffset,stroke] duration-500 ${share === 1 ? 'stroke-accent-success' : 'stroke-primary'}`}
          />
        )}
      </svg>
      <span className="relative flex items-center justify-center">{children}</span>
    </span>
  )
}
