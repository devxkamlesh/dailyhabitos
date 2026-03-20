'use client'

import { useEffect, useState } from 'react'
import { Activity, Database, Server, Shield, CheckCircle, XCircle, AlertTriangle, RefreshCw, Users, Zap, Clock, TrendingUp, BarChart3, Wifi } from 'lucide-react'

interface HealthCheck {
  status: 'healthy' | 'degraded' | 'down'
  latency: number
  message?: string
}

interface HealthData {
  overall: 'healthy' | 'degraded' | 'down'
  checks: Record<string, HealthCheck>
  metrics: {
    requestsLastHour: number
    requestsLast24h: number
    errorsLastHour: number
    avgResponseTime: number
    errorRate: number
  }
  userStats: {
    total: number
    activeToday: number
    newThisWeek: number
  }
  timestamp: string
  responseTime: number
}

const serviceConfig: Record<string, { icon: typeof Database; label: string; description: string }> = {
  database: { icon: Database, label: 'Database', description: 'Supabase PostgreSQL' },
  auth: { icon: Shield, label: 'Authentication', description: 'Supabase Auth' },
  api: { icon: Server, label: 'API Server', description: 'Next.js API Routes' },
}

export default function HealthPage() {
  const [health, setHealth] = useState<HealthData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)

  async function fetchHealth() {
    try {
      const res = await fetch('/api/admin/health')
      const data = await res.json()
      if (data.success || data.data) {
        setHealth(data.data)
        setLastRefresh(new Date())
      }
    } catch (error) {
      console.error('Failed to fetch health:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchHealth()
    if (autoRefresh) {
      const interval = setInterval(fetchHealth, 120000) // Refresh every 2 minutes (reduced from 30s)
      return () => clearInterval(interval)
    }
  }, [autoRefresh])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle className="h-5 w-5 text-green-400" />
      case 'degraded': return <AlertTriangle className="h-5 w-5 text-amber-400" />
      case 'down': return <XCircle className="h-5 w-5 text-red-400" />
      default: return <Clock className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return { text: 'text-green-400', bg: 'bg-green-500/20', border: 'border-green-500/30' }
      case 'degraded': return { text: 'text-amber-400', bg: 'bg-amber-500/20', border: 'border-amber-500/30' }
      case 'down': return { text: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/30' }
      default: return { text: 'text-gray-400', bg: 'bg-gray-500/20', border: 'border-gray-500/30' }
    }
  }

  const getLatencyColor = (latency: number) => {
    if (latency < 100) return 'text-green-400'
    if (latency < 300) return 'text-amber-400'
    return 'text-red-400'
  }

  const formatUptime = () => {
    // Calculate based on error rate
    if (!health) return '—'
    const uptime = 100 - health.metrics.errorRate
    return `${uptime.toFixed(2)}%`
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Activity className="h-7 w-7 text-primary" />
            System Health
          </h1>
          <p className="text-foreground-muted">Real-time system status and performance metrics</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-foreground-muted">
            <input type="checkbox" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} className="rounded" />
            Auto-refresh (30s)
          </label>
          <button onClick={() => { setRefreshing(true); fetchHealth() }} disabled={refreshing} className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-card-hover disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Overall Status Banner */}
      {health && (
        <div className={`rounded-xl border p-6 ${getStatusColor(health.overall).border} ${getStatusColor(health.overall).bg}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {getStatusIcon(health.overall)}
              <div>
                <h2 className="text-xl font-semibold text-foreground">
                  System Status: <span className={`capitalize ${getStatusColor(health.overall).text}`}>{health.overall}</span>
                </h2>
                <p className="text-sm text-foreground-muted">
                  {health.overall === 'healthy' ? 'All systems operational' : 
                   health.overall === 'degraded' ? 'Some services experiencing issues' : 
                   'Critical services are down'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-foreground-muted">Response Time</p>
              <p className={`text-2xl font-bold ${getLatencyColor(health.responseTime)}`}>{health.responseTime}ms</p>
            </div>
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Uptime</p>
            <TrendingUp className="h-4 w-4 text-green-400" />
          </div>
          <p className="text-3xl font-bold text-green-400">{formatUptime()}</p>
          <p className="text-xs text-foreground-muted mt-1">Based on error rate</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Requests (1h)</p>
            <BarChart3 className="h-4 w-4 text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-blue-400">{health?.metrics.requestsLastHour.toLocaleString() || '—'}</p>
          <p className="text-xs text-foreground-muted mt-1">{health?.metrics.requestsLast24h.toLocaleString() || '—'} in 24h</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Error Rate</p>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <p className={`text-3xl font-bold ${(health?.metrics.errorRate || 0) > 5 ? 'text-red-400' : (health?.metrics.errorRate || 0) > 1 ? 'text-amber-400' : 'text-green-400'}`}>
            {health?.metrics.errorRate || 0}%
          </p>
          <p className="text-xs text-foreground-muted mt-1">{health?.metrics.errorsLastHour || 0} errors in 1h</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Avg Response</p>
            <Zap className="h-4 w-4 text-purple-400" />
          </div>
          <p className={`text-3xl font-bold ${getLatencyColor(health?.metrics.avgResponseTime || 0)}`}>
            {health?.metrics.avgResponseTime || 0}ms
          </p>
          <p className="text-xs text-foreground-muted mt-1">P50 latency</p>
        </div>
      </div>

      {/* Service Status */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 bg-card-hover border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Service Status</h2>
          {lastRefresh && (
            <p className="text-xs text-foreground-muted">Last checked: {lastRefresh.toLocaleTimeString()}</p>
          )}
        </div>
        {loading ? (
          <div className="p-6 space-y-4">
            {[...Array(3)].map((_, i) => <div key={i} className="h-20 bg-card-hover rounded-lg animate-pulse" />)}
          </div>
        ) : health ? (
          <div className="divide-y divide-border">
            {Object.entries(health.checks).map(([name, check]) => {
              const config = serviceConfig[name] || { icon: Server, label: name, description: '' }
              const Icon = config.icon
              const colors = getStatusColor(check.status)
              
              return (
                <div key={name} className="px-6 py-5 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${colors.bg}`}>
                      <Icon className={`h-6 w-6 ${colors.text}`} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{config.label}</h3>
                      <p className="text-sm text-foreground-muted">{config.description}</p>
                      {check.message && (
                        <p className="text-xs text-red-400 mt-1">{check.message}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-xs text-foreground-muted">Latency</p>
                      <p className={`text-lg font-semibold ${getLatencyColor(check.latency)}`}>{check.latency}ms</p>
                    </div>
                    <div className={`px-4 py-2 rounded-lg text-sm font-medium capitalize ${colors.bg} ${colors.text}`}>
                      {check.status}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="p-12 text-center text-foreground-muted">
            <XCircle className="h-12 w-12 mx-auto mb-4 text-red-400" />
            <p>Failed to load health data</p>
          </div>
        )}
      </div>

      {/* User Stats */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 bg-card-hover border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">User Statistics</h2>
        </div>
        <div className="p-6 grid gap-6 md:grid-cols-3">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-500/20">
              <Users className="h-6 w-6 text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{health?.userStats.total.toLocaleString() || '—'}</p>
              <p className="text-sm text-foreground-muted">Total Users</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-green-500/20">
              <TrendingUp className="h-6 w-6 text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{health?.userStats.newThisWeek.toLocaleString() || '—'}</p>
              <p className="text-sm text-foreground-muted">New This Week</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-purple-500/20">
              <Wifi className="h-6 w-6 text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{health?.userStats.activeToday || '—'}</p>
              <p className="text-sm text-foreground-muted">Active Today</p>
            </div>
          </div>
        </div>
      </div>

      {/* Latency Breakdown */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 bg-card-hover border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">Latency Breakdown</h2>
        </div>
        <div className="p-6">
          {health && Object.entries(health.checks).map(([name, check]) => {
            const config = serviceConfig[name] || { label: name }
            const maxLatency = Math.max(...Object.values(health.checks).map(c => c.latency), 100)
            const percentage = (check.latency / maxLatency) * 100
            
            return (
              <div key={name} className="mb-4 last:mb-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-foreground">{config.label}</span>
                  <span className={`text-sm font-medium ${getLatencyColor(check.latency)}`}>{check.latency}ms</span>
                </div>
                <div className="h-2 bg-card-hover rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full ${check.latency < 100 ? 'bg-green-400' : check.latency < 300 ? 'bg-amber-400' : 'bg-red-400'}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid gap-4 md:grid-cols-3">
        <a href="/admin/api-logs" className="rounded-xl border border-border bg-card p-5 hover:border-primary/50">
          <h3 className="font-semibold text-foreground mb-1">API Logs</h3>
          <p className="text-sm text-foreground-muted">View detailed request logs</p>
        </a>
        <a href="/admin/database" className="rounded-xl border border-border bg-card p-5 hover:border-primary/50">
          <h3 className="font-semibold text-foreground mb-1">Database</h3>
          <p className="text-sm text-foreground-muted">Monitor tables and data</p>
        </a>
        <a href="/admin/analytics" className="rounded-xl border border-border bg-card p-5 hover:border-primary/50">
          <h3 className="font-semibold text-foreground mb-1">Analytics</h3>
          <p className="text-sm text-foreground-muted">View system analytics</p>
        </a>
      </div>
    </div>
  )
}
