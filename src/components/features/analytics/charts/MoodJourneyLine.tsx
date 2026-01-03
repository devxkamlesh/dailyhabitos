'use client'

import { Heart } from 'lucide-react'
import { MOOD_CONFIG } from '../types'
import type { MoodDataPoint } from '../types'

interface MoodJourneyLineProps {
  data: MoodDataPoint[]
  trend: number
}

export function MoodJourneyLine({ data, trend }: MoodJourneyLineProps) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Heart size={40} className="text-foreground-muted mb-3" />
        <p className="font-medium text-foreground">No mood data yet</p>
        <p className="text-sm text-foreground-muted">Journal with mood to track your journey</p>
      </div>
    )
  }

  const recentData = data.slice(-14)
  const width = 400
  const height = 120
  const px = 40
  const py = 20
  const chartW = width - px * 2
  const chartH = height - py * 2

  const points = recentData.map((d, i) => {
    const x = px + (recentData.length > 1 ? (i / (recentData.length - 1)) * chartW : chartW / 2)
    const y = py + chartH - ((d.mood - 1) / 4) * chartH
    return { x, y, data: d }
  })

  const linePath = points.length > 1 
    ? `M ${points.map(p => `${p.x},${p.y}`).join(' L ')}` 
    : ''
  const areaPath = linePath 
    ? `${linePath} L ${points[points.length - 1].x},${height - py} L ${points[0].x},${height - py} Z` 
    : ''

  const avgMood = recentData.reduce((s, d) => s + d.mood, 0) / recentData.length
  const avgLabel = avgMood >= 4.5 ? 'great' : avgMood >= 3.5 ? 'good' : avgMood >= 2.5 ? 'okay' : avgMood >= 1.5 ? 'bad' : 'terrible'

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Heart size={20} className="text-pink-500" />
          <div>
            <h3 className="font-semibold text-foreground">Mood Journey</h3>
            <p className="text-xs text-foreground-muted">Last {recentData.length} entries</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-3xl">{MOOD_CONFIG[avgLabel]?.emoji || '😐'}</span>
          <div className="text-right">
            <p className="text-lg font-bold text-foreground">{avgMood.toFixed(1)}/5</p>
            <p className={`text-sm ${trend >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}
            </p>
          </div>
        </div>
      </div>

      {/* Line Chart */}
      <div className="bg-surface rounded-xl p-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(99, 102, 241)" stopOpacity="0.25" />
              <stop offset="100%" stopColor="rgb(99, 102, 241)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Grid lines */}
          {[1, 3, 5].map(level => {
            const y = py + chartH - ((level - 1) / 4) * chartH
            return <line key={level} x1={px} y1={y} x2={width - px} y2={y} stroke="currentColor" strokeOpacity={0.08} strokeDasharray="4,4" />
          })}
          {/* Area */}
          {areaPath && <path d={areaPath} fill="url(#moodGradient)" />}
          {/* Line */}
          {linePath && <path d={linePath} fill="none" stroke="rgb(99, 102, 241)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
          {/* Points */}
          {points.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="5" fill="rgb(99, 102, 241)" stroke="white" strokeWidth="2" />
          ))}
          {/* Y-axis labels */}
          <text x={px - 20} y={py + 4} textAnchor="middle" className="text-sm">😄</text>
          <text x={px - 20} y={py + chartH / 2 + 4} textAnchor="middle" className="text-sm">😐</text>
          <text x={px - 20} y={height - py + 4} textAnchor="middle" className="text-sm">😢</text>
        </svg>
      </div>

      {/* Recent Entries */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {recentData.slice(-7).map((d, i) => (
          <div key={i} className="flex-shrink-0 flex flex-col items-center p-3 bg-surface rounded-xl min-w-[56px]">
            <span className="text-2xl">{MOOD_CONFIG[d.moodLabel]?.emoji || '😐'}</span>
            <span className="text-xs text-foreground-muted mt-1">
              {new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' })}
            </span>
          </div>
        ))}
      </div>

      {/* Insight */}
      {recentData.length >= 7 && (
        <p className="text-sm text-foreground-muted text-center">
          {trend > 0.3 
            ? '📈 Your mood has been trending upward!'
            : trend < -0.3
            ? '💙 Your mood dipped recently. Small habits can help.'
            : '📊 Your mood has been stable.'}
        </p>
      )}
    </div>
  )
}
