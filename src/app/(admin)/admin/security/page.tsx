'use client'

import { useEffect, useState, useCallback } from 'react'
import { 
  Lock, Shield, Key, AlertTriangle, RefreshCw, Save, XCircle, 
  Activity, Users, Globe, Clock, CheckCircle, Eye, EyeOff,
  TrendingUp, TrendingDown, Ban, Unlock, Server, Database
} from 'lucide-react'

interface SecuritySettings {
  password_min_length: number
  password_require_uppercase: boolean
  password_require_numbers: boolean
  password_require_symbols: boolean
  session_timeout_minutes: number
  max_login_attempts: number
  lockout_duration_minutes: number
  two_factor_required: boolean
  ip_whitelist_enabled: boolean
  ip_whitelist: string[]
  rate_limit_requests: number
  rate_limit_window_seconds: number
}

interface SecurityEvent {
  id: string
  type: 'login_failed' | 'password_changed' | 'account_locked' | 'suspicious_activity' | 'rate_limited'
  user_id: string | null
  user_email: string | null
  ip_address: string
  description: string
  created_at: string
}

interface SecurityStats {
  failedLoginsToday: number
  failedLoginsWeek: number
  activeSessionsCount: number
  lockedAccountsCount: number
  rateLimitedIPs: number
  suspiciousActivities: number
  trend: 'up' | 'down' | 'stable'
}

const defaultSettings: SecuritySettings = {
  password_min_length: 8,
  password_require_uppercase: true,
  password_require_numbers: true,
  password_require_symbols: false,
  session_timeout_minutes: 60,
  max_login_attempts: 5,
  lockout_duration_minutes: 15,
  two_factor_required: false,
  ip_whitelist_enabled: false,
  ip_whitelist: [],
  rate_limit_requests: 100,
  rate_limit_window_seconds: 60,
}

