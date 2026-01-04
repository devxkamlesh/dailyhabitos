'use client'

import { useEffect, useState, useMemo } from 'react'
import { Users, Target, CheckCircle, TrendingUp, DollarSign, Calendar, ArrowUp, ArrowDown, Activity, RefreshCw } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

interface Analytics {
  users: {
    total: number
    new_today: number
    new_week: number
    new_month: number
    by_plan: Record<string, number>
  }
  habits: {
    total: number
    active: number
    completions_today: number
    completions_week: number
    completions_month: number
    avg_per_user: number
  }
  revenue: {
    total: number
    this_month: number
    last_month: number
    by_plan: Record<string, number>
  }
}

interface ApiLogEntry {
  id: string
  created_at: string
  method: string
  path: string
  status_code: number
  response_time: number
}

interface ApiActivityData {
  label: string
  GET: number
  POST: number
  PUT: number
  PATCH: number
  DELETE: number
  errors: number
  total: number
}

interface TooltipPayloadItem {
  name: string
  value: number
  color: string
}

type ChartTimeRange = '30s' | '5m' | '1h' | '24h' | '7d' | '30d'

const toPercent = (decimal: number) => `${(decimal * 100).toFixed(0)}%`

const getPercent = (value: number, total: number) => {
  const ratio = total > 0 ? value / total : 0
  return toPercent(ratio)
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: TooltipPayloadItem[]; label?: string }) => {
  if (active && payload && payload.length) {
    const total = payload.reduce((sum, entry) => sum + (entry.value || 0), 0)
    return (
      <div className="bg-card border border-border rounded-lg shadow-xl p-3">
        <p className="font-medium text-foreground mb-2">{label}</p>
        <div className="space-y-1">
          {payload.map((entry, index) => (
            <p key={index} className="flex justify-between gap-4 text-sm">
              <span style={{ color: entry.color }}>{entry.name}:</span>
              <span className="text-foreground font-medium">{entry.value} ({getPercent(entry.value, total)})</span>
            </p>
          ))}
          <p className="flex justify-between gap-4 text-sm pt-1 border-t border-border mt-1">
            <span className="text-foreground-muted">Total:</span>
            <span className="text-foreground font-bold">{total}</span>
          </p>
        </div>
      </div>
    )
  }
  return null
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [apiLogs, setApiLogs] = useState<ApiLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d')
  const [chartTimeRange, setChartTimeRange] = useState<ChartTimeRange>('7d')

  const fetchData = async () => {
    try {
      const [analyticsRes, apiLogsRes] = await Promise.all([
        fetch('/api/admin/analytics'),
        fetch('/api/admin/api-logs?pageSize=1000')
      ])
      
      if (analyticsRes.ok) {
        const data = await analyticsRes.json()
        if (data.success) setAnalytics(data.data)
      }
      
      if (apiLogsRes.ok) {
        const data = await apiLogsRes.json()
        if (data.success && data.data?.data) setApiLogs(data.data.data)
      }
    } catch (error) {
      console.error('Failed to fetch:', error)
    }
  }

  useEffect(() => {
    setLoading(true)
    fetchData().finally(() => setLoading(false))
  }, [timeRange])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchData()
    setRefreshing(false)
  }

  const percentAreaData = useMemo((): ApiActivityData[] => {
    if (!apiLogs || apiLogs.length === 0) return []
    
    const now = Date.now()
    const timeRangeMs: Record<ChartTimeRange, number> = {
      '30s': 30 * 1000, '5m': 5 * 60 * 1000, '1h': 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000, '7d': 7 * 24 * 60 * 60 * 1000, '30d': 30 * 24 * 60 * 60 * 1000,
    }
    const bucketCounts: Record<ChartTimeRange, number> = {
      '30s': 15, '5m': 20, '1h': 12, '24h': 24, '7d': 7, '30d': 15,
    }
    
    const totalMs = timeRangeMs[chartTimeRange]
    const bucketCount = bucketCounts[chartTimeRange]
    let bucketMs = totalMs / bucketCount
    let startTime = now - totalMs
    
    let effectiveLogs = apiLogs.filter(log => {
      const t = new Date(log.created_at).getTime()
      return t >= startTime && t <= now
    })
    
    if (effectiveLogs.length === 0 && apiLogs.length > 0) {
      effectiveLogs = apiLogs
      const times = effectiveLogs.map(l => new Date(l.created_at).getTime())
      startTime = Math.min(...times)
      const maxTime = Math.max(...times)
      bucketMs = Math.max((maxTime - startTime) / bucketCount, 60000)
    }
    
    if (effectiveLogs.length === 0) return []
    
    const formatLabel = (date: Date): string => {
      if (['30s', '5m'].includes(chartTimeRange)) return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      if (['1h', '24h'].includes(chartTimeRange)) return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
      return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
    }
    
    const buckets: ApiActivityData[] = []
    for (let i = 0; i < bucketCount; i++) {
      const bucketStart = startTime + (i * bucketMs)
      const bucketEnd = bucketStart + bucketMs
      const logs = effectiveLogs.filter(l => { const t = new Date(l.created_at).getTime(); return t >= bucketStart && t < bucketEnd })
      
      const GET = logs.filter(l => l.method === 'GET').length
      const POST = logs.filter(l => l.method === 'POST').length
      const PUT = logs.filter(l => l.method === 'PUT').length
      const PATCH = logs.filter(l => l.method === 'PATCH').length
      const DELETE = logs.filter(l => l.method === 'DELETE').length
      
      buckets.push({ label: formatLabel(new Date(bucketStart)), GET, POST, PUT, PATCH, DELETE, errors: logs.filter(l => l.status_code >= 400).length, total: GET + POST + PUT + PATCH + DELETE })
    }
    return buckets
  }, [apiLogs, chartTimeRange])

  const totals = useMemo(() => ({
    GET: percentAreaData.reduce((s, d) => s + d.GET, 0),
    POST: percentAreaData.reduce((s, d) => s + d.POST, 0),
    PUT: percentAreaData.reduce((s, d) => s + d.PUT, 0),
    PATCH: percentAreaData.reduce((s, d) => s + d.PATCH, 0),
    DELETE: percentAreaData.reduce((s, d) => s + d.DELETE, 0),
    errors: percentAreaData.reduce((s, d) => s + d.errors, 0),
    total: percentAreaData.reduce((s, d) => s + d.total, 0),
  }), [percentAreaData])

  const revenueGrowth = analytics?.revenue ? ((analytics.revenue.this_month - analytics.revenue.last_month) / (analytics.revenue.last_month || 1) * 100).toFixed(1) : '0'

  const StatCard = ({ title, value, subtitle, icon: Icon, color, trend }: {
    title: string; value: string | number; subtitle?: string; icon: React.ComponentType<{ className?: string }>; color: string; trend?: { value: number; label: string }
  }) => (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-foreground-muted">{title}</p>
          <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
          {subtitle && <p className="text-xs text-foreground-muted mt-1">{subtitle}</p>}
          {trend && (
            <div className={`flex items-center gap-1 mt-2 text-xs ${trend.value >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {trend.value >= 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
              <span>{Math.abs(trend.value)}% {trend.label}</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg ${color.replace('text-', 'bg-').replace('-400', '-500/10')}`}>
          <Icon className={`h-6 w-6 ${color}`} />
        </div>
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-card-hover rounded animate-pulse" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="h-4 w-24 bg-card-hover rounded mb-4" />
              <div className="h-8 w-16 bg-card-hover rounded" />
            </div>
          ))}
        </div>
      </div>
    )
  }


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics Dashboard</h1>
          <p className="text-foreground-muted">Detailed metrics and insights</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleRefresh} disabled={refreshing} className="p-2 rounded-lg border border-border hover:bg-card-hover">
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <div className="flex gap-2">
            {(['7d', '30d', '90d'] as const).map((range) => (
              <button key={range} onClick={() => setTimeRange(range)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${timeRange === range ? 'bg-primary text-white' : 'bg-card-hover text-foreground-muted hover:text-foreground'}`}>
                {range === '7d' ? '7 Days' : range === '30d' ? '30 Days' : '90 Days'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* User Stats */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">User Metrics</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Users" value={analytics?.users.total || 0} icon={Users} color="text-blue-400" />
          <StatCard title="New Today" value={analytics?.users.new_today || 0} icon={Users} color="text-green-400" />
          <StatCard title="New This Week" value={analytics?.users.new_week || 0} icon={Users} color="text-purple-400" />
          <StatCard title="New This Month" value={analytics?.users.new_month || 0} icon={Users} color="text-orange-400" />
        </div>
      </div>

      {/* Plan Distribution */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Plan Distribution</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="p-4 rounded-lg bg-gray-500/10">
            <p className="text-sm text-foreground-muted">Free Users</p>
            <p className="text-2xl font-bold text-gray-400">{analytics?.users.by_plan?.free || 0}</p>
            <div className="mt-2 h-2 bg-gray-700 rounded-full overflow-hidden">
              <div className="h-full bg-gray-400 rounded-full" style={{ width: `${((analytics?.users.by_plan?.free || 0) / (analytics?.users.total || 1)) * 100}%` }} />
            </div>
          </div>
          <div className="p-4 rounded-lg bg-blue-500/10">
            <p className="text-sm text-foreground-muted">Pro Users</p>
            <p className="text-2xl font-bold text-blue-400">{analytics?.users.by_plan?.pro || 0}</p>
            <div className="mt-2 h-2 bg-blue-900 rounded-full overflow-hidden">
              <div className="h-full bg-blue-400 rounded-full" style={{ width: `${((analytics?.users.by_plan?.pro || 0) / (analytics?.users.total || 1)) * 100}%` }} />
            </div>
          </div>
          <div className="p-4 rounded-lg bg-amber-500/10">
            <p className="text-sm text-foreground-muted">Premium Users</p>
            <p className="text-2xl font-bold text-amber-400">{analytics?.users.by_plan?.premium || 0}</p>
            <div className="mt-2 h-2 bg-amber-900 rounded-full overflow-hidden">
              <div className="h-full bg-amber-400 rounded-full" style={{ width: `${((analytics?.users.by_plan?.premium || 0) / (analytics?.users.total || 1)) * 100}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* API Activity Chart */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              API Activity Distribution
            </h2>
            <p className="text-sm text-foreground-muted">Request methods over time ({totals.total} total requests)</p>
          </div>
          <div className="flex gap-1 p-1 rounded-lg bg-card-hover">
            {(['30s', '5m', '1h', '24h', '7d', '30d'] as ChartTimeRange[]).map((range) => (
              <button key={range} onClick={() => setChartTimeRange(range)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${chartTimeRange === range ? 'bg-primary text-white' : 'text-foreground-muted hover:text-foreground hover:bg-card'}`}>
                {range}
              </button>
            ))}
          </div>
        </div>
        
        {percentAreaData.length > 0 && totals.total > 0 ? (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={percentAreaData} stackOffset="expand" margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="label" tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tickLine={{ stroke: 'rgba(255,255,255,0.1)' }} interval="preserveStartEnd" />
                <YAxis tickFormatter={toPercent} tick={{ fill: '#9ca3af', fontSize: 12 }} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tickLine={{ stroke: 'rgba(255,255,255,0.1)' }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ paddingTop: '20px' }} formatter={(value) => <span className="text-foreground-muted text-sm">{value}</span>} />
                <Area type="monotone" dataKey="GET" stackId="1" stroke="#4ade80" fill="#4ade80" fillOpacity={0.8} name="GET" />
                <Area type="monotone" dataKey="POST" stackId="1" stroke="#60a5fa" fill="#60a5fa" fillOpacity={0.8} name="POST" />
                <Area type="monotone" dataKey="PUT" stackId="1" stroke="#fbbf24" fill="#fbbf24" fillOpacity={0.8} name="PUT" />
                <Area type="monotone" dataKey="PATCH" stackId="1" stroke="#a78bfa" fill="#a78bfa" fillOpacity={0.8} name="PATCH" />
                <Area type="monotone" dataKey="DELETE" stackId="1" stroke="#f87171" fill="#f87171" fillOpacity={0.8} name="DELETE" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-80 flex items-center justify-center">
            <div className="text-center">
              <Activity className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
              <p className="text-foreground-muted">No API activity data available</p>
              <p className="text-sm text-foreground-muted mt-1">Data will appear once API requests are logged</p>
            </div>
          </div>
        )}
        
        {totals.total > 0 && (
          <div className="mt-6 pt-4 border-t border-border grid grid-cols-2 md:grid-cols-6 gap-4">
            <div className="text-center"><div className="w-3 h-3 rounded-full bg-green-500 mx-auto mb-1" /><p className="text-xs text-foreground-muted">GET</p><p className="text-lg font-bold text-green-400">{totals.GET}</p></div>
            <div className="text-center"><div className="w-3 h-3 rounded-full bg-blue-500 mx-auto mb-1" /><p className="text-xs text-foreground-muted">POST</p><p className="text-lg font-bold text-blue-400">{totals.POST}</p></div>
            <div className="text-center"><div className="w-3 h-3 rounded-full bg-amber-500 mx-auto mb-1" /><p className="text-xs text-foreground-muted">PUT</p><p className="text-lg font-bold text-amber-400">{totals.PUT}</p></div>
            <div className="text-center"><div className="w-3 h-3 rounded-full bg-purple-500 mx-auto mb-1" /><p className="text-xs text-foreground-muted">PATCH</p><p className="text-lg font-bold text-purple-400">{totals.PATCH}</p></div>
            <div className="text-center"><div className="w-3 h-3 rounded-full bg-red-500 mx-auto mb-1" /><p className="text-xs text-foreground-muted">DELETE</p><p className="text-lg font-bold text-red-400">{totals.DELETE}</p></div>
            <div className="text-center"><div className="w-3 h-3 rounded-full bg-red-400 ring-2 ring-red-400/30 mx-auto mb-1" /><p className="text-xs text-foreground-muted">Errors</p><p className="text-lg font-bold text-red-400">{totals.errors}</p></div>
          </div>
        )}
      </div>

      {/* Habit Stats */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Habit Metrics</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Habits" value={analytics?.habits.total || 0} icon={Target} color="text-purple-400" />
          <StatCard title="Active Habits" value={analytics?.habits.active || 0} icon={Target} color="text-green-400" />
          <StatCard title="Completions Today" value={analytics?.habits.completions_today || 0} icon={CheckCircle} color="text-blue-400" />
          <StatCard title="Avg Habits/User" value={analytics?.habits.avg_per_user || 0} icon={TrendingUp} color="text-orange-400" />
        </div>
      </div>

      {/* Revenue Stats */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Revenue Metrics</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Revenue" value={`₹${analytics?.revenue.total || 0}`} icon={DollarSign} color="text-emerald-400" />
          <StatCard title="This Month" value={`₹${analytics?.revenue.this_month || 0}`} icon={Calendar} color="text-blue-400" trend={{ value: parseFloat(revenueGrowth), label: 'vs last month' }} />
          <StatCard title="Last Month" value={`₹${analytics?.revenue.last_month || 0}`} icon={Calendar} color="text-gray-400" />
          <StatCard title="Pro Revenue" value={`₹${analytics?.revenue.by_plan?.pro || 0}`} subtitle={`Premium: ₹${analytics?.revenue.by_plan?.premium || 0}`} icon={DollarSign} color="text-amber-400" />
        </div>
      </div>
    </div>
  )
}
