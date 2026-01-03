'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import { Zap, Flame } from 'lucide-react'
import type { DayOfWeekStat } from '../types'

interface WeeklyRhythmProps {
  data: DayOfWeekStat[]
  powerDays: string[]
  recoveryDays: string[]
}

export function WeeklyRhythm({ data, powerDays, recoveryDays }: WeeklyRhythmProps) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null)
  
  const orderedDays = [...data.slice(1), data[0]]
  const avgRate = Math.round(orderedDays.reduce((sum, d) => sum + d.completionRate, 0) / 7)

  // Colors for each day
  const dayColors = [
    '#6366f1', // Mon - Indigo
    '#8b5cf6', // Tue - Purple
    '#ec4899', // Wed - Pink
    '#f59e0b', // Thu - Amber
    '#10b981', // Fri - Emerald
    '#06b6d4', // Sat - Cyan
    '#f97316', // Sun - Orange
  ]

  // Calculate pie chart segments
  const total = orderedDays.reduce((sum, d) => sum + d.completionRate, 0)
  let currentAngle = -90 // Start from top

  const segments = orderedDays.map((day, i) => {
    const percentage = total > 0 ? (day.completionRate / total) * 100 : 100 / 7
    const angle = (percentage / 100) * 360
    const startAngle = currentAngle
    currentAngle += angle
    
    return {
      ...day,
      percentage,
      startAngle,
      endAngle: currentAngle,
      color: dayColors[i],
      index: i
    }
  })

  const size = 280
  const strokeWidth = 50
  const radius = (size - strokeWidth) / 2
  const center = size / 2

  const polarToCartesian = (cx: number, cy: number, r: number, angle: number) => {
    const rad = (angle * Math.PI) / 180
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
  }

  const createArc = (startAngle: number, endAngle: number) => {
    const start = polarToCartesian(center, center, radius, endAngle)
    const end = polarToCartesian(center, center, radius, startAngle)
    const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.div
            className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center"
            whileHover={{ scale: 1.1, rotate: 5 }}
          >
            <Zap size={22} className="text-amber-500" />
          </motion.div>
          <div>
            <h3 className="text-lg font-bold text-foreground">Weekly Rhythm</h3>
            <p className="text-xs text-foreground-muted">Activity patterns by day</p>
          </div>
        </div>
        {powerDays.length > 0 && (
          <span className="px-3 py-1.5 bg-emerald-500/10 text-emerald-500 text-xs font-semibold rounded-full flex items-center gap-1.5">
            <Flame size={14} />
            {powerDays.join(', ')}
          </span>
        )}
      </div>

      <div className="flex items-center gap-8">
        {/* Donut Chart */}
        <div className="relative flex-shrink-0">
          <svg width={size} height={size} className="transform -rotate-90">
            {/* Background circle */}
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.05}
              strokeWidth={strokeWidth}
            />
            
            {/* Segments */}
            {segments.map((seg, i) => {
              const isHovered = hoveredDay === i
              return (
                <motion.path
                  key={seg.day}
                  d={createArc(seg.startAngle, seg.endAngle - 2)}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  className="cursor-pointer transition-opacity duration-200"
                  onMouseEnter={() => setHoveredDay(i)}
                  onMouseLeave={() => setHoveredDay(null)}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1, delay: i * 0.1, ease: 'easeOut' }}
                  style={{
                    opacity: hoveredDay !== null && !isHovered ? 0.3 : 1
                  }}
                />
              )
            })}
          </svg>
          
          {/* Center text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="flex items-baseline gap-1">
              <NumberFlow value={avgRate} className="text-5xl font-bold text-foreground" />
              <span className="text-2xl text-foreground-muted">%</span>
            </div>
            <p className="text-sm text-foreground-muted mt-1">average</p>
          </div>

          {/* Hover tooltip - positioned above chart */}
          {hoveredDay !== null && (
            <motion.div
              className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full px-3 py-2 bg-card border border-border rounded-lg shadow-xl whitespace-nowrap z-30"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
            >
              <div className="flex items-center gap-2 mb-1">
                <div 
                  className="w-2.5 h-2.5 rounded-full" 
                  style={{ backgroundColor: segments[hoveredDay].color }}
                />
                <p className="text-xs font-bold text-foreground">{segments[hoveredDay].day}</p>
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[10px] text-foreground-muted">Completion</span>
                  <span className="text-xs font-bold text-foreground">{segments[hoveredDay].completionRate}%</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[10px] text-foreground-muted">Habits</span>
                  <span className="text-xs font-medium text-foreground">{segments[hoveredDay].avgHabits}</span>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Legend */}
        <div className="flex-1 space-y-2.5">
          {segments.map((seg, i) => {
            const isHovered = hoveredDay === i
            return (
              <motion.div
                key={seg.day}
                className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${
                  isHovered ? 'bg-surface-secondary' : 'bg-surface'
                }`}
                onMouseEnter={() => setHoveredDay(i)}
                onMouseLeave={() => setHoveredDay(null)}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <div 
                  className="w-4 h-4 rounded-full flex-shrink-0" 
                  style={{ backgroundColor: seg.color }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-semibold ${
                      seg.isPowerDay ? 'text-emerald-500' : seg.isRecoveryDay ? 'text-amber-500' : 'text-foreground'
                    }`}>
                      {seg.day}
                    </span>
                    {seg.isPowerDay && <Flame size={12} className="text-emerald-500" />}
                  </div>
                  <p className="text-xs text-foreground-muted">{seg.avgHabits} habits</p>
                </div>
                <div className="text-right">
                  <NumberFlow 
                    value={seg.completionRate} 
                    className="text-lg font-bold text-foreground"
                  />
                  <span className="text-xs text-foreground-muted">%</span>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Insight */}
      <div className="p-4 bg-surface rounded-xl text-center">
        <p className="text-sm text-foreground-muted">
          {powerDays.length > 0 && recoveryDays.length > 0
            ? `💪 ${powerDays.join(' & ')} are your power days. 🔋 ${recoveryDays.join(' & ')} are lighter.`
            : powerDays.length > 0
            ? `🔥 ${powerDays.join(' & ')} are your most productive days!`
            : '⚖️ Your week is well balanced!'}
        </p>
      </div>
    </div>
  )
}
