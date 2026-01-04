'use client'

import { useEffect, useState, useCallback } from 'react'
import { Globe, RefreshCw, Users, Clock, Monitor, Smartphone, Activity, Wifi, WifiOff, Eye, TrendingUp, Zap, User, Network, X } from 'lucide-react'

interface ActiveSession {
  id: string
  user_id: string
  display_name: string
  email: string
  avatar_url: string | null
  device_type: 'desktop' | 'mobile' | 'tablet'
  browser: string
  os: string
  ip_address: string
  country: string | null
  city: string | null
  last_active: string
  current_page: string
  session_start: string
  is_online: boolean
  is_idle: boolean
  has_activity: boolean
  last_event: string | null
}

interface SessionStats {
  totalActive: number
  totalUsers: number
  desktop: number
  mobile: number
  tablet: number
  avgSessionDuration: number
  peakToday: number
  countries: number
  onlineNow: number
}

interface ActivityPoint {
  minute: number
  count: number
  users: number
}

const getDeviceIcon = (type: string) => {
  switch (type) {
    case 'mobile': return Smartphone
    case 'tablet': return Smartphone
    default: return Monitor
  }
}

const getTimeSince = (date: string): string => {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<ActiveSession[]>([])
  const [stats, setStats] = useState<SessionStats | null>(null)
  const [activityTimeline, setActivityTimeline] = useState<ActivityPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [isLive, setIsLive] = useState(true)
  const [lastUpdate, setLastUpdate] = useState<string>('')
  const [mounted, setMounted] = useState(false)
  const [showFilter, setShowFilter] = useState<'all' | 'online' | 'offline'>('all')
  const [selectedUser, setSelectedUser] = useState<ActiveSession | null>(null)

  useEffect(() => {
    setMounted(true)
    setLastUpdate(new Date().toLocaleTimeString())
  }, [])

  const fetchSessions = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/sessions')
      const data = await res.json()
      if (data.success) {
        setSessions(data.data.sessions || [])
        setStats(data.data.stats || null)
        setActivityTimeline(data.data.activityTimeline || [])
        setLastUpdate(new Date().toLocaleTimeString())
      }
    } catch (error) {
      console.error('Failed to fetch sessions:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSessions()
    let interval: NodeJS.Timeout | null = null
    if (isLive) {
      interval = setInterval(fetchSessions, 60000)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isLive, fetchSessions])

  const filteredSessions = sessions.filter(s => {
    if (showFilter === 'online') return s.is_online || s.is_idle // Show both online and idle
    if (showFilter === 'offline') return !s.is_online && !s.is_idle
    return true
  })

  const onlineCount = sessions.filter(s => s.is_online).length
  const idleCount = sessions.filter(s => s.is_idle).length
  const offlineCount = sessions.filter(s => !s.is_online && !s.is_idle).length
  const totalUsers = stats?.totalUsers || sessions.length
  const maxActivity = Math.max(...activityTimeline.map(a => a.count), 1)

  if (!mounted) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Globe className="h-7 w-7 text-primary" />
              Active Sessions
            </h1>
            <p className="text-foreground-muted">Real-time user activity monitoring</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-5 animate-pulse">
              <div className="h-4 w-20 bg-card-hover rounded mb-3" />
              <div className="h-8 w-16 bg-card-hover rounded" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Globe className="h-7 w-7 text-primary" />
            Active Sessions
          </h1>
          <p className="text-foreground-muted">Real-time user activity monitoring</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsLive(!isLive)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border ${
              isLive ? 'border-green-500 bg-green-500/10 text-green-400' : 'border-border text-foreground-muted'
            }`}
          >
            {isLive ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
            {isLive ? 'Live' : 'Paused'}
          </button>
          <button
            onClick={fetchSessions}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-card-hover"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Live Indicator */}
      {isLive && (
        <div className="flex items-center gap-2 text-sm text-foreground-muted">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
          </span>
          <span>Auto-refresh every 60s · Last update: {lastUpdate}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Online Now</p>
            <div className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              <Users className="h-4 w-4 text-green-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-green-400">{onlineCount}</p>
          <p className="text-xs text-foreground-muted mt-1">{totalUsers} total users</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">By Device</p>
            <Monitor className="h-4 w-4 text-blue-400" />
          </div>
          <div className="flex items-center gap-4">
            <div>
              <p className="text-2xl font-bold text-foreground">{stats?.desktop || 0}</p>
              <p className="text-xs text-foreground-muted">Desktop</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats?.mobile || 0}</p>
              <p className="text-xs text-foreground-muted">Mobile</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats?.tablet || 0}</p>
              <p className="text-xs text-foreground-muted">Tablet</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Active Sessions</p>
            <TrendingUp className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-3xl font-bold text-amber-400">{stats?.totalActive || 0}</p>
          <p className="text-xs text-foreground-muted mt-1">in last 30 min</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Avg Duration</p>
            <Clock className="h-4 w-4 text-purple-400" />
          </div>
          <p className="text-3xl font-bold text-purple-400">{stats?.avgSessionDuration || 0}m</p>
          <p className="text-xs text-foreground-muted mt-1">active sessions</p>
        </div>
      </div>

      {/* Activity Graph - Real Data */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          User Activity (Last 30 min)
        </h2>
        <div className="h-32 flex items-end gap-[2px]">
          {activityTimeline.length > 0 ? (
            activityTimeline.map((point, i) => {
              const height = maxActivity > 0 ? (point.count / maxActivity) * 100 : 0
              const isRecent = point.minute < 5
              const hasData = point.count > 0
              return (
                <div
                  key={i}
                  className="flex-1 group relative flex flex-col justify-end h-full"
                >
                  <div
                    className={`w-full rounded-t transition-all ${
                      hasData 
                        ? isRecent ? 'bg-primary' : 'bg-primary/60'
                        : 'bg-card-hover'
                    }`}
                    style={{ height: hasData ? `${Math.max(height, 8)}%` : '4px' }}
                  />
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block z-10 pointer-events-none">
                    <div className="bg-card border border-border rounded px-2 py-1 text-xs whitespace-nowrap shadow-lg">
                      <p className="font-medium">{30 - point.minute}m ago</p>
                      <p className="text-foreground-muted">{point.count} req · {point.users} users</p>
                    </div>
                  </div>
                </div>
              )
            })
          ) : (
            // Show empty state with message
            <div className="flex-1 flex items-center justify-center text-foreground-muted text-sm">
              No activity data yet. Heartbeats will appear here.
            </div>
          )}
        </div>
        <div className="flex justify-between mt-2 text-xs text-foreground-muted">
          <span>30 min ago</span>
          <span>Now</span>
        </div>
        {activityTimeline.length > 0 && (
          <div className="mt-3 pt-3 border-t border-border flex items-center gap-4 text-sm text-foreground-muted">
            <span>Total: {activityTimeline.reduce((s, a) => s + a.count, 0)} requests</span>
            <span>Peak: {Math.max(...activityTimeline.map(a => a.count))} req/min</span>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        {(['all', 'online', 'offline'] as const).map(filter => (
          <button
            key={filter}
            onClick={() => setShowFilter(filter)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize ${
              showFilter === filter
                ? 'bg-primary text-white'
                : 'bg-card border border-border text-foreground-muted hover:bg-card-hover'
            }`}
          >
            {filter} {filter === 'online' && `(${onlineCount + idleCount})`} {filter === 'offline' && `(${offlineCount})`} {filter === 'all' && `(${totalUsers})`}
          </button>
        ))}
      </div>

      {/* Sessions Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 bg-card-hover border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Users ({filteredSessions.length})</h2>
          <div className="flex items-center gap-2 text-sm text-foreground-muted">
            <span className="h-2 w-2 rounded-full bg-green-500" /> Online (5m)
            <span className="h-2 w-2 rounded-full bg-amber-500 ml-2" /> Idle (5-30m)
            <span className="h-2 w-2 rounded-full bg-gray-500 ml-2" /> Offline
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-card-hover rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
            <p className="text-foreground-muted">No users found</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredSessions.map(session => {
              const DeviceIcon = getDeviceIcon(session.device_type)
              // Use is_online and is_idle from API instead of calculating from time
              const statusColor = session.is_online ? 'bg-green-500' : session.is_idle ? 'bg-amber-500' : 'bg-gray-500'
              const statusText = session.is_online ? 'Online' : session.is_idle ? 'Idle' : 'Offline'

              return (
                <div key={session.id} className="px-6 py-4 flex items-center justify-between hover:bg-card-hover/50">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      {session.avatar_url ? (
                        <img src={session.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-medium">
                          {session.display_name?.charAt(0) || session.email?.charAt(0) || <User className="h-5 w-5" />}
                        </div>
                      )}
                      <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card ${statusColor}`} />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{session.display_name || 'User'}</p>
                      <p className="text-sm text-foreground-muted">{session.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    {session.has_activity && (
                      <div className="text-right hidden md:block">
                        <p className="text-sm text-foreground">{session.current_page || '/dashboard'}</p>
                        <p className="text-xs text-foreground-muted">Current page</p>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-foreground-muted">
                      <DeviceIcon className="h-4 w-4" />
                      <span className="text-sm hidden lg:inline">
                        {session.has_activity ? `${session.browser} · ${session.os}` : 'No activity'}
                      </span>
                    </div>

                    {/* IP Address */}
                    {session.has_activity && session.ip_address !== 'N/A' && (
                      <div className="flex items-center gap-1 text-foreground-muted hidden xl:flex">
                        <Network className="h-4 w-4" />
                        <span className="text-sm font-mono">{session.ip_address}</span>
                      </div>
                    )}

                    <div className="text-right min-w-[80px]">
                      <p className={`text-sm font-medium ${statusColor === 'bg-green-500' ? 'text-green-400' : statusColor === 'bg-amber-500' ? 'text-amber-400' : 'text-foreground-muted'}`}>
                        {statusText}
                      </p>
                      <p className="text-xs text-foreground-muted">
                        {session.has_activity ? getTimeSince(session.last_active) : 'Never'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => setSelectedUser(session)}
                        className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover" 
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setSelectedUser(null)}>
          <div className="bg-card border border-border rounded-xl w-full max-w-lg mx-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h3 className="text-lg font-semibold text-foreground">User Details</h3>
              <button onClick={() => setSelectedUser(null)} className="p-1 rounded hover:bg-card-hover">
                <X className="h-5 w-5 text-foreground-muted" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4">
                {selectedUser.avatar_url ? (
                  <img src={selectedUser.avatar_url} alt="" className="h-16 w-16 rounded-full object-cover" />
                ) : (
                  <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xl font-medium">
                    {selectedUser.display_name?.charAt(0) || selectedUser.email?.charAt(0) || <User className="h-8 w-8" />}
                  </div>
                )}
                <div>
                  <p className="text-lg font-semibold text-foreground">{selectedUser.display_name || 'User'}</p>
                  <p className="text-sm text-foreground-muted">{selectedUser.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-card-hover">
                  <p className="text-xs text-foreground-muted mb-1">Status</p>
                  <p className={`font-medium ${selectedUser.is_online ? 'text-green-400' : 'text-foreground-muted'}`}>
                    {selectedUser.is_online ? 'Online' : 'Offline'}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-card-hover">
                  <p className="text-xs text-foreground-muted mb-1">Last Active</p>
                  <p className="font-medium text-foreground">
                    {selectedUser.has_activity ? getTimeSince(selectedUser.last_active) : 'Never'}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-card-hover">
                  <p className="text-xs text-foreground-muted mb-1">Device</p>
                  <p className="font-medium text-foreground capitalize">{selectedUser.device_type || 'Unknown'}</p>
                </div>
                <div className="p-3 rounded-lg bg-card-hover">
                  <p className="text-xs text-foreground-muted mb-1">Browser</p>
                  <p className="font-medium text-foreground">{selectedUser.browser || 'Unknown'}</p>
                </div>
                <div className="p-3 rounded-lg bg-card-hover">
                  <p className="text-xs text-foreground-muted mb-1">OS</p>
                  <p className="font-medium text-foreground">{selectedUser.os || 'Unknown'}</p>
                </div>
                <div className="p-3 rounded-lg bg-card-hover">
                  <p className="text-xs text-foreground-muted mb-1">IP Address</p>
                  <p className="font-medium text-foreground font-mono text-sm">{selectedUser.ip_address || 'N/A'}</p>
                </div>
              </div>
              {selectedUser.has_activity && selectedUser.current_page && (
                <div className="p-3 rounded-lg bg-card-hover">
                  <p className="text-xs text-foreground-muted mb-1">Current Page</p>
                  <p className="font-medium text-foreground font-mono text-sm">{selectedUser.current_page}</p>
                </div>
              )}
              <div className="pt-2 flex justify-end">
                <a 
                  href={`/admin/users?id=${selectedUser.user_id}`}
                  className="px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90"
                >
                  View Full Profile
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Info */}
      <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4">
        <div className="flex items-start gap-3">
          <Zap className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-blue-400">Real-time Monitoring</h3>
            <p className="text-sm text-foreground-muted">
              Sessions refresh every 60 seconds when live mode is enabled. 
              Online = active in last 5 min, Idle = 5-30 min, Offline = no recent activity.
              Activity graph shows API requests per minute.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
