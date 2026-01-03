'use client'

import { useState } from 'react'
import { TrendingUp, BarChart3, Activity, RefreshCw } from 'lucide-react'

interface DayData {
  day: number
  completed: number
  total: number
  percentage: number
}

interface Props {
  monthlyData: DayData[]
  currentMonth: string
  todayPercentage: number
  onRefresh?: () => void
}

export function ProgressChart({ monthlyData, currentMonth, todayPercentage, onRefresh }: Props) {
  const [activeTab, setActiveTab] = useState<'bar' | 'line'>('bar')
  const [syncing, setSyncing] = useState(false)
  const today = new Date().getDate()
  const average = Math.round(monthlyData.slice(0, today).reduce((sum, d) => sum + d.percentage, 0) / today || 0)

  const handleRefresh = async () => {
    if (onRefresh) {
      setSyncing(true)
      await onRefresh()
      setSyncing(false)
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-accent-success/10">
            <Activity size={18} className="text-accent-success" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Progress Overview</h2>
            <p className="text-xs text-foreground-muted">{currentMonth}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Refresh Button */}
          {onRefresh && (
            <button 
              onClick={handleRefresh}
              disabled={syncing}
              className="p-1.5 rounded-lg hover:bg-surface transition-colors disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw size={14} className={`text-foreground-muted ${syncing ? 'animate-spin' : ''}`} />
            </button>
          )}
          
          {/* Tabs */}
          <div className="flex items-center gap-1 p-1 bg-surface/50 rounded-lg">
            <button
              onClick={() => setActiveTab('bar')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === 'bar' 
                  ? 'bg-card text-foreground shadow-sm' 
                  : 'text-foreground-muted hover:text-foreground'
              }`}
            >
              <BarChart3 size={14} />
              Bar
            </button>
            <button
              onClick={() => setActiveTab('line')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === 'line' 
                  ? 'bg-card text-foreground shadow-sm' 
                  : 'text-foreground-muted hover:text-foreground'
              }`}
            >
              <TrendingUp size={14} />
              Trend
            </button>
          </div>
        </div>
      </div>
      
      <div className="p-5">
        {/* Legend */}
        <div className="flex items-center gap-4 mb-4 text-[10px] text-foreground-muted">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-accent-success" /> ≥80%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-accent-warning" /> ≥50%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-primary/40" /> &lt;50%
          </span>
        </div>

        {/* Chart Area */}
        <div className="relative h-56 bg-surface/30 rounded-xl overflow-hidden">
          {/* Goal line */}
          <div className="absolute left-12 right-4 top-[20%] border-t border-dashed border-accent-success/40 z-10" />
          <div className="absolute right-4 top-[16%] text-[10px] text-accent-success/80 font-medium z-10">80%</div>
          
          {/* 50% line */}
          <div className="absolute left-12 right-4 top-[50%] border-t border-dashed border-white/10 z-10" />
          
          {/* Y-axis */}
          <div className="absolute left-3 top-4 bottom-8 w-8 flex flex-col justify-between text-[10px] text-foreground-muted">
            <span>100%</span>
            <span>50%</span>
            <span>0%</span>
          </div>

          {/* Bar Chart */}
          {activeTab === 'bar' && (
            <div className="absolute left-12 right-4 top-4 bottom-8 flex items-end gap-[3px]">
              {monthlyData.map((day, i) => {
                const height = Math.max(day.percentage, 3)
                const isToday = day.day === today
                const meetsGoal = day.percentage >= 80
                const isGood = day.percentage >= 50
                const isFuture = day.day > today
                
                return (
                  <div key={i} className="flex-1 group relative flex flex-col justify-end h-full">
                    <div
                      className={`w-full rounded-t transition-all duration-200 ${
                        isFuture 
                          ? 'bg-white/5'
                          : isToday 
                            ? 'bg-primary shadow-lg shadow-primary/30' 
                            : meetsGoal 
                              ? 'bg-accent-success' 
                              : isGood
                                ? 'bg-accent-warning'
                                : 'bg-primary/50'
                      }`}
                      style={{ height: isFuture ? '0%' : `${height}%` }}
                    />
                    
                    {/* Tooltip */}
                    {!isFuture && (
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-30 pointer-events-none">
                        <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-xl text-center whitespace-nowrap">
                          <p className="text-[10px] text-foreground-muted mb-0.5">Day {day.day}</p>
                          <p className={`text-base font-bold ${meetsGoal ? 'text-accent-success' : isGood ? 'text-accent-warning' : 'text-primary'}`}>
                            {day.percentage}%
                          </p>
                          <p className="text-[9px] text-foreground-muted">{day.completed}/{day.total} habits</p>
                          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-card border-r border-b border-border rotate-45" />
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* Line Chart */}
          {activeTab === 'line' && (
            <div className="absolute left-12 right-4 top-4 bottom-8">
              <svg 
                className="w-full h-full" 
                viewBox={`0 0 ${monthlyData.length * 10} 100`} 
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="rgb(var(--color-primary))" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="rgb(var(--color-primary))" stopOpacity="0.05" />
                  </linearGradient>
                </defs>
                
                {/* Area fill */}
                {today > 0 && (
                  <polygon
                    points={
                      monthlyData.slice(0, today).map((d, i) => 
                        `${i * 10 + 5},${100 - d.percentage}`
                      ).join(' ') + 
                      ` ${(today - 1) * 10 + 5},100 5,100`
                    }
                    fill="url(#areaGradient)"
                  />
                )}
                
                {/* Line */}
                {today > 0 && (
                  <polyline
                    points={monthlyData.slice(0, today).map((d, i) => 
                      `${i * 10 + 5},${100 - d.percentage}`
                    ).join(' ')}
                    fill="none"
                    stroke="rgb(var(--color-primary))"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                
                {/* Data points */}
                {monthlyData.slice(0, today).map((d, i) => {
                  const x = i * 10 + 5
                  const y = 100 - d.percentage
                  const isToday = d.day === today
                  const meetsGoal = d.percentage >= 80
                  const isGood = d.percentage >= 50
                  
                  return (
                    <circle
                      key={i}
                      cx={x}
                      cy={y}
                      r={isToday ? 4 : 2}
                      fill={
                        isToday 
                          ? 'rgb(var(--color-primary))' 
                          : meetsGoal 
                            ? 'rgb(var(--color-accent-success))' 
                            : isGood 
                              ? 'rgb(var(--color-accent-warning))' 
                              : 'rgb(var(--color-primary))'
                      }
                      className={isToday ? 'drop-shadow-lg' : ''}
                      vectorEffect="non-scaling-stroke"
                    />
                  )
                })}
              </svg>
            </div>
          )}
          
          {/* X-axis */}
          <div className="absolute bottom-2 left-12 right-4 flex justify-between text-[10px] text-foreground-muted">
            <span>1</span>
            <span className="text-primary font-medium">Today ({today})</span>
            <span>{monthlyData.length}</span>
          </div>
        </div>
        
        {/* Footer Stats - Simplified */}
        <div className="mt-5 pt-4 border-t border-border/50 flex items-center justify-between">
          <div>
            <p className="text-xs text-foreground-muted mb-1">Monthly Average</p>
            <p className={`text-2xl font-bold ${average >= 80 ? 'text-accent-success' : average >= 50 ? 'text-accent-warning' : 'text-foreground'}`}>
              {average}%
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-foreground-muted mb-1">Today</p>
            <p className={`text-2xl font-bold ${todayPercentage >= 80 ? 'text-accent-success' : todayPercentage >= 50 ? 'text-accent-warning' : 'text-primary'}`}>
              {todayPercentage}%
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
