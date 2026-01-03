'use client'

import { useState, useEffect, useMemo } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { BarChart3, ArrowUpRight, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface DashboardChartProps {
  monthlyData: Array<{ day: number; completed: number; total: number; percentage: number; date?: string }>
  currentMonth: string
}

export function DashboardChart({ monthlyData, currentMonth }: DashboardChartProps) {
  const router = useRouter()
  const [timeRange, setTimeRange] = useState<'7d' | '30d'>('7d')
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('dashboard-chart-range')
    if (saved === '7d' || saved === '30d') setTimeRange(saved)
  }, [])

  const handleTimeRangeChange = (value: '7d' | '30d') => {
    setTimeRange(value)
    localStorage.setItem('dashboard-chart-range', value)
  }

  const handleRefresh = () => {
    setSyncing(true)
    router.refresh()
    setTimeout(() => setSyncing(false), 1000)
  }

  const chartData = useMemo(() => {
    // monthlyData is now 30 days where day 30 is today
    const daysToShow = timeRange === '7d' ? 7 : 30
    const startIndex = 30 - daysToShow // For 7d: start at index 23, for 30d: start at index 0
    return monthlyData.slice(startIndex).map((d) => {
      // Format the label to show actual date (e.g., "Dec 25" or just day number)
      const dateLabel = d.date ? new Date(d.date + 'T00:00:00').getDate().toString() : d.day.toString()
      return { name: dateLabel, completed: d.completed, total: d.total, percentage: d.percentage }
    })
  }, [monthlyData, timeRange])

  const maxValue = useMemo(() => Math.ceil(Math.max(...chartData.map(d => Math.max(d.completed, d.total)), 1) * 1.2), [chartData])

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null
    const data = payload[0].payload
    return (
      <div className="rounded-2xl border border-border bg-card p-3 shadow-xl">
        <p className="font-semibold text-foreground mb-2">Day {label}</p>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between gap-4"><span className="text-foreground-muted">Completed</span><span className="font-medium text-primary">{data.completed}</span></div>
          <div className="flex justify-between gap-4"><span className="text-foreground-muted">Total</span><span className="font-medium text-foreground">{data.total}</span></div>
          <div className="flex justify-between gap-4 pt-1 border-t border-border">
            <span className="text-foreground-muted">Rate</span>
            <span className={`font-bold ${data.percentage === 100 ? 'text-accent-success' : data.percentage >= 50 ? 'text-accent-warning' : 'text-accent-error'}`}>{data.percentage}%</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="p-5 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10"><BarChart3 size={20} className="text-primary" /></div>
            <div>
              <h2 className="text-base font-semibold text-foreground">Progress Overview</h2>
              <p className="text-sm text-foreground-muted">{currentMonth}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={handleRefresh}
              disabled={syncing}
              className="p-1.5 rounded-lg hover:bg-surface transition-colors disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw size={14} className={`text-foreground-muted ${syncing ? 'animate-spin' : ''}`} />
            </button>
            <div className="flex p-1 bg-surface rounded-xl">
              <button onClick={() => handleTimeRangeChange('7d')} className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${timeRange === '7d' ? 'bg-card text-foreground shadow-sm' : 'text-foreground-muted hover:text-foreground'}`}>7 Days</button>
              <button onClick={() => handleTimeRangeChange('30d')} className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${timeRange === '30d' ? 'bg-card text-foreground shadow-sm' : 'text-foreground-muted hover:text-foreground'}`}>30 Days</button>
            </div>
            <Link href="/analytics" className="flex items-center gap-1 text-sm font-medium text-primary">Details <ArrowUpRight size={14} /></Link>
          </div>
        </div>
      </div>

      <div className="px-5 pb-5">
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--foreground-muted)', fontSize: 11 }} tickMargin={10} interval="preserveStartEnd" />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--foreground-muted)', fontSize: 11 }} tickMargin={10} allowDecimals={false} domain={[0, maxValue]} width={30} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="total" stroke="var(--foreground-muted)" strokeWidth={2} strokeDasharray="5 5" fill="transparent" dot={false} />
              <Area type="monotone" dataKey="completed" stroke="var(--primary)" strokeWidth={2.5} fill="url(#colorCompleted)" dot={{ r: 3, fill: 'var(--primary)', stroke: 'var(--card)', strokeWidth: 2 }} activeDot={{ r: 5, fill: 'var(--primary)', stroke: 'var(--card)', strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-primary" /><span className="text-sm text-foreground-muted">Completed</span></div>
          <div className="flex items-center gap-2"><div className="w-6 h-0 border-t-2 border-dashed border-foreground-muted" /><span className="text-sm text-foreground-muted">Total</span></div>
        </div>
      </div>
    </div>
  )
}
