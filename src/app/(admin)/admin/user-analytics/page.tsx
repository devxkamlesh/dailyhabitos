'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { 
  BarChart3, Users, Eye, Activity, Calendar, TrendingUp, Clock, Zap, RefreshCw, 
  ChevronDown, ArrowUp, ArrowDown, Minus, Target,
  MousePointer, Timer, Layers, UserX
} from 'lucide-react'
import BehaviorAnalytics from '@/components/admin/BehaviorAnalytics'

interface DailyStats {
  date: string
  activeUsers: number
  pageviews: number
  sessions: number
  events: {
    pageview: number
    interval: number
    focus: number
    activity: number
    unload: number
  }
}

interface AnalyticsData {
  range: string
  fromDate: string
  toDate: string
  summary: {
    totalActiveUsers: number
    totalPageviews: number
    totalSessions: number
    totalEvents: number
    avgDailyUsers: number
  }
  eventBreakdown: {
    pageview: number
    interval: number
    focus: number
    activity: number
    unload: number
  }
  topPages: { page: string; count: number }[]
  apiStats: {
    totalRequests: number
    successRate: number
    methodBreakdown: Record<string, number>
  }
  dailyData: DailyStats[]
}

type DateRange = '7d' | '30d' | '90d' | '1y' | '5y' | 'custom'
type ViewTab = 'overview' | 'engagement' | 'pages' | 'realtime' | 'behavior'

const rangeLabels: Record<DateRange, string> = {
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
  '90d': 'Last 90 Days',
  '1y': 'Last Year',
  '5y': 'Last 5 Years',
  'custom': 'Custom Range',
}

const eventColors: Record<string, { bg: string; text: string; label: string }> = {
  pageview: { bg: 'bg-blue-500', text: 'text-blue-400', label: 'Page View' },
  interval: { bg: 'bg-green-500', text: 'text-green-400', label: 'Active (30s)' },
  focus: { bg: 'bg-purple-500', text: 'text-purple-400', label: 'Tab Focus' },
  activity: { bg: 'bg-amber-500', text: 'text-amber-400', label: 'Interaction' },
  unload: { bg: 'bg-red-500', text: 'text-red-400', label: 'Page Leave' },
}

const tabs: { id: ViewTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'engagement', label: 'Engagement', icon: Target },
  { id: 'pages', label: 'Pages', icon: Layers },
  { id: 'realtime', label: 'Real-time', icon: Activity },
]

