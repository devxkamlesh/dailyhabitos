'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react'
import type { HeatmapDay } from '../types'

interface ConsistencyHeatmapProps {
  data: HeatmapDay[]
  onDayClick?: (day: HeatmapDay) => void
}

export function ConsistencyHeatmap({ data, onDayClick }: ConsistencyHeatmapProps) {
  const [selectedDay, setSelectedDay] = useState<HeatmapDay | null>(null)
  const [viewOffset, setViewOffset] = useState(0)

  const weeksToShow = 16
  const endIndex = Math.max(0, data.length - (viewOffset * weeksToShow * 7))
  const startIndex = Math.max(0, endIndex - weeksToShow * 7)
  const visibleData = data.slice(startIndex, endIndex)

  // Group by weeks
  const weeks: (HeatmapDay | null)[][] = []
  if (visibleData.length > 0) {
    const firstDate = new Date(visibleData[0].date)
    const firstDayOfWeek = firstDate.getDay()
    let currentWeek: (HeatmapDay | null)[] = Array(firstDayOfWeek).fill(null)
    
    visibleData.forEach((day) => {
      const dayOfWeek = new Date(day.date).getDay()
      if (dayOfWeek === 0 && currentWeek.length > 0) {
        while (currentWeek.length < 7) currentWeek.push(null)
        weeks.push(currentWeek)
        currentWeek = []
      }
      currentWeek.push(day)
    })
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) currentWeek.push(null)
      weeks.push(currentWeek)
    }
  }

  const getColor = (rate: number) => {
    if (rate === 0) return 'bg-surface-secondary'
    if (rate < 25) return 'bg-emerald-900/60'
    if (rate < 50) return 'bg-emerald-700/70'
    if (rate < 75) return 'bg-emerald-600/80'
    if (rate < 100) return 'bg-emerald-500/90'
    return 'bg-emerald-500'
  }

  const handleDayClick = (day: HeatmapDay | null) => {
    if (!day) return
    setSelectedDay(selectedDay?.date === day.date ? null : day)
    onDayClick?.(day)
  }

  const validDays = visibleData.filter(d => d)
  const perfectDays = validDays.filter(d => d.isPerfect).length
  const avgCompletion = validDays.length > 0 
    ? Math.round(validDays.reduce((sum, d) => sum + d.completionRate, 0) / validDays.length)
    : 0

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar size={20} className="text-emerald-500" />
          <div>
            <h3 className="font-semibold text-foreground">Consistency Heatmap</h3>
            <p className="text-xs text-foreground-muted">{weeksToShow} weeks overview</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setViewOffset(v => v + 1)}
            disabled={startIndex <= 0}
            className="p-2 rounded-lg hover:bg-surface disabled:opacity-30 transition-colors"
          >
            <ChevronLeft size={18} className="text-foreground-muted" />
          </button>
          <button
            onClick={() => setViewOffset(v => v - 1)}
            disabled={viewOffset <= 0}
            className="p-2 rounded-lg hover:bg-surface disabled:opacity-30 transition-colors"
          >
            <ChevronRight size={18} className="text-foreground-muted" />
          </button>
        </div>
      </div>

      {/* Heatmap Grid - LARGER CELLS, LESS GAP */}
      <div className="overflow-x-auto">
        <div className="inline-flex gap-1">
          {/* Day labels */}
          <div className="flex flex-col gap-1 pr-2">
            {dayLabels.map((day, i) => (
              <div key={i} className="h-5 text-xs text-foreground-muted flex items-center justify-end">
                {i % 2 === 0 ? day : ''}
              </div>
            ))}
          </div>
          
          {/* Weeks grid */}
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1">
              {week.map((day, di) => (
                <button
                  key={di}
                  onClick={() => handleDayClick(day)}
                  disabled={!day}
                  className={`w-5 h-5 rounded transition-all ${
                    day 
                      ? `${getColor(day.completionRate)} hover:ring-2 hover:ring-primary/50 cursor-pointer ${
                          selectedDay?.date === day.date ? 'ring-2 ring-primary' : ''
                        }` 
                      : 'bg-transparent'
                  }`}
                  title={day ? `${day.date}: ${day.completionRate}%` : ''}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Legend & Stats */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 text-xs text-foreground-muted">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="w-4 h-4 rounded bg-surface-secondary" />
            <div className="w-4 h-4 rounded bg-emerald-900/60" />
            <div className="w-4 h-4 rounded bg-emerald-700/70" />
            <div className="w-4 h-4 rounded bg-emerald-600/80" />
            <div className="w-4 h-4 rounded bg-emerald-500" />
          </div>
          <span>More</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-foreground-muted">
            <strong className="text-foreground">{perfectDays}</strong> perfect days
          </span>
          <span className="text-foreground-muted">
            <strong className="text-foreground">{avgCompletion}%</strong> avg
          </span>
        </div>
      </div>

      {/* Selected Day Detail */}
      {selectedDay && (
        <div className="flex items-center justify-between p-4 bg-surface rounded-xl">
          <div>
            <p className="font-medium text-foreground">
              {new Date(selectedDay.date).toLocaleDateString('en-US', { 
                weekday: 'long', 
                month: 'short', 
                day: 'numeric' 
              })}
            </p>
            <p className="text-sm text-foreground-muted">
              {selectedDay.habitsCompleted} of {selectedDay.habitsTotal} habits completed
            </p>
          </div>
          <div className="text-right">
            <p className={`text-2xl font-bold ${selectedDay.isPerfect ? 'text-emerald-500' : 'text-foreground'}`}>
              {selectedDay.completionRate}%
            </p>
            {selectedDay.isPerfect && (
              <p className="text-xs text-emerald-500 font-medium">Perfect day! 🎉</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
