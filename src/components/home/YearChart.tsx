'use client'

import { useMemo, useState, type PointerEvent, type ReactNode } from 'react'
import { useYear } from './YearContext'
import { LAST_DAY, MONTHS, MONTH_LENGTHS, MONTH_STARTS, dateLabel } from './year'

const at100 = (i: number) => `${(i / LAST_DAY) * 100}%`

function linePath(values: number[], max: number) {
  return values
    .map((v, i) => `${i ? 'L' : 'M'}${((i / LAST_DAY) * 1000).toFixed(1)} ${(200 - (v / max) * 200).toFixed(1)}`)
    .join('')
}

/** Two charts, one above the other, because days and percent do not share a scale. */
export function YearChart() {
  const { counts } = useYear()
  const [at, setAt] = useState(LAST_DAY)

  const longest = Math.max(...counts.map((c) => c.streak))
  const streakMax = Math.max(50, Math.ceil(longest / 50) * 50)

  const streakLine = useMemo(() => linePath(counts.map((c) => c.streak), streakMax), [counts, streakMax])
  const keptLine = useMemo(() => linePath(counts.map((c) => c.kept), 100), [counts])

  const scrub = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const t = (e.clientX - box.left) / box.width
    setAt(Math.round(Math.min(1, Math.max(0, t)) * LAST_DAY))
  }

  const now = counts[at]
  const left = at100(at)

  return (
    <figure className="hm-charts">
      <figcaption className="hm-chart-now">
        <span>{dateLabel(at)}</span>
        <span>
          <b>{now.streak}</b> day streak
        </span>
        <span>
          <b>{now.kept.toFixed(1)}%</b> of the year so far
        </span>
      </figcaption>

      <div className="hm-chart-area" onPointerMove={scrub} onPointerDown={scrub}>
        <Plot
          title="Streak, in days"
          ticks={[streakMax, streakMax / 2, 0]}
          dot={<i className="hm-dot hm-dot-hit" style={{ left, top: `${100 - (now.streak / streakMax) * 100}%` }} />}
        >
          <path d={`${streakLine}L1000 200L0 200Z`} className="hm-area-hit" />
          <path d={streakLine} className="hm-line-hit" />
        </Plot>
        <Plot
          title="Share of the year kept, to date"
          ticks={['100%', '50%', '0']}
          dot={<i className="hm-dot" style={{ left, top: `${100 - now.kept}%` }} />}
        >
          <path d={`${keptLine}L1000 200L0 200Z`} className="hm-area-ink" />
          <path d={keptLine} className="hm-line-ink" />
        </Plot>
        <i className="hm-crosshair" style={{ left }} aria-hidden />
      </div>

      <input
        type="range"
        min={0}
        max={LAST_DAY}
        value={at}
        onChange={(e) => setAt(Number(e.target.value))}
        className="hm-range"
        aria-label="Move through the year"
        aria-valuetext={`${dateLabel(at)}: ${now.streak} day streak, ${now.kept.toFixed(1)} percent kept`}
      />
      <div className="hm-chart-months" aria-hidden>
        {MONTHS.map((m, i) => (
          <span key={m} style={{ left: at100(MONTH_STARTS[i]) }}>
            {m}
          </span>
        ))}
      </div>

      <details className="hm-table">
        <summary>Show the month-end numbers</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Month end</th>
              <th scope="col">Streak</th>
              <th scope="col">Year kept</th>
            </tr>
          </thead>
          <tbody>
            {MONTHS.map((m, i) => {
              const c = counts[MONTH_STARTS[i] + MONTH_LENGTHS[i] - 1]
              return (
                <tr key={m}>
                  <th scope="row">{m}</th>
                  <td>{c.streak}</td>
                  <td>{c.kept.toFixed(1)}%</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </details>
    </figure>
  )
}

function Plot({
  title,
  ticks,
  dot,
  children,
}: {
  title: string
  ticks: (string | number)[]
  dot: ReactNode
  children: ReactNode
}) {
  return (
    <div className="hm-plot">
      <p>{title}</p>
      <div className="hm-plot-box">
        {ticks.map((t, i) => (
          <span key={i} className="hm-tick" style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}>
            <em>{t}</em>
          </span>
        ))}
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden>
          {children}
        </svg>
        {dot}
      </div>
    </div>
  )
}