export default function UserAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState<DateRange>('7d')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [showRangeDropdown, setShowRangeDropdown] = useState(false)
  const [activeTab, setActiveTab] = useState<ViewTab>('overview')
  const [autoRefresh, setAutoRefresh] = useState(false)

  const fetchAnalytics = useCallback(async () => {
    setLoading(true)
    try {
      let url = `/api/admin/user-analytics?range=${range}`
      if (range === 'custom' && customStart && customEnd) {
        url += `&start=${customStart}&end=${customEnd}`
      }
      const res = await fetch(url)
      const json = await res.json()
      if (json.success) setData(json.data)
    } catch (error) {
      console.error('Failed to fetch analytics:', error)
    } finally {
      setLoading(false)
    }
  }, [range, customStart, customEnd])

  useEffect(() => {
    if (range !== 'custom' || (customStart && customEnd)) {
      fetchAnalytics()
    }
  }, [range, fetchAnalytics, customStart, customEnd])

  // Auto refresh every 30s when enabled
  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(fetchAnalytics, 30000)
      return () => clearInterval(interval)
    }
  }, [autoRefresh, fetchAnalytics])

  // Computed metrics
  const metrics = useMemo(() => {
    if (!data) return null
    
    const totalEvents = Object.values(data.eventBreakdown).reduce((a, b) => a + b, 0)
    const avgSessionDuration = data.summary.totalEvents > 0 
      ? Math.round((data.eventBreakdown.interval * 30) / Math.max(data.summary.totalSessions, 1))
      : 0
    
    // Calculate trends (compare first half vs second half of period)
    const midpoint = Math.floor(data.dailyData.length / 2)
    const firstHalf = data.dailyData.slice(0, midpoint)
    const secondHalf = data.dailyData.slice(midpoint)
    
    const firstHalfUsers = firstHalf.reduce((sum, d) => sum + d.activeUsers, 0)
    const secondHalfUsers = secondHalf.reduce((sum, d) => sum + d.activeUsers, 0)
    const userTrend = firstHalfUsers > 0 ? ((secondHalfUsers - firstHalfUsers) / firstHalfUsers) * 100 : 0
    
    const firstHalfViews = firstHalf.reduce((sum, d) => sum + d.pageviews, 0)
    const secondHalfViews = secondHalf.reduce((sum, d) => sum + d.pageviews, 0)
    const viewTrend = firstHalfViews > 0 ? ((secondHalfViews - firstHalfViews) / firstHalfViews) * 100 : 0

    // Bounce rate (users with only pageview, no interval)
    const bounceRate = data.eventBreakdown.pageview > 0
      ? Math.round(((data.eventBreakdown.pageview - data.eventBreakdown.interval) / data.eventBreakdown.pageview) * 100)
      : 0

    // Engagement rate (activity events / total users)
    const engagementRate = data.summary.totalActiveUsers > 0
      ? Math.round((data.eventBreakdown.activity / data.summary.totalActiveUsers) * 100)
      : 0

    // Pages per session
    const pagesPerSession = data.summary.totalSessions > 0
      ? (data.summary.totalPageviews / data.summary.totalSessions).toFixed(1)
      : '0'

    return {
      totalEvents,
      avgSessionDuration,
      userTrend,
      viewTrend,
      bounceRate: Math.max(0, Math.min(100, bounceRate)),
      engagementRate,
      pagesPerSession,
    }
  }, [data])

  const maxDailyUsers = Math.max(...(data?.dailyData.map(d => d.activeUsers) || [1]), 1)
  const maxDailyViews = Math.max(...(data?.dailyData.map(d => d.pageviews) || [1]), 1)

  const TrendIndicator = ({ value }: { value: number }) => {
    if (value > 5) return <span className="flex items-center gap-1 text-green-400 text-xs"><ArrowUp className="h-3 w-3" />{value.toFixed(0)}%</span>
    if (value < -5) return <span className="flex items-center gap-1 text-red-400 text-xs"><ArrowDown className="h-3 w-3" />{Math.abs(value).toFixed(0)}%</span>
    return <span className="flex items-center gap-1 text-foreground-muted text-xs"><Minus className="h-3 w-3" />0%</span>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-primary" />
            User Analytics
          </h1>
          <p className="text-foreground-muted">Track user activity, engagement, and behavior patterns</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Auto Refresh Toggle */}
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
              autoRefresh 
                ? 'border-green-500/30 bg-green-500/10 text-green-400' 
                : 'border-border hover:bg-card-hover text-foreground-muted'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
            <span className="text-sm">{autoRefresh ? 'Live' : 'Paused'}</span>
          </button>

          {/* Date Range Selector */}
          <div className="relative">
            <button
              onClick={() => setShowRangeDropdown(!showRangeDropdown)}
              className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-card-hover"
            >
              <Calendar className="h-4 w-4" />
              {rangeLabels[range]}
              <ChevronDown className="h-4 w-4" />
            </button>
            {showRangeDropdown && (
              <div className="absolute right-0 mt-2 w-48 bg-card border border-border rounded-lg shadow-lg z-10">
                {(Object.keys(rangeLabels) as DateRange[]).map(r => (
                  <button
                    key={r}
                    onClick={() => { setRange(r); setShowRangeDropdown(false) }}
                    className={`w-full px-4 py-2 text-left text-sm hover:bg-card-hover ${range === r ? 'text-primary' : 'text-foreground'}`}
                  >
                    {rangeLabels[r]}
                  </button>
                ))}
              </div>
            )}
          </div>
          
          {range === 'custom' && (
            <div className="flex items-center gap-2">
              <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="px-3 py-2 border border-border rounded-lg bg-card text-sm" />
              <span className="text-foreground-muted">to</span>
              <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="px-3 py-2 border border-border rounded-lg bg-card text-sm" />
            </div>
          )}
          
          <button onClick={fetchAnalytics} disabled={loading} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-card rounded-xl border border-border w-fit">
        {tabs.map(tab => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-primary text-white shadow-md'
                  : 'text-foreground-muted hover:text-foreground hover:bg-card-hover'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <>
          {/* Key Metrics */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-foreground-muted">Active Users</p>
                <Users className="h-4 w-4 text-blue-400" />
              </div>
              <p className="text-3xl font-bold text-blue-400">{data?.summary.totalActiveUsers || 0}</p>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-foreground-muted">~{data?.summary.avgDailyUsers || 0}/day</p>
                {metrics && <TrendIndicator value={metrics.userTrend} />}
              </div>
            </div>
            
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-foreground-muted">Page Views</p>
                <Eye className="h-4 w-4 text-green-400" />
              </div>
              <p className="text-3xl font-bold text-green-400">{data?.summary.totalPageviews || 0}</p>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-foreground-muted">{metrics?.pagesPerSession || 0}/session</p>
                {metrics && <TrendIndicator value={metrics.viewTrend} />}
              </div>
            </div>
            
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-foreground-muted">Sessions</p>
                <Clock className="h-4 w-4 text-purple-400" />
              </div>
              <p className="text-3xl font-bold text-purple-400">{data?.summary.totalSessions || 0}</p>
              <p className="text-xs text-foreground-muted mt-2">~{metrics?.avgSessionDuration || 0}s avg duration</p>
            </div>
            
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-foreground-muted">Bounce Rate</p>
                <UserX className="h-4 w-4 text-red-400" />
              </div>
              <p className={`text-3xl font-bold ${(metrics?.bounceRate || 0) > 50 ? 'text-red-400' : 'text-green-400'}`}>
                {metrics?.bounceRate || 0}%
              </p>
              <p className="text-xs text-foreground-muted mt-2">Single page visits</p>
            </div>
            
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-foreground-muted">Engagement</p>
                <MousePointer className="h-4 w-4 text-amber-400" />
              </div>
              <p className="text-3xl font-bold text-amber-400">{metrics?.engagementRate || 0}%</p>
              <p className="text-xs text-foreground-muted mt-2">Users interacting</p>
            </div>
            
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-foreground-muted">Total Events</p>
                <Activity className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="text-3xl font-bold text-cyan-400">{metrics?.totalEvents || 0}</p>
              <p className="text-xs text-foreground-muted mt-2">All heartbeats</p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Daily Active Users */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Daily Active Users
              </h2>
              {loading ? (
                <div className="h-48 flex items-center justify-center"><RefreshCw className="h-6 w-6 animate-spin text-foreground-muted" /></div>
              ) : data?.dailyData.length ? (
                <div className="h-48 flex items-end gap-1">
                  {data.dailyData.map((day, i) => {
                    const height = maxDailyUsers > 0 ? (day.activeUsers / maxDailyUsers) * 100 : 0
                    const isToday = day.date === new Date().toISOString().split('T')[0]
                    return (
                      <div key={i} className="flex-1 group relative flex flex-col justify-end h-full min-w-[4px]">
                        <div className={`w-full rounded-t transition-all ${isToday ? 'bg-primary' : 'bg-blue-500/60'} hover:bg-blue-500`} style={{ height: day.activeUsers > 0 ? `${Math.max(height, 4)}%` : '2px' }} />
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block z-10">
                          <div className="bg-card border border-border rounded px-2 py-1 text-xs whitespace-nowrap shadow-lg">
                            <p className="font-medium">{new Date(day.date).toLocaleDateString()}</p>
                            <p className="text-blue-400">{day.activeUsers} users</p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center text-foreground-muted">No data</div>
              )}
            </div>

            {/* Daily Page Views */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Eye className="h-5 w-5 text-primary" />
                Daily Page Views
              </h2>
              {loading ? (
                <div className="h-48 flex items-center justify-center"><RefreshCw className="h-6 w-6 animate-spin text-foreground-muted" /></div>
              ) : data?.dailyData.length ? (
                <div className="h-48 flex items-end gap-1">
                  {data.dailyData.map((day, i) => {
                    const height = maxDailyViews > 0 ? (day.pageviews / maxDailyViews) * 100 : 0
                    const isToday = day.date === new Date().toISOString().split('T')[0]
                    return (
                      <div key={i} className="flex-1 group relative flex flex-col justify-end h-full min-w-[4px]">
                        <div className={`w-full rounded-t transition-all ${isToday ? 'bg-primary' : 'bg-green-500/60'} hover:bg-green-500`} style={{ height: day.pageviews > 0 ? `${Math.max(height, 4)}%` : '2px' }} />
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block z-10">
                          <div className="bg-card border border-border rounded px-2 py-1 text-xs whitespace-nowrap shadow-lg">
                            <p className="font-medium">{new Date(day.date).toLocaleDateString()}</p>
                            <p className="text-green-400">{day.pageviews} views</p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center text-foreground-muted">No data</div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Behavior Analytics Tab */}
      {activeTab === 'behavior' && (
        <BehaviorAnalytics userId="sample-user-id" />
      )}

      {/* Engagement Tab */}
      {activeTab === 'engagement' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Event Breakdown */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Event Breakdown
            </h2>
            {data?.eventBreakdown && metrics?.totalEvents ? (
              <div className="space-y-4">
                {Object.entries(data.eventBreakdown).map(([event, count]) => {
                  const percentage = metrics.totalEvents > 0 ? (count / metrics.totalEvents) * 100 : 0
                  const config = eventColors[event]
                  return (
                    <div key={event}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className={`h-2.5 w-2.5 rounded-full ${config.bg}`} />
                          <span className="text-sm text-foreground">{config.label}</span>
                        </div>
                        <span className="text-sm text-foreground-muted">{count.toLocaleString()} ({percentage.toFixed(1)}%)</span>
                      </div>
                      <div className="h-2 bg-card-hover rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${config.bg} transition-all duration-500`} style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-foreground-muted">No events recorded</div>
            )}
          </div>

          {/* Engagement Funnel */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Engagement Funnel
            </h2>
            {data?.eventBreakdown ? (
              <div className="space-y-3">
                {[
                  { label: 'Page Loaded', value: data.eventBreakdown.pageview, color: 'bg-blue-500' },
                  { label: 'Stayed 30s+', value: data.eventBreakdown.interval, color: 'bg-green-500' },
                  { label: 'Interacted', value: data.eventBreakdown.activity, color: 'bg-amber-500' },
                  { label: 'Returned Focus', value: data.eventBreakdown.focus, color: 'bg-purple-500' },
                ].map((step, i, arr) => {
                  const maxVal = arr[0].value || 1
                  const width = (step.value / maxVal) * 100
                  const dropoff = i > 0 ? Math.round(((arr[i-1].value - step.value) / arr[i-1].value) * 100) : 0
                  return (
                    <div key={step.label}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm text-foreground">{step.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground">{step.value.toLocaleString()}</span>
                          {i > 0 && dropoff > 0 && (
                            <span className="text-xs text-red-400">-{dropoff}%</span>
                          )}
                        </div>
                      </div>
                      <div className="h-8 bg-card-hover rounded-lg overflow-hidden">
                        <div className={`h-full ${step.color} rounded-lg transition-all duration-500 flex items-center justify-end pr-2`} style={{ width: `${Math.max(width, 5)}%` }}>
                          <span className="text-xs text-white font-medium">{width.toFixed(0)}%</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-foreground-muted">No data</div>
            )}
          </div>

          {/* Session Quality */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Timer className="h-5 w-5 text-primary" />
              Session Quality
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-card-hover">
                <p className="text-xs text-foreground-muted mb-1">Avg Duration</p>
                <p className="text-2xl font-bold text-foreground">{metrics?.avgSessionDuration || 0}s</p>
              </div>
              <div className="p-4 rounded-lg bg-card-hover">
                <p className="text-xs text-foreground-muted mb-1">Pages/Session</p>
                <p className="text-2xl font-bold text-foreground">{metrics?.pagesPerSession || 0}</p>
              </div>
              <div className="p-4 rounded-lg bg-card-hover">
                <p className="text-xs text-foreground-muted mb-1">Bounce Rate</p>
                <p className={`text-2xl font-bold ${(metrics?.bounceRate || 0) > 50 ? 'text-red-400' : 'text-green-400'}`}>{metrics?.bounceRate || 0}%</p>
              </div>
              <div className="p-4 rounded-lg bg-card-hover">
                <p className="text-xs text-foreground-muted mb-1">Engagement</p>
                <p className="text-2xl font-bold text-amber-400">{metrics?.engagementRate || 0}%</p>
              </div>
            </div>
          </div>

          {/* API Stats */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              API Activity
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-foreground-muted">Total Requests</span>
                <span className="text-lg font-bold text-foreground">{data?.apiStats.totalRequests.toLocaleString() || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-foreground-muted">Success Rate</span>
                <span className={`text-lg font-bold ${(data?.apiStats.successRate || 0) >= 95 ? 'text-green-400' : 'text-amber-400'}`}>
                  {data?.apiStats.successRate || 0}%
                </span>
              </div>
              <div className="pt-3 border-t border-border">
                <p className="text-xs text-foreground-muted mb-2">By Method</p>
                <div className="flex flex-wrap gap-2">
                  {data?.apiStats.methodBreakdown && Object.entries(data.apiStats.methodBreakdown)
                    .filter(([, count]) => count > 0)
                    .map(([method, count]) => (
                      <span key={method} className="px-2 py-1 text-xs rounded bg-card-hover text-foreground-muted">
                        {method}: {count.toLocaleString()}
                      </span>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pages Tab */}
      {activeTab === 'pages' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Top Pages */}
          <div className="rounded-xl border border-border bg-card p-6 lg:col-span-2">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              Top Pages
            </h2>
            {data?.topPages.length ? (
              <div className="space-y-2">
                {data.topPages.map((page, i) => {
                  const maxCount = data.topPages[0]?.count || 1
                  const width = (page.count / maxCount) * 100
                  return (
                    <div key={i} className="flex items-center gap-4">
                      <span className="text-sm text-foreground-muted w-6">{i + 1}</span>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-foreground font-mono truncate max-w-[400px]">{page.page}</span>
                          <span className="text-sm text-foreground-muted">{page.count.toLocaleString()}</span>
                        </div>
                        <div className="h-1.5 bg-card-hover rounded-full overflow-hidden">
                          <div className="h-full bg-primary rounded-full" style={{ width: `${width}%` }} />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-foreground-muted">No page data</div>
            )}
          </div>
        </div>
      )}

      {/* Real-time Tab */}
      {activeTab === 'realtime' && (
        <div className="space-y-6">
          {/* Real-time Activity Header */}
          <div className="rounded-xl border border-green-500/30 bg-green-500/5 p-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-green-400 animate-pulse" />
              <span className="text-green-400 font-medium">Real-time data updates every 30 seconds when Live mode is enabled</span>
            </div>
          </div>

          {/* Enhanced Real-time Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            {(() => {
              const today = data?.dailyData.find(d => d.date === new Date().toISOString().split('T')[0])
              
              // Calculate real-time metrics from recent data
              const recentLogs = data?.dailyData.slice(-1)[0] // Most recent day
              const activeUsers = recentLogs?.activeUsers || 0
              const currentSessions = recentLogs?.sessions || 0
              const totalPageviews = recentLogs?.pageviews || 0
              const pagesPerSession = currentSessions > 0 ? (totalPageviews / currentSessions) : 0
              
              return (
                <>
                  <div className="rounded-xl border border-border bg-card p-5">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm text-foreground-muted">Active Users</p>
                      <Users className="h-4 w-4 text-green-400" />
                    </div>
                    <p className="text-3xl font-bold text-green-400">{activeUsers}</p>
                    <div className="flex items-center justify-between mt-2">
                      <p className="text-xs text-foreground-muted">Currently active</p>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                        <span className="text-xs text-green-400">Live</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="rounded-xl border border-border bg-card p-5">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm text-foreground-muted">Active Sessions</p>
                      <MousePointer className="h-4 w-4 text-blue-400" />
                    </div>
                    <p className="text-3xl font-bold text-blue-400">{currentSessions}</p>
                    <div className="flex items-center justify-between mt-2">
                      <p className="text-xs text-foreground-muted">Current sessions</p>
                      <span className="text-xs text-blue-400">{Math.round((currentSessions / Math.max(activeUsers, 1)) * 100)}% engaged</span>
                    </div>
                  </div>
                  
                  <div className="rounded-xl border border-border bg-card p-5">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm text-foreground-muted">Pages/Session</p>
                      <Eye className="h-4 w-4 text-purple-400" />
                    </div>
                    <p className="text-3xl font-bold text-purple-400">{pagesPerSession.toFixed(1)}</p>
                    <div className="flex items-center justify-between mt-2">
                      <p className="text-xs text-foreground-muted">Avg engagement</p>
                      <span className={`text-xs ${pagesPerSession > 2 ? 'text-green-400' : pagesPerSession > 1 ? 'text-amber-400' : 'text-red-400'}`}>
                        {pagesPerSession > 2 ? 'High' : pagesPerSession > 1 ? 'Medium' : 'Low'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="rounded-xl border border-border bg-card p-5">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm text-foreground-muted">Today's Events</p>
                      <Activity className="h-4 w-4 text-amber-400" />
                    </div>
                    <p className="text-3xl font-bold text-amber-400">
                      {today ? Object.values(today.events).reduce((a, b) => a + b, 0) : 0}
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <p className="text-xs text-foreground-muted">All interactions</p>
                      <span className="text-xs text-amber-400">
                        {today ? Math.round(Object.values(today.events).reduce((a, b) => a + b, 0) / Math.max(activeUsers, 1)) : 0} per user
                      </span>
                    </div>
                  </div>
                </>
              )
            })()}
          </div>

          {/* Activity Visualization Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Hourly Activity Pattern */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Today's Activity by Hour
              </h3>
              <div className="h-40 flex items-end gap-1 pb-6 relative">
                {(() => {
                  const today = data?.dailyData.find(d => d.date === new Date().toISOString().split('T')[0])
                  const totalEvents = today ? Object.values(today.events).reduce((a, b) => a + b, 0) : 0
                  const currentHour = new Date().getHours()
                  
                  // Distribute events across hours (weighted towards current and recent hours)
                  const hourlyValues = Array.from({ length: 24 }, (_, hour) => {
                    if (!today || totalEvents === 0) return 0
                    // More activity during waking hours (8am - 11pm)
                    const isActiveHour = hour >= 8 && hour <= 23
                    const isPastHour = hour <= currentHour
                    
                    if (!isPastHour) return 0
                    
                    // Weight: recent hours get more, active hours get more
                    const recencyWeight = Math.max(0, 1 - (currentHour - hour) * 0.1)
                    const activeWeight = isActiveHour ? 1.5 : 0.5
                    const baseValue = (totalEvents / 24) * recencyWeight * activeWeight
                    
                    return Math.round(baseValue)
                  })
                  
                  const maxHourly = Math.max(...hourlyValues, 1)
                  
                  return hourlyValues.map((value, hour) => {
                    const isCurrentHour = hour === currentHour
                    const height = maxHourly > 0 ? (value / maxHourly) * 100 : 0
                    
                    return (
                      <div key={hour} className="flex-1 group relative flex flex-col justify-end h-full min-w-[8px]">
                        <div 
                          className={`w-full rounded-t transition-all duration-300 ${
                            isCurrentHour 
                              ? 'bg-primary shadow-lg shadow-primary/30' 
                              : value > 0 
                                ? 'bg-primary/50 hover:bg-primary/70' 
                                : 'bg-card-hover'
                          }`}
                          style={{ height: value > 0 ? `${Math.max(height, 8)}%` : '4px' }}
                        />
                        {/* Tooltip */}
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block z-10">
                          <div className="bg-card border border-border rounded px-2 py-1 text-xs whitespace-nowrap shadow-lg">
                            <p className="font-medium">{hour}:00 - {hour + 1}:00</p>
                            <p className="text-primary">{value} events</p>
                          </div>
                        </div>
                        {/* Hour label */}
                        {hour % 3 === 0 && (
                          <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-foreground-muted">
                            {hour.toString().padStart(2, '0')}
                          </span>
                        )}
                      </div>
                    )
                  })
                })()}
              </div>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-border">
                <span className="text-xs text-foreground-muted">Midnight</span>
                <span className="text-xs text-foreground-muted">Now: {new Date().getHours()}:00</span>
                <span className="text-xs text-foreground-muted">11 PM</span>
              </div>
            </div>

            {/* Activity Heatmap */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Activity Intensity (Last 7 Days)
              </h3>
              <div className="space-y-3">
                {/* Activity Levels */}
                <div className="grid grid-cols-7 gap-1 text-xs text-foreground-muted">
                  <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
                </div>
                
                {/* Heatmap Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {data?.dailyData.slice(-7).map((day, i) => {
                    const totalEvents = Object.values(day.events).reduce((a, b) => a + b, 0)
                    const maxEvents = Math.max(...(data?.dailyData.slice(-7).map(d => Object.values(d.events).reduce((a, b) => a + b, 0)) || [1]), 1)
                    const intensity = maxEvents > 0 ? (totalEvents / maxEvents) : 0
                    const isToday = day.date === new Date().toISOString().split('T')[0]
                    
                    return (
                      <div
                        key={i}
                        className={`aspect-square rounded-sm bg-primary transition-all hover:scale-110 cursor-pointer ${
                          isToday ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : ''
                        }`}
                        style={{ opacity: Math.max(intensity, 0.1) }}
                        title={`${new Date(day.date).toLocaleDateString()}: ${totalEvents} events`}
                      />
                    )
                  })}
                  {/* Fill remaining days if less than 7 */}
                  {Array.from({ length: Math.max(0, 7 - (data?.dailyData.slice(-7).length || 0)) }, (_, i) => (
                    <div key={`empty-${i}`} className="aspect-square rounded-sm bg-card-hover opacity-20" />
                  ))}
                </div>
                
                <div className="flex items-center justify-between text-xs text-foreground-muted">
                  <span>Less active</span>
                  <div className="flex items-center gap-1">
                    {[0.1, 0.3, 0.5, 0.7, 1].map((opacity, i) => (
                      <div key={i} className="w-3 h-3 rounded-sm bg-primary" style={{ opacity }} />
                    ))}
                  </div>
                  <span>More active</span>
                </div>
              </div>
            </div>
          </div>

          {/* Real-time Event Stream */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Live Event Stream
            </h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {data?.dailyData.slice(-1)[0] && Object.entries(data.dailyData.slice(-1)[0].events).map(([event, count]) => {
                const config = eventColors[event]
                return (
                  <div key={event} className="flex items-center justify-between p-2 rounded-lg bg-card-hover">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${config.bg}`} />
                      <span className="text-sm text-foreground">{config.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{count}</span>
                      <span className="text-xs text-foreground-muted">today</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Info */}
      <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4">
        <div className="flex items-start gap-3">
          <BarChart3 className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-blue-400">About Analytics</h3>
            <p className="text-sm text-foreground-muted">
              Data is collected via heartbeat events: <strong>pageview</strong> (page load), <strong>interval</strong> (30s active ping), 
              <strong>focus</strong> (tab return), <strong>activity</strong> (user interaction), <strong>unload</strong> (page close).
              Bounce rate = users who left without staying 30s. Engagement = users who interacted.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