export default function SecurityPage() {
  const [settings, setSettings] = useState<SecuritySettings>(defaultSettings)
  const [events, setEvents] = useState<SecurityEvent[]>([])
  const [stats, setStats] = useState<SecurityStats>({
    failedLoginsToday: 0,
    failedLoginsWeek: 0,
    activeSessionsCount: 0,
    lockedAccountsCount: 0,
    rateLimitedIPs: 0,
    suspiciousActivities: 0,
    trend: 'stable',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'settings' | 'events'>('overview')
  const [showPassword, setShowPassword] = useState(false)
  const [newIP, setNewIP] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [settingsRes, eventsRes, statsRes] = await Promise.all([
        fetch('/api/admin/security/settings'),
        fetch('/api/admin/security/events?limit=50'),
        fetch('/api/admin/security/stats'),
      ])
      
      const settingsData = await settingsRes.json()
      const eventsData = await eventsRes.json()
      const statsData = await statsRes.json()
      
      if (settingsData.success) setSettings(settingsData.data)
      if (eventsData.success) setEvents(eventsData.data || [])
      if (statsData.success) setStats(statsData.data)
    } catch (error) {
      console.error('Failed to fetch security data:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const saveSettings = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/admin/security/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      const data = await res.json()
      if (data.success) {
        alert('Settings saved successfully!')
      } else {
        alert('Failed to save settings: ' + data.error)
      }
    } catch (error) {
      console.error('Failed to save settings:', error)
      alert('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const addIP = () => {
    if (newIP && !settings.ip_whitelist.includes(newIP)) {
      setSettings({ ...settings, ip_whitelist: [...settings.ip_whitelist, newIP] })
      setNewIP('')
    }
  }

  const removeIP = (ip: string) => {
    setSettings({ ...settings, ip_whitelist: settings.ip_whitelist.filter(i => i !== ip) })
  }

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'login_failed': return <XCircle className="h-4 w-4 text-red-400" />
      case 'password_changed': return <Key className="h-4 w-4 text-blue-400" />
      case 'account_locked': return <Lock className="h-4 w-4 text-amber-400" />
      case 'rate_limited': return <Clock className="h-4 w-4 text-orange-400" />
      default: return <AlertTriangle className="h-4 w-4 text-red-400" />
    }
  }

  const getEventBadgeColor = (type: string) => {
    switch (type) {
      case 'login_failed': return 'bg-red-500/20 text-red-400'
      case 'password_changed': return 'bg-blue-500/20 text-blue-400'
      case 'account_locked': return 'bg-amber-500/20 text-amber-400'
      case 'rate_limited': return 'bg-orange-500/20 text-orange-400'
      default: return 'bg-red-500/20 text-red-400'
    }
  }

  const formatTime = (date: string) => {
    const d = new Date(date)
    const now = new Date()
    const diff = now.getTime() - d.getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours}h ago`
    return d.toLocaleDateString()
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 bg-card rounded-lg" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-card rounded-xl" />)}
        </div>
        <div className="h-96 bg-card rounded-xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Shield className="h-7 w-7 text-primary" />
            Security Center
          </h1>
          <p className="text-foreground-muted mt-1">Monitor threats and configure security policies</p>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-card-hover transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-gradient-to-br from-red-500/10 to-transparent p-5">
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-lg bg-red-500/20">
              <XCircle className="h-5 w-5 text-red-400" />
            </div>
            {stats.trend === 'up' ? (
              <TrendingUp className="h-4 w-4 text-red-400" />
            ) : stats.trend === 'down' ? (
              <TrendingDown className="h-4 w-4 text-green-400" />
            ) : null}
          </div>
          <p className="mt-4 text-3xl font-bold text-foreground">{stats.failedLoginsToday}</p>
          <p className="text-sm text-foreground-muted">Failed Logins Today</p>
          <p className="text-xs text-foreground-muted mt-1">{stats.failedLoginsWeek} this week</p>
        </div>

        <div className="rounded-xl border border-border bg-gradient-to-br from-green-500/10 to-transparent p-5">
          <div className="p-2 rounded-lg bg-green-500/20 w-fit">
            <Users className="h-5 w-5 text-green-400" />
          </div>
          <p className="mt-4 text-3xl font-bold text-foreground">{stats.activeSessionsCount}</p>
          <p className="text-sm text-foreground-muted">Active Sessions</p>
        </div>

        <div className="rounded-xl border border-border bg-gradient-to-br from-amber-500/10 to-transparent p-5">
          <div className="p-2 rounded-lg bg-amber-500/20 w-fit">
            <Ban className="h-5 w-5 text-amber-400" />
          </div>
          <p className="mt-4 text-3xl font-bold text-foreground">{stats.lockedAccountsCount}</p>
          <p className="text-sm text-foreground-muted">Locked Accounts</p>
        </div>

        <div className="rounded-xl border border-border bg-gradient-to-br from-orange-500/10 to-transparent p-5">
          <div className="p-2 rounded-lg bg-orange-500/20 w-fit">
            <AlertTriangle className="h-5 w-5 text-orange-400" />
          </div>
          <p className="mt-4 text-3xl font-bold text-foreground">{stats.suspiciousActivities}</p>
          <p className="text-sm text-foreground-muted">Suspicious Activities</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border">
        {(['overview', 'settings', 'events'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors capitalize ${
              activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-foreground-muted hover:text-foreground'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* System Health */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Server className="h-5 w-5 text-cyan-400" />
              System Security Status
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-surface">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-400" />
                  <span className="text-foreground">Authentication Service</span>
                </div>
                <span className="text-green-400 text-sm font-medium">Operational</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-surface">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-400" />
                  <span className="text-foreground">Rate Limiting</span>
                </div>
                <span className="text-green-400 text-sm font-medium">Active</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-surface">
                <div className="flex items-center gap-3">
                  <Database className="h-5 w-5 text-green-400" />
                  <span className="text-foreground">Database Encryption</span>
                </div>
                <span className="text-green-400 text-sm font-medium">Enabled</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-surface">
                <div className="flex items-center gap-3">
                  {settings.two_factor_required ? (
                    <CheckCircle className="h-5 w-5 text-green-400" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-amber-400" />
                  )}
                  <span className="text-foreground">2FA Enforcement</span>
                </div>
                <span className={`text-sm font-medium ${settings.two_factor_required ? 'text-green-400' : 'text-amber-400'}`}>
                  {settings.two_factor_required ? 'Required' : 'Optional'}
                </span>
              </div>
            </div>
          </div>

          {/* Recent Events */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Activity className="h-5 w-5 text-purple-400" />
              Recent Security Events
            </h3>
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {events.length === 0 ? (
                <div className="text-center py-8 text-foreground-muted">
                  <Shield className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No security events recorded</p>
                </div>
              ) : (
                events.slice(0, 8).map(event => (
                  <div key={event.id} className="flex items-start gap-3 p-3 rounded-lg bg-surface">
                    {getEventIcon(event.type)}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground truncate">{event.description}</p>
                      <p className="text-xs text-foreground-muted">{event.user_email || event.ip_address}</p>
                    </div>
                    <span className="text-xs text-foreground-muted whitespace-nowrap">{formatTime(event.created_at)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          {/* Password Policy */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Key className="h-5 w-5 text-blue-400" />
              Password Policy
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm text-foreground-muted mb-1">Minimum Length</label>
                <input
                  type="number"
                  min="6"
                  max="32"
                  value={settings.password_min_length}
                  onChange={(e) => setSettings({ ...settings, password_min_length: parseInt(e.target.value) || 8 })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.password_require_uppercase}
                    onChange={(e) => setSettings({ ...settings, password_require_uppercase: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span className="text-sm text-foreground">Require uppercase letters</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.password_require_numbers}
                    onChange={(e) => setSettings({ ...settings, password_require_numbers: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span className="text-sm text-foreground">Require numbers</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.password_require_symbols}
                    onChange={(e) => setSettings({ ...settings, password_require_symbols: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span className="text-sm text-foreground">Require special characters</span>
                </label>
              </div>
            </div>
            <div className="mt-4 p-3 rounded-lg bg-surface">
              <p className="text-sm text-foreground-muted flex items-center gap-2">
                <Eye className="h-4 w-4" />
                Password preview: <code className="text-foreground">
                  {showPassword ? `${'A'.repeat(settings.password_require_uppercase ? 1 : 0)}${'a'.repeat(Math.max(1, settings.password_min_length - 3))}${'1'.repeat(settings.password_require_numbers ? 1 : 0)}${'@'.repeat(settings.password_require_symbols ? 1 : 0)}` : '••••••••'}
                </code>
                <button onClick={() => setShowPassword(!showPassword)} className="ml-2">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </p>
            </div>
          </div>

          {/* Session & Login */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5 text-green-400" />
              Session & Login Security
            </h3>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="block text-sm text-foreground-muted mb-1">Session Timeout (minutes)</label>
                <input
                  type="number"
                  min="5"
                  max="1440"
                  value={settings.session_timeout_minutes}
                  onChange={(e) => setSettings({ ...settings, session_timeout_minutes: parseInt(e.target.value) || 60 })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm text-foreground-muted mb-1">Max Login Attempts</label>
                <input
                  type="number"
                  min="3"
                  max="10"
                  value={settings.max_login_attempts}
                  onChange={(e) => setSettings({ ...settings, max_login_attempts: parseInt(e.target.value) || 5 })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm text-foreground-muted mb-1">Lockout Duration (minutes)</label>
                <input
                  type="number"
                  min="5"
                  max="60"
                  value={settings.lockout_duration_minutes}
                  onChange={(e) => setSettings({ ...settings, lockout_duration_minutes: parseInt(e.target.value) || 15 })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.two_factor_required}
                  onChange={(e) => setSettings({ ...settings, two_factor_required: e.target.checked })}
                  className="rounded border-border"
                />
                <span className="text-sm text-foreground">Require 2FA for all users</span>
                <span className="text-xs text-amber-400">(Recommended)</span>
              </label>
            </div>
          </div>

          {/* Rate Limiting */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-400" />
              Rate Limiting
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm text-foreground-muted mb-1">Max Requests</label>
                <input
                  type="number"
                  min="10"
                  max="1000"
                  value={settings.rate_limit_requests}
                  onChange={(e) => setSettings({ ...settings, rate_limit_requests: parseInt(e.target.value) || 100 })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm text-foreground-muted mb-1">Time Window (seconds)</label>
                <input
                  type="number"
                  min="10"
                  max="300"
                  value={settings.rate_limit_window_seconds}
                  onChange={(e) => setSettings({ ...settings, rate_limit_window_seconds: parseInt(e.target.value) || 60 })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
            <p className="mt-3 text-sm text-foreground-muted">
              Users can make up to {settings.rate_limit_requests} requests per {settings.rate_limit_window_seconds} seconds
            </p>
          </div>

          {/* IP Whitelist */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Globe className="h-5 w-5 text-purple-400" />
              IP Whitelist
            </h3>
            <label className="flex items-center gap-2 cursor-pointer mb-4">
              <input
                type="checkbox"
                checked={settings.ip_whitelist_enabled}
                onChange={(e) => setSettings({ ...settings, ip_whitelist_enabled: e.target.checked })}
                className="rounded border-border"
              />
              <span className="text-sm text-foreground">Enable IP whitelist (admin access only)</span>
            </label>
            {settings.ip_whitelist_enabled && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter IP address (e.g., 192.168.1.1)"
                    value={newIP}
                    onChange={(e) => setNewIP(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button onClick={addIP} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {settings.ip_whitelist.map(ip => (
                    <span key={ip} className="flex items-center gap-1 px-3 py-1 rounded-full bg-surface text-sm text-foreground">
                      {ip}
                      <button onClick={() => removeIP(ip)} className="ml-1 text-foreground-muted hover:text-red-400">
                        <XCircle className="h-4 w-4" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              onClick={saveSettings}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>
      )}

      {/* Events Tab */}
      {activeTab === 'events' && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-card-hover border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">User</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">IP Address</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Description</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {events.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-foreground-muted">
                      <Shield className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No security events found</p>
                    </td>
                  </tr>
                ) : (
                  events.map((event) => (
                    <tr key={event.id} className="hover:bg-card-hover transition-colors">
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${getEventBadgeColor(event.type)}`}>
                          {getEventIcon(event.type)}
                          {event.type.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-foreground">{event.user_email || '-'}</td>
                      <td className="px-4 py-3 text-sm text-foreground-muted font-mono">{event.ip_address}</td>
                      <td className="px-4 py-3 text-sm text-foreground-muted max-w-xs truncate">{event.description}</td>
                      <td className="px-4 py-3 text-sm text-foreground-muted whitespace-nowrap">
                        {new Date(event.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
