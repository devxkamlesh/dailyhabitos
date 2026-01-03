'use client'

import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { 
  FileCode, Search, RefreshCw, ChevronLeft, ChevronRight, CheckCircle, XCircle,
  Activity, AlertTriangle, TrendingUp, Download, Filter, Eye, Copy,
  BarChart3, PieChart, Zap, Server, Flame, Radio,
  Terminal, Code, AlertCircle, Timer, Layers, ChevronDown, ChevronUp, X, List, LayoutGrid
} from 'lucide-react'

interface ApiLog {
  id: string
  method: string
  path: string
  status_code: number
  response_time: number
  user_id: string | null
  ip_address: string | null
  user_agent: string | null
  error_message: string | null
  request_body: string | null
  response_body: string | null
  created_at: string
}

interface PaginatedLogs {
  data: ApiLog[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

interface ErrorGroup {
  error_message: string
  count: number
  lastOccurred: string
  paths: string[]
  status_codes: number[]
}

interface GraphDataPoint {
  time: string
  timestamp: number
  GET: number
  POST: number
  PUT: number
  PATCH: number
  DELETE: number
  errors: number
  total: number
}

type TabType = 'live' | 'analytics' | 'errors' | 'endpoints' | 'slow'
type GraphTimeRange = '10s' | '30s' | '1m' | '5m' | '30m' | '1h' | '6h' | '24h'
type ViewMode = 'individual' | 'grouped'

export default function ApiLogsPage() {
  const [logs, setLogs] = useState<PaginatedLogs | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [methodFilter, setMethodFilter] = useState('')
  const [page, setPage] = useState(1)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [refreshInterval, setRefreshInterval] = useState(5)
  const [expandedLog, setExpandedLog] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<TabType>('live')
  const [selectedLog, setSelectedLog] = useState<ApiLog | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [minResponseTime, setMinResponseTime] = useState('')
  const [maxResponseTime, setMaxResponseTime] = useState('')
  const [expandedEndpoint, setExpandedEndpoint] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('individual')
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null)
  
  // Real-time graph state
  const [graphTimeRange, setGraphTimeRange] = useState<GraphTimeRange>('5m')
  const [isGraphLive, setIsGraphLive] = useState(true)
  const [lastGraphUpdate, setLastGraphUpdate] = useState<string>('')
  const graphIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Format bucket time based on range
  const formatBucketTime = (date: Date, range: GraphTimeRange): string => {
    if (['10s', '30s', '1m'].includes(range)) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    } else if (['5m', '30m', '1h'].includes(range)) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } else {
      return date.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    }
  }

  const fetchLogs = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: '100',
        ...(search && { search }),
        ...(statusFilter && { status: statusFilter }),
        ...(methodFilter && { method: methodFilter }),
        ...(dateFrom && { dateFrom }),
        ...(dateTo && { dateTo }),
        ...(minResponseTime && { minResponseTime }),
        ...(maxResponseTime && { maxResponseTime }),
      })
      const res = await fetch(`/api/admin/api-logs?${params}`)
      const data = await res.json()
      if (data.success) setLogs(data.data)
    } catch (error) {
      console.error('Failed to fetch logs:', error)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, methodFilter, dateFrom, dateTo, minResponseTime, maxResponseTime])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(fetchLogs, refreshInterval * 1000)
      return () => clearInterval(interval)
    }
  }, [autoRefresh, refreshInterval, fetchLogs])

  // Auto-refresh for graph when live
  useEffect(() => {
    if (isGraphLive) {
      const refreshMs: Record<GraphTimeRange, number> = {
        '10s': 1000,
        '30s': 2000,
        '1m': 3000,
        '5m': 5000,
        '30m': 10000,
        '1h': 30000,
        '6h': 60000,
        '24h': 120000,
      }
      
      graphIntervalRef.current = setInterval(() => {
        fetchLogs()
        setLastGraphUpdate(new Date().toLocaleTimeString())
      }, refreshMs[graphTimeRange])
      
      return () => {
        if (graphIntervalRef.current) clearInterval(graphIntervalRef.current)
      }
    }
  }, [isGraphLive, graphTimeRange, fetchLogs])

  // Build graph data from the logs we already have
  const graphData = useMemo(() => {
    if (!logs?.data || logs.data.length === 0) return []
    
    const timeRangeMs: Record<GraphTimeRange, number> = {
      '10s': 10 * 1000,
      '30s': 30 * 1000,
      '1m': 60 * 1000,
      '5m': 5 * 60 * 1000,
      '30m': 30 * 60 * 1000,
      '1h': 60 * 60 * 1000,
      '6h': 6 * 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
    }
    
    // Use fewer buckets for longer time ranges to make bars more visible
    const bucketCounts: Record<GraphTimeRange, number> = {
      '10s': 10,
      '30s': 15,
      '1m': 20,
      '5m': 25,
      '30m': 30,
      '1h': 30,
      '6h': 24,
      '24h': 24,
    }
    
    const bucketCount = bucketCounts[graphTimeRange]
    const totalMs = timeRangeMs[graphTimeRange]
    const bucketMs = totalMs / bucketCount
    const now = Date.now()
    const startTime = now - totalMs
    
    // Filter logs within time range
    const logsInRange = logs.data.filter(log => {
      const logTime = new Date(log.created_at).getTime()
      return logTime >= startTime && logTime <= now
    })
    
    // If no logs in range but we have logs, use all logs and calculate time range from them
    let effectiveLogs = logsInRange
    let effectiveStartTime = startTime
    let effectiveBucketMs = bucketMs
    
    if (logsInRange.length === 0 && logs.data.length > 0) {
      // Use all available logs
      effectiveLogs = logs.data
      const times = effectiveLogs.map(l => new Date(l.created_at).getTime())
      const minTime = Math.min(...times)
      const maxTime = Math.max(...times)
      effectiveStartTime = minTime
      effectiveBucketMs = Math.max((maxTime - minTime) / bucketCount, 60000) // At least 1 minute per bucket
    }
    
    // Create buckets
    const buckets: GraphDataPoint[] = []
    for (let i = 0; i < bucketCount; i++) {
      const bucketStart = effectiveStartTime + (i * effectiveBucketMs)
      const bucketEnd = bucketStart + effectiveBucketMs
      
      const bucketLogs = effectiveLogs.filter(log => {
        const logTime = new Date(log.created_at).getTime()
        return logTime >= bucketStart && logTime < bucketEnd
      })
      
      buckets.push({
        time: formatBucketTime(new Date(bucketStart), graphTimeRange),
        timestamp: bucketStart,
        GET: bucketLogs.filter(l => l.method === 'GET').length,
        POST: bucketLogs.filter(l => l.method === 'POST').length,
        PUT: bucketLogs.filter(l => l.method === 'PUT').length,
        PATCH: bucketLogs.filter(l => l.method === 'PATCH').length,
        DELETE: bucketLogs.filter(l => l.method === 'DELETE').length,
        errors: bucketLogs.filter(l => l.status_code >= 400).length,
        total: bucketLogs.length,
      })
    }
    
    return buckets
  }, [logs, graphTimeRange])

  // Calculate stats from logs
  const stats = useMemo(() => {
    if (!logs?.data || logs.data.length === 0) return { total: 0, success: 0, errors: 0, avgTime: 0, p95Time: 0, errorRate: '0', slowRequests: 0 }
    
    const sortedTimes = [...logs.data].map(l => l.response_time).sort((a, b) => a - b)
    const p95Index = Math.floor(sortedTimes.length * 0.95)
    
    return {
      total: logs.total,
      success: logs.data.filter(l => l.status_code >= 200 && l.status_code < 300).length,
      errors: logs.data.filter(l => l.status_code >= 400).length,
      avgTime: Math.round(logs.data.reduce((sum, l) => sum + l.response_time, 0) / logs.data.length) || 0,
      p95Time: sortedTimes[p95Index] || 0,
      errorRate: logs.data.length > 0 ? ((logs.data.filter(l => l.status_code >= 400).length / logs.data.length) * 100).toFixed(2) : '0',
      slowRequests: logs.data.filter(l => l.response_time > 1000).length,
    }
  }, [logs])

  // Group errors
  const errorGroups = useMemo(() => {
    if (!logs?.data) return []
    const groups: Record<string, ErrorGroup> = {}
    
    logs.data.filter(l => l.status_code >= 400).forEach(log => {
      const key = log.error_message || `HTTP ${log.status_code}`
      if (!groups[key]) {
        groups[key] = {
          error_message: key,
          count: 0,
          lastOccurred: log.created_at,
          paths: [],
          status_codes: [],
        }
      }
      groups[key].count++
      if (!groups[key].paths.includes(log.path)) groups[key].paths.push(log.path)
      if (!groups[key].status_codes.includes(log.status_code)) groups[key].status_codes.push(log.status_code)
      if (new Date(log.created_at) > new Date(groups[key].lastOccurred)) {
        groups[key].lastOccurred = log.created_at
      }
    })
    
    return Object.values(groups).sort((a, b) => b.count - a.count)
  }, [logs])

  // Endpoint stats with detailed logs
  const endpointStats = useMemo(() => {
    if (!logs?.data) return []
    const endpoints: Record<string, { 
      times: number[], 
      errors: number, 
      count: number, 
      method: string,
      logs: ApiLog[],
      statusCodes: Record<number, number>,
      users: Set<string>,
      lastRequest: string
    }> = {}
    
    logs.data.forEach(log => {
      const key = `${log.method}:${log.path}`
      if (!endpoints[key]) {
        endpoints[key] = { 
          times: [], 
          errors: 0, 
          count: 0, 
          method: log.method,
          logs: [],
          statusCodes: {},
          users: new Set(),
          lastRequest: log.created_at
        }
      }
      endpoints[key].times.push(log.response_time)
      endpoints[key].count++
      endpoints[key].logs.push(log)
      if (log.status_code >= 400) endpoints[key].errors++
      endpoints[key].statusCodes[log.status_code] = (endpoints[key].statusCodes[log.status_code] || 0) + 1
      if (log.user_id) endpoints[key].users.add(log.user_id)
      if (new Date(log.created_at) > new Date(endpoints[key].lastRequest)) {
        endpoints[key].lastRequest = log.created_at
      }
    })
    
    return Object.entries(endpoints).map(([key, data]) => {
      const pathParts = key.split(':')
      const path = pathParts.slice(1).join(':')
      const sortedTimes = [...data.times].sort((a, b) => a - b)
      const p95Index = Math.floor(sortedTimes.length * 0.95)
      
      return {
        key,
        path,
        method: data.method,
        count: data.count,
        avgTime: Math.round(data.times.reduce((a, b) => a + b, 0) / data.times.length),
        minTime: Math.min(...data.times),
        maxTime: Math.max(...data.times),
        errorRate: ((data.errors / data.count) * 100),
        p95Time: sortedTimes[p95Index] || 0,
        logs: data.logs.slice(0, 10),
        statusCodes: data.statusCodes,
        uniqueUsers: data.users.size,
        lastRequest: data.lastRequest,
        errors: data.errors,
      }
    }).sort((a, b) => b.count - a.count)
  }, [logs])

  // Slow requests
  const slowRequests = useMemo(() => {
    if (!logs?.data) return []
    return [...logs.data]
      .filter(l => l.response_time > 500)
      .sort((a, b) => b.response_time - a.response_time)
      .slice(0, 20)
  }, [logs])

  // Grouped logs by endpoint for grouped view
  const groupedLogs = useMemo(() => {
    if (!logs?.data) return []
    const groups: Record<string, {
      key: string
      method: string
      path: string
      logs: ApiLog[]
      count: number
      avgTime: number
      errors: number
      lastRequest: string
    }> = {}
    
    logs.data.forEach(log => {
      const key = `${log.method}:${log.path}`
      if (!groups[key]) {
        groups[key] = {
          key,
          method: log.method,
          path: log.path,
          logs: [],
          count: 0,
          avgTime: 0,
          errors: 0,
          lastRequest: log.created_at
        }
      }
      groups[key].logs.push(log)
      groups[key].count++
      if (log.status_code >= 400) groups[key].errors++
      if (new Date(log.created_at) > new Date(groups[key].lastRequest)) {
        groups[key].lastRequest = log.created_at
      }
    })
    
    return Object.values(groups).map(g => ({
      ...g,
      avgTime: Math.round(g.logs.reduce((sum, l) => sum + l.response_time, 0) / g.logs.length)
    })).sort((a, b) => new Date(b.lastRequest).getTime() - new Date(a.lastRequest).getTime())
  }, [logs])

  // Time series data from real logs
  const timeSeriesData = useMemo(() => {
    if (!logs?.data || logs.data.length === 0) return []
    
    const hourlyData: Record<string, { requests: number, errors: number, totalTime: number }> = {}
    
    logs.data.forEach(log => {
      const hour = new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      if (!hourlyData[hour]) {
        hourlyData[hour] = { requests: 0, errors: 0, totalTime: 0 }
      }
      hourlyData[hour].requests++
      hourlyData[hour].totalTime += log.response_time
      if (log.status_code >= 400) hourlyData[hour].errors++
    })
    
    return Object.entries(hourlyData).map(([time, data]) => ({
      time,
      requests: data.requests,
      errors: data.errors,
      avgTime: Math.round(data.totalTime / data.requests),
    })).slice(-24)
  }, [logs])

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'text-green-400 bg-green-500/20'
    if (status >= 300 && status < 400) return 'text-blue-400 bg-blue-500/20'
    if (status >= 400 && status < 500) return 'text-amber-400 bg-amber-500/20'
    return 'text-red-400 bg-red-500/20'
  }

  const getMethodColor = (method: string) => {
    const colors: Record<string, string> = {
      GET: 'text-green-400 bg-green-500/20',
      POST: 'text-blue-400 bg-blue-500/20',
      PUT: 'text-amber-400 bg-amber-500/20',
      PATCH: 'text-purple-400 bg-purple-500/20',
      DELETE: 'text-red-400 bg-red-500/20',
    }
    return colors[method] || 'text-gray-400 bg-gray-500/20'
  }

  const getResponseTimeColor = (ms: number) => {
    if (ms < 100) return 'text-green-400'
    if (ms < 500) return 'text-amber-400'
    if (ms < 1000) return 'text-orange-400'
    return 'text-red-400'
  }

  const getResponseTimeBg = (ms: number) => {
    if (ms < 100) return 'bg-green-500'
    if (ms < 500) return 'bg-amber-500'
    if (ms < 1000) return 'bg-orange-500'
    return 'bg-red-500'
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const exportLogs = () => {
    if (!logs?.data) return
    const csv = [
      ['Time', 'Method', 'Path', 'Status', 'Duration', 'IP', 'User ID', 'Error'].join(','),
      ...logs.data.map(log => [
        new Date(log.created_at).toISOString(),
        log.method,
        log.path,
        log.status_code,
        log.response_time,
        log.ip_address || '',
        log.user_id || '',
        log.error_message || '',
      ].join(','))
    ].join('\n')
    
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `api-logs-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  const tabs = [
    { id: 'live' as TabType, label: 'Live Logs', icon: Activity },
    { id: 'analytics' as TabType, label: 'Analytics', icon: BarChart3 },
    { id: 'errors' as TabType, label: 'Errors', icon: AlertTriangle, badge: errorGroups.length },
    { id: 'endpoints' as TabType, label: 'Endpoints', icon: Layers },
    { id: 'slow' as TabType, label: 'Slow Requests', icon: Timer, badge: slowRequests.length },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Terminal className="h-7 w-7 text-primary" />
            API Logs & Monitoring
          </h1>
          <p className="text-foreground-muted">Real-time API monitoring, error tracking, and performance analytics</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border">
            <div className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
            <span className="text-sm text-foreground-muted">{autoRefresh ? 'Live' : 'Paused'}</span>
          </div>
          <button
            onClick={exportLogs}
            className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-card-hover transition-colors"
          >
            <Download className="h-4 w-4" />
            Export
          </button>
          <button
            onClick={fetchLogs}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Total Requests</p>
            <Server className="h-4 w-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-foreground mt-1">{stats.total.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Success (2xx)</p>
            <CheckCircle className="h-4 w-4 text-green-400" />
          </div>
          <p className="text-2xl font-bold text-green-400 mt-1">{stats.success}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Errors (4xx/5xx)</p>
            <XCircle className="h-4 w-4 text-red-400" />
          </div>
          <p className="text-2xl font-bold text-red-400 mt-1">{stats.errors}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Error Rate</p>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400 mt-1">{stats.errorRate}%</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Avg Response</p>
            <Zap className="h-4 w-4 text-purple-400" />
          </div>
          <p className="text-2xl font-bold text-purple-400 mt-1">{stats.avgTime}ms</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">P95 Latency</p>
            <TrendingUp className="h-4 w-4 text-orange-400" />
          </div>
          <p className="text-2xl font-bold text-orange-400 mt-1">{stats.p95Time}ms</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Slow (&gt;1s)</p>
            <Flame className="h-4 w-4 text-red-400" />
          </div>
          <p className="text-2xl font-bold text-red-400 mt-1">{stats.slowRequests}</p>
        </div>
      </div>

      {/* Real-Time Graph */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${isGraphLive ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Radio className="h-5 w-5 text-primary" />
              Real-Time API Activity
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {/* Time Range Selector */}
            <div className="flex gap-1 p-1 rounded-lg bg-card-hover">
              {(['10s', '30s', '1m', '5m', '30m', '1h', '6h', '24h'] as GraphTimeRange[]).map((range) => (
                <button
                  key={range}
                  onClick={() => setGraphTimeRange(range)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    graphTimeRange === range
                      ? 'bg-primary text-white'
                      : 'text-foreground-muted hover:text-foreground hover:bg-card'
                  }`}
                >
                  {range}
                </button>
              ))}
            </div>
            {/* Live Toggle */}
            <button
              onClick={() => setIsGraphLive(!isGraphLive)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isGraphLive 
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                  : 'bg-card-hover text-foreground-muted border border-border'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${isGraphLive ? 'bg-green-400' : 'bg-gray-500'}`} />
              {isGraphLive ? 'Live' : 'Paused'}
            </button>
          </div>
        </div>
        
        {/* Graph */}
        <div className="p-6">
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-green-500" />
              <span className="text-xs text-foreground-muted">GET</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-blue-500" />
              <span className="text-xs text-foreground-muted">POST</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-amber-500" />
              <span className="text-xs text-foreground-muted">PUT</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-purple-500" />
              <span className="text-xs text-foreground-muted">PATCH</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-red-500" />
              <span className="text-xs text-foreground-muted">DELETE</span>
            </div>
            <div className="flex items-center gap-2 ml-4 pl-4 border-l border-border">
              <div className="w-3 h-3 rounded-full bg-red-400 ring-2 ring-red-400/30" />
              <span className="text-xs text-foreground-muted">Errors</span>
            </div>
          </div>

          {/* Stacked Bar Chart */}
          <div className="h-56 flex items-end gap-1 relative px-2">
            {/* Y-axis labels */}
            <div className="absolute left-0 top-0 bottom-8 w-8 flex flex-col justify-between text-[10px] text-foreground-muted">
              {(() => {
                const maxTotal = Math.max(...graphData.map(d => d.total), 1)
                return [maxTotal, Math.round(maxTotal * 0.75), Math.round(maxTotal * 0.5), Math.round(maxTotal * 0.25), 0].map((val, i) => (
                  <span key={i} className="text-right pr-1">{val}</span>
                ))
              })()}
            </div>
            
            {/* Chart area */}
            <div className="flex-1 h-full flex items-end gap-[3px] ml-8 relative">
              {/* Y-axis grid lines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="border-t border-border/20 w-full" />
                ))}
              </div>
              
              {graphData.length === 0 ? (
                // Show empty bars as placeholders
                Array.from({ length: 30 }).map((_, i) => (
                  <div key={i} className="flex-1 min-w-[8px] flex flex-col items-center justify-end h-full">
                    <div className="w-full h-1 bg-card-hover/50 rounded-t" />
                  </div>
                ))
              ) : (
                graphData.map((point, i) => {
                  const maxTotal = Math.max(...graphData.map(d => d.total), 1)
                  const heightPercent = (point.total / maxTotal) * 100
                  
                  return (
                    <div 
                      key={i} 
                      className="flex-1 min-w-[8px] max-w-[40px] flex flex-col items-center group relative h-full"
                    >
                      {/* Bar Container */}
                      <div className="w-full h-[calc(100%-20px)] flex flex-col justify-end">
                        {point.total === 0 ? (
                          // Empty bar placeholder
                          <div className="w-full h-1 bg-card-hover/30 rounded-t" />
                        ) : (
                          // Stacked Bar
                          <div 
                            className="w-full rounded-t-sm flex flex-col-reverse overflow-hidden transition-all duration-200 hover:brightness-125 cursor-pointer shadow-sm"
                            style={{ height: `${Math.max(heightPercent, 4)}%`, minHeight: '4px' }}
                          >
                            {point.GET > 0 && (
                              <div 
                                className="w-full bg-green-500" 
                                style={{ height: `${(point.GET / point.total) * 100}%`, minHeight: '2px' }}
                              />
                            )}
                            {point.POST > 0 && (
                              <div 
                                className="w-full bg-blue-500" 
                                style={{ height: `${(point.POST / point.total) * 100}%`, minHeight: '2px' }}
                              />
                            )}
                            {point.PUT > 0 && (
                              <div 
                                className="w-full bg-amber-500" 
                                style={{ height: `${(point.PUT / point.total) * 100}%`, minHeight: '2px' }}
                              />
                            )}
                            {point.PATCH > 0 && (
                              <div 
                                className="w-full bg-purple-500" 
                                style={{ height: `${(point.PATCH / point.total) * 100}%`, minHeight: '2px' }}
                              />
                            )}
                            {point.DELETE > 0 && (
                              <div 
                                className="w-full bg-rose-500" 
                                style={{ height: `${(point.DELETE / point.total) * 100}%`, minHeight: '2px' }}
                              />
                            )}
                          </div>
                        )}
                      </div>
                      
                      {/* Error Indicator */}
                      {point.errors > 0 && (
                        <div 
                          className="absolute top-0 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-red-500/40 animate-pulse z-10"
                        />
                      )}
                      
                      {/* Time Label (show every few bars) */}
                      {i % Math.ceil(graphData.length / 6) === 0 && (
                        <span className="absolute bottom-0 text-[9px] text-foreground-muted whitespace-nowrap">
                          {point.time.split(' ').pop()?.substring(0, 5)}
                        </span>
                      )}
                      
                      {/* Tooltip on hover */}
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block z-30 pointer-events-none">
                        <div className="bg-card border border-border rounded-lg shadow-2xl p-3 text-xs whitespace-nowrap">
                          <p className="font-medium text-foreground mb-2">{point.time}</p>
                          <div className="space-y-1">
                            <p className="flex justify-between gap-4">
                              <span className="text-foreground-muted">Total:</span>
                              <span className="font-bold text-foreground">{point.total}</span>
                            </p>
                            {point.GET > 0 && (
                              <p className="flex justify-between gap-4">
                                <span className="text-green-400">GET:</span>
                                <span className="text-foreground">{point.GET}</span>
                              </p>
                            )}
                            {point.POST > 0 && (
                              <p className="flex justify-between gap-4">
                                <span className="text-blue-400">POST:</span>
                                <span className="text-foreground">{point.POST}</span>
                              </p>
                            )}
                            {point.PUT > 0 && (
                              <p className="flex justify-between gap-4">
                                <span className="text-amber-400">PUT:</span>
                                <span className="text-foreground">{point.PUT}</span>
                              </p>
                            )}
                            {point.PATCH > 0 && (
                              <p className="flex justify-between gap-4">
                                <span className="text-purple-400">PATCH:</span>
                                <span className="text-foreground">{point.PATCH}</span>
                              </p>
                            )}
                            {point.DELETE > 0 && (
                              <p className="flex justify-between gap-4">
                                <span className="text-rose-400">DELETE:</span>
                                <span className="text-foreground">{point.DELETE}</span>
                              </p>
                            )}
                            {point.errors > 0 && (
                              <p className="flex justify-between gap-4 pt-1 border-t border-border mt-1">
                                <span className="text-red-400">Errors:</span>
                                <span className="text-red-400 font-bold">{point.errors}</span>
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
          
          {/* Summary Stats */}
          <div className="mt-4 pt-4 border-t border-border flex items-center justify-between text-sm">
            <div className="flex items-center gap-6">
              <div>
                <span className="text-foreground-muted">Total in range: </span>
                <span className="font-medium text-foreground">{graphData.reduce((sum, d) => sum + d.total, 0)}</span>
              </div>
              <div>
                <span className="text-foreground-muted">Errors: </span>
                <span className="font-medium text-red-400">{graphData.reduce((sum, d) => sum + d.errors, 0)}</span>
              </div>
              <div>
                <span className="text-foreground-muted">Peak: </span>
                <span className="font-medium text-foreground">{Math.max(...graphData.map(d => d.total), 0)} req/bucket</span>
              </div>
            </div>
            <div className="text-foreground-muted text-xs">
              Last updated: {lastGraphUpdate || '--'}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-border">
        <div className="flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-foreground-muted hover:text-foreground'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="px-1.5 py-0.5 text-xs rounded-full bg-red-500/20 text-red-400">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'live' && (
        <div className="space-y-4">
          {/* Controls */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
              <input
                type="text"
                placeholder="Search by path, IP..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <select
              value={methodFilter}
              onChange={(e) => { setMethodFilter(e.target.value); setPage(1) }}
              className="px-4 py-2 rounded-lg border border-border bg-card text-foreground"
            >
              <option value="">All Methods</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="PATCH">PATCH</option>
              <option value="DELETE">DELETE</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
              className="px-4 py-2 rounded-lg border border-border bg-card text-foreground"
            >
              <option value="">All Status</option>
              <option value="2xx">Success (2xx)</option>
              <option value="3xx">Redirect (3xx)</option>
              <option value="4xx">Client Error (4xx)</option>
              <option value="5xx">Server Error (5xx)</option>
            </select>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                showFilters ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-card-hover'
              }`}
            >
              <Filter className="h-4 w-4" />
              Advanced
              {showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {/* View Mode Toggle */}
            <div className="flex rounded-lg border border-border overflow-hidden">
              <button
                onClick={() => setViewMode('individual')}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm ${
                  viewMode === 'individual' ? 'bg-primary text-white' : 'bg-card text-foreground-muted hover:bg-card-hover'
                }`}
                title="Individual logs"
              >
                <List className="h-4 w-4" />
                <span className="hidden sm:inline">Individual</span>
              </button>
              <button
                onClick={() => setViewMode('grouped')}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm ${
                  viewMode === 'grouped' ? 'bg-primary text-white' : 'bg-card text-foreground-muted hover:bg-card-hover'
                }`}
                title="Group by endpoint"
              >
                <LayoutGrid className="h-4 w-4" />
                <span className="hidden sm:inline">Grouped</span>
              </button>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <label className="flex items-center gap-2 text-sm text-foreground-muted">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                  className="rounded border-border"
                />
                Auto-refresh
              </label>
              {autoRefresh && (
                <select
                  value={refreshInterval}
                  onChange={(e) => setRefreshInterval(Number(e.target.value))}
                  className="px-2 py-1 text-sm rounded border border-border bg-card text-foreground"
                >
                  <option value={3}>3s</option>
                  <option value={5}>5s</option>
                  <option value={10}>10s</option>
                  <option value={30}>30s</option>
                </select>
              )}
            </div>
          </div>

          {/* Advanced Filters */}
          {showFilters && (
            <div className="p-4 rounded-lg border border-border bg-card-hover/50 grid gap-4 md:grid-cols-4">
              <div>
                <label className="block text-sm text-foreground-muted mb-1">From Date</label>
                <input
                  type="datetime-local"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm text-foreground-muted mb-1">To Date</label>
                <input
                  type="datetime-local"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm text-foreground-muted mb-1">Min Response Time (ms)</label>
                <input
                  type="number"
                  value={minResponseTime}
                  onChange={(e) => setMinResponseTime(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm text-foreground-muted mb-1">Max Response Time (ms)</label>
                <input
                  type="number"
                  value={maxResponseTime}
                  onChange={(e) => setMaxResponseTime(e.target.value)}
                  placeholder="10000"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground"
                />
              </div>
            </div>
          )}          {/* Logs Table */}
          {viewMode === 'individual' ? (
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-card-hover border-b border-border">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Time</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Method</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Path</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Duration</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">IP</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loading ? (
                    [...Array(10)].map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="px-4 py-3"><div className="h-4 w-20 bg-card-hover rounded" /></td>
                        <td className="px-4 py-3"><div className="h-4 w-12 bg-card-hover rounded" /></td>
                        <td className="px-4 py-3"><div className="h-4 w-48 bg-card-hover rounded" /></td>
                        <td className="px-4 py-3"><div className="h-4 w-12 bg-card-hover rounded" /></td>
                        <td className="px-4 py-3"><div className="h-4 w-16 bg-card-hover rounded" /></td>
                        <td className="px-4 py-3"><div className="h-4 w-24 bg-card-hover rounded" /></td>
                        <td className="px-4 py-3"><div className="h-4 w-16 bg-card-hover rounded" /></td>
                      </tr>
                    ))
                  ) : logs?.data.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center">
                        <FileCode className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
                        <p className="text-foreground-muted">No logs found</p>
                      </td>
                    </tr>
                  ) : (
                    logs?.data.map((log) => (
                      <tr
                        key={log.id}
                        onClick={() => setSelectedLog(log)}
                        className={`hover:bg-card-hover transition-colors cursor-pointer ${
                          log.status_code >= 500 ? 'bg-red-500/5' : log.status_code >= 400 ? 'bg-amber-500/5' : ''
                        }`}
                      >
                        <td className="px-4 py-3 text-sm text-foreground-muted whitespace-nowrap">
                          <div className="flex flex-col">
                            <span>{new Date(log.created_at).toLocaleTimeString()}</span>
                            <span className="text-xs opacity-60">{new Date(log.created_at).toLocaleDateString()}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-mono font-medium ${getMethodColor(log.method)}`}>
                            {log.method}
                          </span>
                        </td>
                        <td className="px-4 py-3 max-w-[300px]">
                          <code className="text-sm text-foreground truncate block">{log.path}</code>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(log.status_code)}`}>
                            {log.status_code}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 bg-card-hover rounded-full overflow-hidden">
                              <div 
                                className={`h-full ${getResponseTimeBg(log.response_time)}`}
                                style={{ width: `${Math.min((log.response_time / 1000) * 100, 100)}%` }}
                              />
                            </div>
                            <span className={`text-sm font-mono ${getResponseTimeColor(log.response_time)}`}>
                              {log.response_time}ms
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-foreground-muted">
                          {log.ip_address || '-'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={(e) => { e.stopPropagation(); setSelectedLog(log) }}
                              className="p-1.5 rounded hover:bg-card-hover transition-colors"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4 text-foreground-muted" />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); copyToClipboard(JSON.stringify(log, null, 2)) }}
                              className="p-1.5 rounded hover:bg-card-hover transition-colors"
                              title="Copy JSON"
                            >
                              <Copy className="h-4 w-4 text-foreground-muted" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {logs && logs.totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-border">
                <p className="text-sm text-foreground-muted">
                  Showing {((page - 1) * 100) + 1} to {Math.min(page * 100, logs.total)} of {logs.total}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(1)}
                    disabled={page === 1}
                    className="px-3 py-1 text-sm rounded-lg border border-border hover:bg-card-hover disabled:opacity-50"
                  >
                    First
                  </button>
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-2 rounded-lg border border-border hover:bg-card-hover disabled:opacity-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-3 py-1 text-sm text-foreground">
                    Page {page} of {logs.totalPages}
                  </span>
                  <button
                    onClick={() => setPage(p => Math.min(logs.totalPages, p + 1))}
                    disabled={page === logs.totalPages}
                    className="p-2 rounded-lg border border-border hover:bg-card-hover disabled:opacity-50"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setPage(logs.totalPages)}
                    disabled={page === logs.totalPages}
                    className="px-3 py-1 text-sm rounded-lg border border-border hover:bg-card-hover disabled:opacity-50"
                  >
                    Last
                  </button>
                </div>
              </div>
            )}
          </div>
          ) : (
          /* Grouped View */
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 bg-card-hover border-b border-border flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">{groupedLogs.length} endpoints</span>
              <span className="text-xs text-foreground-muted">{logs?.total || 0} total requests</span>
            </div>
            <div className="divide-y divide-border">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <div key={i} className="p-4 animate-pulse">
                    <div className="h-6 w-64 bg-card-hover rounded mb-2" />
                    <div className="h-4 w-32 bg-card-hover rounded" />
                  </div>
                ))
              ) : groupedLogs.length === 0 ? (
                <div className="p-12 text-center">
                  <FileCode className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
                  <p className="text-foreground-muted">No logs found</p>
                </div>
              ) : (
                groupedLogs.map((group) => (
                  <div key={group.key}>
                    <button
                      onClick={() => setExpandedGroup(expandedGroup === group.key ? null : group.key)}
                      className="w-full px-4 py-3 flex items-center justify-between hover:bg-card-hover/50 text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-mono font-medium ${getMethodColor(group.method)}`}>
                          {group.method}
                        </span>
                        <code className="text-sm text-foreground">{group.path}</code>
                        <span className="px-2 py-0.5 rounded-full text-xs bg-card-hover text-foreground-muted">
                          {group.count} requests
                        </span>
                        {group.errors > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-xs bg-red-500/20 text-red-400">
                            {group.errors} errors
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4">
                        <span className={`text-sm font-mono ${getResponseTimeColor(group.avgTime)}`}>
                          avg {group.avgTime}ms
                        </span>
                        <span className="text-xs text-foreground-muted">
                          {new Date(group.lastRequest).toLocaleTimeString()}
                        </span>
                        {expandedGroup === group.key ? (
                          <ChevronUp className="h-4 w-4 text-foreground-muted" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-foreground-muted" />
                        )}
                      </div>
                    </button>
                    {expandedGroup === group.key && (
                      <div className="bg-card-hover/30 border-t border-border">
                        <table className="w-full">
                          <thead className="bg-card-hover/50">
                            <tr>
                              <th className="px-4 py-2 text-left text-xs font-semibold text-foreground-muted">Time</th>
                              <th className="px-4 py-2 text-left text-xs font-semibold text-foreground-muted">Status</th>
                              <th className="px-4 py-2 text-left text-xs font-semibold text-foreground-muted">Duration</th>
                              <th className="px-4 py-2 text-left text-xs font-semibold text-foreground-muted">IP</th>
                              <th className="px-4 py-2 text-left text-xs font-semibold text-foreground-muted">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/50">
                            {group.logs.slice(0, 20).map((log) => (
                              <tr key={log.id} className="hover:bg-card-hover/50">
                                <td className="px-4 py-2 text-sm text-foreground-muted">
                                  {new Date(log.created_at).toLocaleTimeString()}
                                </td>
                                <td className="px-4 py-2">
                                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(log.status_code)}`}>
                                    {log.status_code}
                                  </span>
                                </td>
                                <td className="px-4 py-2">
                                  <span className={`text-sm font-mono ${getResponseTimeColor(log.response_time)}`}>
                                    {log.response_time}ms
                                  </span>
                                </td>
                                <td className="px-4 py-2 text-sm text-foreground-muted">
                                  {log.ip_address || '-'}
                                </td>
                                <td className="px-4 py-2">
                                  <button
                                    onClick={() => setSelectedLog(log)}
                                    className="p-1 rounded hover:bg-card-hover"
                                  >
                                    <Eye className="h-4 w-4 text-foreground-muted" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {group.logs.length > 20 && (
                          <div className="px-4 py-2 text-xs text-foreground-muted text-center border-t border-border/50">
                            Showing 20 of {group.logs.length} requests
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
          )}
        </div>
      )}

      {/* Analytics Tab - Real Data Only */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {logs?.data && logs.data.length > 0 ? (
            <>
              {/* Method Distribution */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-border bg-card p-6">
                  <h3 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
                    <PieChart className="h-4 w-4 text-green-400" />
                    Method Distribution
                  </h3>
                  <div className="space-y-3">
                    {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((method) => {
                      const count = logs.data.filter(l => l.method === method).length
                      const percentage = logs.data.length ? ((count / logs.data.length) * 100).toFixed(1) : '0'
                      if (count === 0) return null
                      return (
                        <div key={method} className="flex items-center gap-3">
                          <span className={`w-16 text-xs font-mono font-medium px-2 py-0.5 rounded ${getMethodColor(method)}`}>
                            {method}
                          </span>
                          <div className="flex-1 h-2 bg-card-hover rounded-full overflow-hidden">
                            <div 
                              className={`h-full ${getResponseTimeBg(0)}`}
                              style={{ width: `${percentage}%`, backgroundColor: method === 'GET' ? '#4ade80' : method === 'POST' ? '#60a5fa' : method === 'PUT' ? '#fbbf24' : method === 'PATCH' ? '#a78bfa' : '#f87171' }}
                            />
                          </div>
                          <span className="text-xs text-foreground-muted w-20 text-right">{count} ({percentage}%)</span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Status Code Distribution */}
                <div className="rounded-xl border border-border bg-card p-6">
                  <h3 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-blue-400" />
                    Status Code Distribution
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { range: '2xx', label: 'Success', color: 'green', filter: (s: number) => s >= 200 && s < 300 },
                      { range: '3xx', label: 'Redirect', color: 'blue', filter: (s: number) => s >= 300 && s < 400 },
                      { range: '4xx', label: 'Client Error', color: 'amber', filter: (s: number) => s >= 400 && s < 500 },
                      { range: '5xx', label: 'Server Error', color: 'red', filter: (s: number) => s >= 500 },
                    ].map(({ range, label, color, filter }) => {
                      const count = logs.data.filter(l => filter(l.status_code)).length
                      const percentage = logs.data.length ? ((count / logs.data.length) * 100).toFixed(1) : '0'
                      return (
                        <div key={range} className={`p-3 rounded-lg bg-${color}-500/10 border border-${color}-500/20`}>
                          <p className={`text-xl font-bold text-${color}-400`}>{count}</p>
                          <p className="text-xs text-foreground-muted">{label} ({percentage}%)</p>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Response Time Distribution */}
              <div className="rounded-xl border border-border bg-card p-6">
                <h3 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
                  <Zap className="h-4 w-4 text-purple-400" />
                  Response Time Distribution
                </h3>
                <div className="grid grid-cols-4 gap-4">
                  {[
                    { label: 'Fast (<100ms)', filter: (t: number) => t < 100, color: 'green' },
                    { label: 'Normal (100-500ms)', filter: (t: number) => t >= 100 && t < 500, color: 'amber' },
                    { label: 'Slow (500ms-1s)', filter: (t: number) => t >= 500 && t < 1000, color: 'orange' },
                    { label: 'Very Slow (>1s)', filter: (t: number) => t >= 1000, color: 'red' },
                  ].map(({ label, filter, color }) => {
                    const count = logs.data.filter(l => filter(l.response_time)).length
                    const percentage = logs.data.length ? ((count / logs.data.length) * 100).toFixed(1) : '0'
                    return (
                      <div key={label} className={`p-4 rounded-lg bg-${color}-500/10 border border-${color}-500/20 text-center`}>
                        <p className={`text-2xl font-bold text-${color}-400`}>{count}</p>
                        <p className="text-xs text-foreground-muted mt-1">{label}</p>
                        <p className={`text-xs text-${color}-400`}>{percentage}%</p>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Top Endpoints by Request Count */}
              <div className="rounded-xl border border-border bg-card p-6">
                <h3 className="text-sm font-medium text-foreground mb-4">Top Endpoints by Request Count</h3>
                <div className="space-y-2">
                  {endpointStats.slice(0, 10).map((endpoint, i) => (
                    <div key={i} className="flex items-center gap-3 p-2 rounded-lg hover:bg-card-hover">
                      <span className="text-foreground-muted w-6 text-sm">{i + 1}.</span>
                      <span className={`px-2 py-0.5 rounded text-xs font-mono ${getMethodColor(endpoint.method)}`}>
                        {endpoint.method}
                      </span>
                      <code className="text-sm text-foreground flex-1 truncate">{endpoint.path}</code>
                      <span className="text-sm font-medium text-foreground">{endpoint.count} requests</span>
                      <span className={`text-sm ${getResponseTimeColor(endpoint.avgTime)}`}>{endpoint.avgTime}ms avg</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <BarChart3 className="h-16 w-16 text-foreground-muted mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">No Data Available</h3>
              <p className="text-foreground-muted">Analytics will appear once API requests are logged.</p>
            </div>
          )}
        </div>
      )}

      {/* Errors Tab */}
      {activeTab === 'errors' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">Error Groups</h2>
            <p className="text-sm text-foreground-muted">{errorGroups.length} unique errors</p>
          </div>

          {errorGroups.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <CheckCircle className="h-16 w-16 text-green-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">No Errors Found</h3>
              <p className="text-foreground-muted">All API requests are running smoothly!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {errorGroups.map((group, i) => (
                <div key={i} className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertCircle className="h-5 w-5 text-red-400" />
                        <h3 className="font-medium text-foreground">{group.error_message}</h3>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {group.status_codes.map(code => (
                          <span key={code} className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(code)}`}>
                            {code}
                          </span>
                        ))}
                      </div>
                      <div className="text-sm text-foreground-muted">
                        <span className="font-medium">Affected endpoints:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {group.paths.slice(0, 5).map((path, j) => (
                            <code key={j} className="text-xs bg-card px-2 py-0.5 rounded">{path}</code>
                          ))}
                          {group.paths.length > 5 && (
                            <span className="text-xs text-foreground-muted">+{group.paths.length - 5} more</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-red-400">{group.count}</p>
                      <p className="text-xs text-foreground-muted">occurrences</p>
                      <p className="text-xs text-foreground-muted mt-2">
                        Last: {new Date(group.lastOccurred).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Endpoints Tab - Enhanced with Details */}
      {activeTab === 'endpoints' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">Endpoint Performance</h2>
            <p className="text-sm text-foreground-muted">{endpointStats.length} endpoints</p>
          </div>

          {endpointStats.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <Layers className="h-16 w-16 text-foreground-muted mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">No Endpoints Found</h3>
              <p className="text-foreground-muted">Endpoint data will appear once API requests are logged.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {endpointStats.map((endpoint) => (
                <div key={endpoint.key} className="rounded-xl border border-border bg-card overflow-hidden">
                  {/* Endpoint Header - Clickable */}
                  <div 
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-card-hover transition-colors"
                    onClick={() => setExpandedEndpoint(expandedEndpoint === endpoint.key ? null : endpoint.key)}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-1 rounded text-xs font-mono font-medium ${getMethodColor(endpoint.method)}`}>
                        {endpoint.method}
                      </span>
                      <code className="text-sm text-foreground font-medium">{endpoint.path}</code>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-sm font-medium text-foreground">{endpoint.count}</p>
                        <p className="text-xs text-foreground-muted">requests</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-medium ${getResponseTimeColor(endpoint.avgTime)}`}>{endpoint.avgTime}ms</p>
                        <p className="text-xs text-foreground-muted">avg time</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-medium ${endpoint.errorRate > 10 ? 'text-red-400' : endpoint.errorRate > 5 ? 'text-amber-400' : 'text-green-400'}`}>
                          {endpoint.errorRate.toFixed(1)}%
                        </p>
                        <p className="text-xs text-foreground-muted">error rate</p>
                      </div>
                      <ChevronDown className={`h-5 w-5 text-foreground-muted transition-transform ${expandedEndpoint === endpoint.key ? 'rotate-180' : ''}`} />
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {expandedEndpoint === endpoint.key && (
                    <div className="border-t border-border bg-card-hover/30 p-4 space-y-4">
                      {/* Stats Grid */}
                      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                        <div className="p-3 rounded-lg bg-card border border-border">
                          <p className="text-xs text-foreground-muted">Total Requests</p>
                          <p className="text-lg font-bold text-foreground">{endpoint.count}</p>
                        </div>
                        <div className="p-3 rounded-lg bg-card border border-border">
                          <p className="text-xs text-foreground-muted">Errors</p>
                          <p className="text-lg font-bold text-red-400">{endpoint.errors}</p>
                        </div>
                        <div className="p-3 rounded-lg bg-card border border-border">
                          <p className="text-xs text-foreground-muted">Avg Response</p>
                          <p className={`text-lg font-bold ${getResponseTimeColor(endpoint.avgTime)}`}>{endpoint.avgTime}ms</p>
                        </div>
                        <div className="p-3 rounded-lg bg-card border border-border">
                          <p className="text-xs text-foreground-muted">P95 Response</p>
                          <p className={`text-lg font-bold ${getResponseTimeColor(endpoint.p95Time)}`}>{endpoint.p95Time}ms</p>
                        </div>
                        <div className="p-3 rounded-lg bg-card border border-border">
                          <p className="text-xs text-foreground-muted">Min / Max</p>
                          <p className="text-lg font-bold text-foreground">{endpoint.minTime}ms / {endpoint.maxTime}ms</p>
                        </div>
                        <div className="p-3 rounded-lg bg-card border border-border">
                          <p className="text-xs text-foreground-muted">Unique Users</p>
                          <p className="text-lg font-bold text-blue-400">{endpoint.uniqueUsers}</p>
                        </div>
                      </div>

                      {/* Status Code Breakdown */}
                      <div>
                        <p className="text-sm font-medium text-foreground mb-2">Status Codes</p>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(endpoint.statusCodes).map(([code, count]) => (
                            <div key={code} className={`px-3 py-1.5 rounded-lg ${getStatusColor(parseInt(code))}`}>
                              <span className="font-mono font-medium">{code}</span>
                              <span className="ml-2 opacity-80">×{count}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Recent Requests */}
                      <div>
                        <p className="text-sm font-medium text-foreground mb-2">Recent Requests</p>
                        <div className="rounded-lg border border-border overflow-hidden">
                          <table className="w-full text-sm">
                            <thead className="bg-card-hover">
                              <tr>
                                <th className="px-3 py-2 text-left text-xs text-foreground-muted">Time</th>
                                <th className="px-3 py-2 text-left text-xs text-foreground-muted">Status</th>
                                <th className="px-3 py-2 text-left text-xs text-foreground-muted">Duration</th>
                                <th className="px-3 py-2 text-left text-xs text-foreground-muted">User</th>
                                <th className="px-3 py-2 text-left text-xs text-foreground-muted">IP</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {endpoint.logs.map((log) => (
                                <tr 
                                  key={log.id} 
                                  className="hover:bg-card-hover cursor-pointer"
                                  onClick={() => setSelectedLog(log)}
                                >
                                  <td className="px-3 py-2 text-foreground-muted">
                                    {new Date(log.created_at).toLocaleString()}
                                  </td>
                                  <td className="px-3 py-2">
                                    <span className={`px-2 py-0.5 rounded text-xs ${getStatusColor(log.status_code)}`}>
                                      {log.status_code}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2">
                                    <span className={`font-mono ${getResponseTimeColor(log.response_time)}`}>
                                      {log.response_time}ms
                                    </span>
                                  </td>
                                  <td className="px-3 py-2 text-foreground-muted font-mono text-xs">
                                    {log.user_id ? log.user_id.slice(0, 8) + '...' : '-'}
                                  </td>
                                  <td className="px-3 py-2 text-foreground-muted font-mono text-xs">
                                    {log.ip_address || '-'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Last Request Info */}
                      <p className="text-xs text-foreground-muted">
                        Last request: {new Date(endpoint.lastRequest).toLocaleString()}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Slow Requests Tab */}
      {activeTab === 'slow' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">Slow Requests (&gt;500ms)</h2>
            <p className="text-sm text-foreground-muted">{slowRequests.length} slow requests</p>
          </div>

          {slowRequests.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <Zap className="h-16 w-16 text-green-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">All Requests Are Fast!</h3>
              <p className="text-foreground-muted">No requests taking longer than 500ms</p>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <table className="w-full">
                <thead className="bg-card-hover border-b border-border">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Time</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Endpoint</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Duration</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">User</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {slowRequests.map((log) => (
                    <tr 
                      key={log.id} 
                      className="hover:bg-card-hover transition-colors cursor-pointer"
                      onClick={() => setSelectedLog(log)}
                    >
                      <td className="px-4 py-3 text-sm text-foreground-muted">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-xs font-mono font-medium ${getMethodColor(log.method)}`}>
                            {log.method}
                          </span>
                          <code className="text-sm text-foreground">{log.path}</code>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Flame className={`h-4 w-4 ${log.response_time > 2000 ? 'text-red-400' : 'text-amber-400'}`} />
                          <span className={`text-sm font-mono font-bold ${getResponseTimeColor(log.response_time)}`}>
                            {log.response_time}ms
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(log.status_code)}`}>
                          {log.status_code}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-foreground-muted">
                        {log.user_id ? log.user_id.slice(0, 8) + '...' : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Log Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-auto rounded-xl border border-border bg-card shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between px-6 py-4 border-b border-border bg-card">
              <div className="flex items-center gap-3">
                <Code className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold text-foreground">Request Details</h2>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-2 rounded-lg hover:bg-card-hover transition-colors"
              >
                <X className="h-5 w-5 text-foreground-muted" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Request Info */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-foreground-muted uppercase tracking-wide">Endpoint</label>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`px-2 py-0.5 rounded text-xs font-mono font-medium ${getMethodColor(selectedLog.method)}`}>
                        {selectedLog.method}
                      </span>
                      <code className="text-sm text-foreground">{selectedLog.path}</code>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-foreground-muted uppercase tracking-wide">Status Code</label>
                    <div className="mt-1">
                      <span className={`px-3 py-1 rounded text-sm font-medium ${getStatusColor(selectedLog.status_code)}`}>
                        {selectedLog.status_code}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-foreground-muted uppercase tracking-wide">Response Time</label>
                    <p className={`text-lg font-mono font-bold mt-1 ${getResponseTimeColor(selectedLog.response_time)}`}>
                      {selectedLog.response_time}ms
                    </p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-foreground-muted uppercase tracking-wide">Timestamp</label>
                    <p className="text-sm text-foreground mt-1">{new Date(selectedLog.created_at).toLocaleString()}</p>
                    <p className="text-xs text-foreground-muted">{new Date(selectedLog.created_at).toISOString()}</p>
                  </div>
                  <div>
                    <label className="text-xs text-foreground-muted uppercase tracking-wide">IP Address</label>
                    <p className="text-sm text-foreground mt-1 font-mono">{selectedLog.ip_address || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-xs text-foreground-muted uppercase tracking-wide">User ID</label>
                    <p className="text-sm text-foreground mt-1 font-mono">{selectedLog.user_id || 'Anonymous'}</p>
                  </div>
                </div>
              </div>

              {/* User Agent */}
              {selectedLog.user_agent && (
                <div>
                  <label className="text-xs text-foreground-muted uppercase tracking-wide">User Agent</label>
                  <p className="text-sm text-foreground mt-1 p-3 rounded-lg bg-card-hover break-all">
                    {selectedLog.user_agent}
                  </p>
                </div>
              )}

              {/* Error Message */}
              {selectedLog.error_message && (
                <div>
                  <label className="text-xs text-red-400 uppercase tracking-wide">Error Message</label>
                  <div className="mt-1 p-4 rounded-lg bg-red-500/10 border border-red-500/20">
                    <pre className="text-sm text-red-300 whitespace-pre-wrap">{selectedLog.error_message}</pre>
                  </div>
                </div>
              )}

              {/* Request Body */}
              {selectedLog.request_body && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-foreground-muted uppercase tracking-wide">Request Body</label>
                    <button
                      onClick={() => copyToClipboard(selectedLog.request_body || '')}
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <pre className="text-sm text-foreground p-4 rounded-lg bg-card-hover overflow-auto max-h-48 font-mono">
                    {(() => {
                      try {
                        return JSON.stringify(JSON.parse(selectedLog.request_body), null, 2)
                      } catch {
                        return selectedLog.request_body
                      }
                    })()}
                  </pre>
                </div>
              )}

              {/* Response Body */}
              {selectedLog.response_body && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-foreground-muted uppercase tracking-wide">Response Body</label>
                    <button
                      onClick={() => copyToClipboard(selectedLog.response_body || '')}
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                  <pre className="text-sm text-foreground p-4 rounded-lg bg-card-hover overflow-auto max-h-48 font-mono">
                    {(() => {
                      try {
                        return JSON.stringify(JSON.parse(selectedLog.response_body), null, 2)
                      } catch {
                        return selectedLog.response_body
                      }
                    })()}
                  </pre>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center gap-3 pt-4 border-t border-border">
                <button
                  onClick={() => copyToClipboard(JSON.stringify(selectedLog, null, 2))}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border hover:bg-card-hover transition-colors"
                >
                  <Copy className="h-4 w-4" />
                  Copy as JSON
                </button>
                <button
                  onClick={() => {
                    setSearch(selectedLog.path)
                    setSelectedLog(null)
                    setActiveTab('live')
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border hover:bg-card-hover transition-colors"
                >
                  <Search className="h-4 w-4" />
                  Find Similar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
