'use client'

import { useMemo, useState } from 'react'
import { Calendar } from 'lucide-react'
import { useHabits } from '@/components/providers/HabitsProvider'
import { isDone } from '@/lib/habits/rules'
import { longDay } from '@/lib/habits/words'

// Theme-aware level colors
const levelColors = [
  'bg-border/30',         // 0 - no activity
  'bg-primary/30',        // 1 - low
  'bg-primary/50',        // 2 - medium-low
  'bg-primary/75',        // 3 - medium-high
  'bg-primary',           // 4 - high (perfect)
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function ActivityHeatmap() {
  const { habits, today } = useHabits()
  const currentYear = Number(today.slice(0, 4))
  const [hoveredDay, setHoveredDay] = useState<{ date: string; count: number; x: number; y: number; isBottom: boolean } | null>(null)

  const { weeks, monthLabels } = useMemo(() => {
    // How many habits were done on each day.
    const counts = new Map<string, number>()
    for (const habit of habits) {
      for (const day of habit.amounts.keys()) if (isDone(habit, day)) counts.set(day, (counts.get(day) ?? 0) + 1)
    }
    const most = Math.max(1, ...counts.values())
    
    // Start from Jan 1 of current year, adjusted to start of week (Sunday)
    const startDate = new Date(currentYear, 0, 1)
    const startDay = startDate.getDay()
    const adjustedStart = new Date(startDate)
    adjustedStart.setDate(adjustedStart.getDate() - startDay)
    
    const endDate = new Date(currentYear, 11, 31)
    const weeks: Array<Array<{ level: number; isCurrentYear: boolean; date: string; count: number }>> = []
    const monthLabels: Array<{ month: string; weekIndex: number }> = []
    const currentDate = new Date(adjustedStart)
    
    let lastMonth = -1
    
    while (currentDate <= endDate || weeks.length < 53) {
      const week: typeof weeks[0] = []
      
      // Check first day of this week for month label
      const weekStart = new Date(currentDate)
      if (weekStart.getFullYear() === currentYear && weekStart.getMonth() !== lastMonth) {
        if (weekStart.getDate() <= 7) {
          monthLabels.push({ month: MONTHS[weekStart.getMonth()], weekIndex: weeks.length })
          lastMonth = weekStart.getMonth()
        }
      }
      
      for (let d = 0; d < 7; d++) {
        const cellDate = new Date(currentDate)
        const dateStr = formatLocalDate(cellDate)
        const isCurrentYear = cellDate.getFullYear() === currentYear
        const isFuture = dateStr > today
        
        if (isCurrentYear && !isFuture) {
          const count = counts.get(dateStr) ?? 0
          const level = Math.ceil((count / most) * 4)
          week.push({ level, isCurrentYear: true, date: dateStr, count })
        } else {
          week.push({ level: 0, isCurrentYear, date: dateStr, count: 0 })
        }
        
        currentDate.setDate(currentDate.getDate() + 1)
      }
      
      weeks.push(week)
      if (currentDate.getFullYear() > currentYear && weeks.length >= 52) break
    }
    
    return { weeks, monthLabels }
  }, [habits, currentYear, today])

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  
  // Larger cell size for better visibility
  const cellSize = 15
  const gap = 4

  const handleMouseEnter = (day: { date: string; count: number; isCurrentYear: boolean }, dayIndex: number, e: React.MouseEvent) => {
    if (!day.isCurrentYear) return
    const rect = e.currentTarget.getBoundingClientRect()
    const containerRect = e.currentTarget.closest('.heatmap-container')?.getBoundingClientRect()
    if (containerRect) {
      // Position tooltip above for bottom rows (Thu, Fri, Sat - indices 4, 5, 6), below for top rows
      const isBottomRow = dayIndex >= 4
      setHoveredDay({
        date: day.date,
        count: day.count,
        x: rect.left - containerRect.left + cellSize / 2,
        y: isBottomRow 
          ? rect.top - containerRect.top - 8  // Above the cell
          : rect.bottom - containerRect.top + 8,  // Below the cell
        isBottom: isBottomRow,
      })
    }
  }

  return (
    <div className="rounded-2xl border-2 border-border bg-card p-6">
      {/* Header */}
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
          <Calendar size={20} className="text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">{currentYear} Activity</h2>
          <p className="text-sm text-foreground-muted">How much you did each day</p>
        </div>
      </div>

      {/* Heatmap Container */}
      <div className="overflow-x-auto overflow-y-visible">
        <div className="heatmap-container relative" style={{ minWidth: `${weeks.length * (cellSize + gap) + 40}px` }}>
          {/* Month Labels */}
          <div className="relative h-6 mb-2 ml-10">
            {monthLabels.map((item, i) => (
              <span 
                key={i} 
                className="absolute text-xs text-foreground-muted font-medium"
                style={{ left: `${item.weekIndex * (cellSize + gap)}px` }}
              >
                {item.month}
              </span>
            ))}
          </div>
          
          {/* Grid with Day Labels */}
          <div className="flex" style={{ marginTop: '15px', marginBottom: '15px' }}>
            {/* Day labels */}
            <div className="flex flex-col mr-2" style={{ gap: `${gap}px` }}>
              {dayLabels.map((day, i) => (
                <div 
                  key={i} 
                  className="text-[10px] text-foreground-muted text-right pr-1"
                  style={{ 
                    height: `${cellSize}px`, 
                    lineHeight: `${cellSize}px`,
                    visibility: i % 2 === 1 ? 'visible' : 'hidden' 
                  }}
                >
                  {day}
                </div>
              ))}
            </div>
            
            {/* Heatmap grid */}
            <div className="flex" style={{ gap: `${gap}px` }}>
              {weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col" style={{ gap: `${gap}px` }}>
                  {week.map((day, di) => (
                    <div
                      key={di}
                      onMouseEnter={(e) => handleMouseEnter(day, di, e)}
                      onMouseLeave={() => setHoveredDay(null)}
                      className={`rounded-sm transition-all cursor-pointer ${
                        day.isCurrentYear 
                          ? `${levelColors[day.level]} hover:ring-2 hover:ring-primary hover:ring-offset-1 hover:ring-offset-background` 
                          : 'bg-transparent'
                      }`}
                      style={{ width: `${cellSize}px`, height: `${cellSize}px` }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Tooltip - positioned below for top rows, above for bottom rows */}
          {hoveredDay && (
            <div 
              className={`absolute z-50 px-3 py-2 text-xs bg-surface border border-border rounded-lg shadow-xl pointer-events-none transform -translate-x-1/2 ${
                hoveredDay.isBottom ? '-translate-y-full' : ''
              }`}
              style={{ left: hoveredDay.x, top: hoveredDay.y }}
            >
              <div className="font-medium text-foreground">{longDay(hoveredDay.date)}</div>
              <div className="text-foreground-muted">
                {hoveredDay.count > 0 ? `${hoveredDay.count} habit${hoveredDay.count > 1 ? 's' : ''} done` : 'Nothing done'}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex items-center justify-end gap-2 text-xs text-foreground-muted">
        <span>Less</span>
        {levelColors.map((color, i) => (
          <div 
            key={i} 
            className={`rounded-sm ${color}`}
            style={{ width: `${cellSize}px`, height: `${cellSize}px` }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  )
}
