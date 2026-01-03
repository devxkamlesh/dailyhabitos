'use client'

import { useState } from 'react'
import { Clock, Target, Timer } from 'lucide-react'
import type { EnergyHour } from '../types'

interface EnergyTimelineProps {
  data: EnergyHour[]
  peakHours: number[]
}

export function EnergyTimeline({ data, peakHours }: EnergyTimelineProps) {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null)
  const [hoveredBlock, setHoveredBlock] = useState<string | null>(null)
  
  const maxActivity = Math.max(...data.map(d => d.totalActivity), 1)
  const totalActivity = data.reduce((sum, h) => sum + h.totalActivity, 0)
  const totalHabits = data.reduce((sum, h) => sum + h.habitCompletions, 0)
  const totalFocus = data.reduce((sum, h) => sum + h.focusSessions, 0)
  
  const blocks = [
    { label: 'Night', hours: [0, 1, 2, 3, 4, 5], emoji: '🌙', color: 'from-indigo-500/20 to-indigo-500/5', accent: 'text-indigo-400', bg: 'bg-indigo-500/10', ring: 'ring-indigo-500/30' },
    { label: 'Morning', hours: [6, 7, 8, 9, 10, 11], emoji: '🌅', color: 'from-orange-500/20 to-orange-500/5', accent: 'text-orange-400', bg: 'bg-orange-500/10', ring: 'ring-orange-500/30' },
    { label: 'Afternoon', hours: [12, 13, 14, 15, 16, 17], emoji: '☀️', color: 'from-amber-500/20 to-amber-500/5', accent: 'text-amber-400', bg: 'bg-amber-500/10', ring: 'ring-amber-500/30' },
    { label: 'Evening', hours: [18, 19, 20, 21, 22, 23], emoji: '🌆', color: 'from-purple-500/20 to-purple-500/5', accent: 'text-purple-400', bg: 'bg-purple-500/10', ring: 'ring-purple-500/30' },
  ]

  const blockData = blocks.map(block => {
    const blockHours = data.filter(d => block.hours.includes(d.hour))
    const total = blockHours.reduce((sum, h) => sum + h.totalActivity, 0)
    const habits = blockHours.reduce((sum, h) => sum + h.habitCompletions, 0)
    const focus = blockHours.reduce((sum, h) => sum + h.focusSessions, 0)
    const percentage = totalActivity > 0 ? Math.round((total / totalActivity) * 100) : 0
    return { ...block, total, habits, focus, percentage }
  })

  const peakBlock = blockData.reduce((max, b) => b.total > max.total ? b : max)
  const hoveredHourData = hoveredHour !== null ? data[hoveredHour] : null

  // Format hour for display
  const formatHour = (hour: number) => {
    if (hour === 0) return '12am'
    if (hour === 12) return '12pm'
    return hour < 12 ? `${hour}am` : `${hour - 12}pm`
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock size={20} className="text-blue-500" />
          <div>
            <h3 className="font-semibold text-foreground">Energy Flow</h3>
            <p className="text-xs text-foreground-muted">Activity by time of day</p>
          </div>
        </div>
        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${peakBlock.bg} ${peakBlock.ring} ring-1`}>
          <span className="text-sm">{peakBlock.emoji}</span>
          <span className={`text-xs font-semibold ${peakBlock.accent}`}>{peakBlock.label}</span>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="flex items-center gap-3 p-3 bg-surface rounded-xl">
          <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
            <Clock size={18} className="text-blue-500" />
          </div>
          <div>
            <p className="text-lg font-bold text-foreground">{totalActivity}</p>
            <p className="text-xs text-foreground-muted">Total Activities</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-3 bg-surface rounded-xl">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center">
            <Target size={18} className="text-emerald-500" />
          </div>
          <div>
            <p className="text-lg font-bold text-foreground">{totalHabits}</p>
            <p className="text-xs text-foreground-muted">Habits Done</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-3 bg-surface rounded-xl">
          <div className="w-9 h-9 rounded-lg bg-purple-500/10 flex items-center justify-center">
            <Timer size={18} className="text-purple-500" />
          </div>
          <div>
            <p className="text-lg font-bold text-foreground">{totalFocus}</p>
            <p className="text-xs text-foreground-muted">Focus Sessions</p>
          </div>
        </div>
      </div>

      {/* 24-hour Timeline Chart - FIXED HEIGHT */}
      <div className="relative">
        <div className="h-32 bg-surface rounded-xl p-4 flex items-end gap-[3px]">
          {data.map((hour, i) => {
            const percentage = maxActivity > 0 ? (hour.totalActivity / maxActivity) * 100 : 0
            const isPeak = peakHours.includes(hour.hour)
            const isHovered = hoveredHour === i
            const hasActivity = hour.totalActivity > 0
            
            // Calculate bar height - minimum 8% for bars with activity, 3% for empty
            const barHeight = hasActivity ? Math.max(percentage, 15) : 5
            
            return (
              <div 
                key={i} 
                className="flex-1 h-full flex items-end relative group"
                onMouseEnter={() => setHoveredHour(i)}
                onMouseLeave={() => setHoveredHour(null)}
              >
                {/* Tooltip with fade animation - positioned above the bar */}
                <div className={`absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-20 px-2.5 py-2 bg-card border border-border text-[10px] rounded-lg shadow-lg whitespace-nowrap transition-all duration-200 ${
                  isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1 pointer-events-none'
                }`}>
                  <p className="font-bold text-foreground">{formatHour(hour.hour)}</p>
                  <p className="text-foreground-muted">{hour.totalActivity} activities</p>
                  <p className="text-foreground-muted">{hour.habitCompletions} habits • {hour.focusSessions} focus</p>
                </div>
                
                {/* Bar */}
                <div
                  className={`w-full rounded-t cursor-pointer transition-all duration-150 ${
                    isHovered 
                      ? 'bg-primary' 
                      : isPeak 
                      ? 'bg-primary' 
                      : hasActivity 
                      ? 'bg-primary/60 group-hover:bg-primary/80' 
                      : 'bg-surface-secondary'
                  }`}
                  style={{ 
                    height: `${barHeight}%`,
                    transform: isHovered ? 'scaleY(1.1)' : 'scaleY(1)',
                    transformOrigin: 'bottom'
                  }}
                />
              </div>
            )
          })}
        </div>
        
        {/* Time labels */}
        <div className="flex justify-between text-xs text-foreground-muted mt-2 px-1">
          <span>12am</span>
          <span>6am</span>
          <span>12pm</span>
          <span>6pm</span>
          <span>12am</span>
        </div>
      </div>

      {/* Time Blocks */}
      <div className="grid grid-cols-4 gap-2">
        {blockData.map(block => {
          const isPeak = block.label === peakBlock.label
          const isHovered = hoveredBlock === block.label
          
          return (
            <div 
              key={block.label} 
              className={`relative overflow-hidden text-center p-4 rounded-xl cursor-pointer transition-all duration-200 ${
                isPeak 
                  ? `${block.bg} ring-1 ${block.ring}` 
                  : 'bg-surface hover:bg-surface-secondary'
              } ${isHovered ? 'scale-[1.02]' : ''}`}
              onMouseEnter={() => setHoveredBlock(block.label)}
              onMouseLeave={() => setHoveredBlock(null)}
            >
              {/* Background gradient */}
              <div className={`absolute inset-0 bg-gradient-to-b ${block.color} opacity-0 ${isHovered || isPeak ? 'opacity-100' : ''} transition-opacity`} />
              
              <div className="relative">
                <span className="text-2xl">{block.emoji}</span>
                <p className="text-xs text-foreground-muted mt-1">{block.label}</p>
                <p className={`text-2xl font-bold mt-1 ${isPeak ? block.accent : 'text-foreground'}`}>
                  {block.total}
                </p>
                <p className="text-xs text-foreground-muted">{block.percentage}% of day</p>
                
                {/* Activity breakdown */}
                <div className="flex justify-center gap-3 mt-2 text-xs">
                  <span className="flex items-center gap-1 text-emerald-500">
                    <Target size={12} />
                    {block.habits}
                  </span>
                  <span className="flex items-center gap-1 text-purple-500">
                    <Timer size={12} />
                    {block.focus}
                  </span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Peak Hours */}
      {peakHours.length > 0 && (
        <div className="flex items-center justify-between p-4 bg-surface rounded-xl">
          <div>
            <p className="font-medium text-foreground">Peak Hours</p>
            <p className="text-sm text-foreground-muted">Your most productive times</p>
          </div>
          <div className="flex gap-2">
            {peakHours.slice(0, 3).map(hour => (
              <span key={hour} className="px-3 py-1.5 bg-primary/10 text-primary text-sm font-semibold rounded-lg">
                {formatHour(hour)}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Insight */}
      <p className="text-sm text-foreground-muted text-center">
        {peakBlock.label === 'Morning' 
          ? '🌅 You\'re a morning person! Your energy peaks before noon.'
          : peakBlock.label === 'Afternoon'
          ? '☀️ Afternoon is your power zone. Schedule important tasks then.'
          : peakBlock.label === 'Evening'
          ? '🌆 You come alive in the evening. Protect this productive time.'
          : '🌙 Night owl detected! Consider if late nights serve your goals.'}
      </p>
    </div>
  )
}
