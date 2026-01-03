'use client'

import { useEffect, useState, useCallback, memo, useMemo } from 'react'
import { TrendingUp } from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from 'recharts'

interface DailyData {
  date: string
  day: number
  completed: number
  total: number
  percentage: number
}

interface MonthlyGraphProps {
  dailyData: DailyData[]
  loading?: boolean
}

interface YearHeatmapProps {
  heatmapData: Map<string, { count: number; level: 0 | 1 | 2 | 3 | 4 }>
}

const CustomTooltip = memo(({ active, payload }: { active?: boolean; payload?: Array<{ payload: DailyData }> }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload
    return (
      <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
        <p className="font-semibold">Day {data.day}</p>
        <p className="text-sm text-foreground-muted">
          {data.completed}/{data.total} completed
        </p>
        <p className="text-sm text-primary font-medium">
          {data.percentage}%
        </p>
      </div>
    )
  }
  return null
})
CustomTooltip.displayName = 'CustomTooltip'

function YearHeatmapInline({ heatmapData }: YearHeatmapProps) {
  const [hoveredDay, setHoveredDay] = useState<{ date: string; count: number; x: number; y: number } | null>(null)

  const getColorForLevel = (level: 0 | 1 | 2 | 3 | 4) => {
    const colors = {
      0: 'bg-surface',
      1: 'bg-green-900/50',
      2: 'bg-green-700/70',
      3: 'bg-green-500',
      4: 'bg-green-400'
    }
    return colors[level]
  }

  const generateYearGrid = () => {
    const year = new Date().getFullYear()
    const startOfYear = new Date(year, 0, 1)
    const endOfYear = new Date(year, 11, 31)
    
    const firstDay = new Date(startOfYear)
    while (firstDay.getDay() !== 0) {
      firstDay.setDate(firstDay.getDate() - 1)
    }
    
    const weeks: (Date | null)[][] = []
    const currentDate = new Date(firstDay)
    
    while (currentDate <= endOfYear || weeks.length < 53) {
      const week: (Date | null)[] = []
      for (let i = 0; i < 7; i++) {
        const d = new Date(currentDate)
        if (d.getFullYear() === year) {
          week.push(d)
        } else {
          week.push(null)
        }
        currentDate.setDate(currentDate.getDate() + 1)
      }
      weeks.push(week)
      if (currentDate > endOfYear && week.every(d => d === null || d > endOfYear)) break
    }
    
    return weeks
  }

  const weeks = generateYearGrid()

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
  }

  const getLocalDateString = (date: Date) => {
    return date.toISOString().split('T')[0]
  }

  return (
    <div className="mt-4 pt-4 border-t border-border relative">
      <div className="flex gap-[3px] justify-center overflow-x-auto">
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="flex flex-col gap-[3px]">
            {week.map((date, dayIndex) => {
              if (!date) {
                return <div key={dayIndex} className="w-[10px] h-[10px]" />
              }
              
              const dateStr = getLocalDateString(date)
              const dayData = heatmapData.get(dateStr)
              const level = dayData?.level || 0
              const count = dayData?.count || 0

              return (
                <div
                  key={dayIndex}
                  className={`w-[10px] h-[10px] rounded-[2px] cursor-pointer hover:scale-110 hover:ring-1 hover:ring-white/20 transition-transform duration-100 ${getColorForLevel(level)}`}
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect()
                    setHoveredDay({ date: dateStr, count, x: rect.left, y: rect.top })
                  }}
                  onMouseLeave={() => setHoveredDay(null)}
                />
              )
            })}
          </div>
        ))}
      </div>
      
      {hoveredDay && (
        <div 
          className="fixed z-50 bg-card border border-border rounded-lg px-3 py-2 shadow-xl pointer-events-none"
          style={{ left: hoveredDay.x - 60, top: hoveredDay.y - 55 }}
        >
          <div className="text-xs font-medium">{formatDate(hoveredDay.date)}</div>
          <div className="text-xs text-foreground-muted">
            {hoveredDay.count} habit{hoveredDay.count !== 1 ? 's' : ''} completed
          </div>
        </div>
      )}

      <div className="flex items-center justify-center gap-2 mt-3 text-xs text-foreground-muted">
        <span>Less</span>
        <div className="flex gap-1">
          {[0, 1, 2, 3, 4].map(level => (
            <div key={level} className={`w-[10px] h-[10px] rounded-[2px] ${getColorForLevel(level as 0 | 1 | 2 | 3 | 4)}`} />
          ))}
        </div>
        <span>More</span>
      </div>
    </div>
  )
}

export function MonthlyGraph({ dailyData, loading }: MonthlyGraphProps) {
  const [chartKey, setChartKey] = useState(0)
  const [heatmapData] = useState<Map<string, { count: number; level: 0 | 1 | 2 | 3 | 4 }>>(new Map())

  useEffect(() => {
    setChartKey(prev => prev + 1)
  }, [dailyData])

  const currentMonth = useMemo(() => 
    new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), 
    []
  )

  const summaryStats = useMemo(() => {
    const totalCompleted = dailyData.reduce((sum, d) => sum + d.completed, 0)
    const avgCompletion = dailyData.length > 0 
      ? Math.round(dailyData.reduce((sum, d) => sum + d.percentage, 0) / dailyData.length)
      : 0
    const perfectDays = dailyData.filter(d => d.percentage === 100).length
    
    return { totalCompleted, avgCompletion, perfectDays }
  }, [dailyData])

  if (loading) {
    return (
      <div className="bg-card/50 p-6 rounded-2xl border border-border h-full">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-surface rounded-lg animate-pulse" />
            <div className="h-6 w-40 bg-surface rounded animate-pulse" />
          </div>
          <div className="h-4 w-28 bg-surface rounded animate-pulse" />
        </div>
        <div className="h-64 bg-surface/50 rounded-xl animate-pulse" />
      </div>
    )
  }

  return (
    <div className="bg-card p-6 rounded-2xl border border-border h-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <TrendingUp size={20} className="text-primary" />
          <h2 className="text-xl font-semibold">Monthly Progress</h2>
        </div>
        <span className="text-sm text-foreground-muted">{currentMonth}</span>
      </div>

      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            key={chartKey}
            data={dailyData}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorPercentage" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="day" 
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#888888', fontSize: 12 }}
              interval={4}
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#888888', fontSize: 12 }}
              domain={[0, 100]}
              tickFormatter={(value) => `${value}%`}
            />
            <Tooltip 
              content={<CustomTooltip />} 
              cursor={false}
            />
            <Area
              type="monotone"
              dataKey="percentage"
              stroke="#6366f1"
              strokeWidth={2}
              fill="url(#colorPercentage)"
              dot={false}
              activeDot={{ fill: '#6366f1', strokeWidth: 2, stroke: '#fff', r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 pt-4 border-t border-border grid grid-cols-3 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-primary">{summaryStats.totalCompleted}</div>
          <div className="text-xs text-foreground-muted">Total Completed</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-500">{summaryStats.avgCompletion}%</div>
          <div className="text-xs text-foreground-muted">Avg Completion</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-yellow-500">{summaryStats.perfectDays}</div>
          <div className="text-xs text-foreground-muted">Perfect Days</div>
        </div>
      </div>

      <YearHeatmapInline heatmapData={heatmapData} />
    </div>
  )
}

export default memo(MonthlyGraph)
