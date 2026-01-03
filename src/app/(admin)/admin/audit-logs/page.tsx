'use client'

import { useEffect, useState, useCallback } from 'react'
import { 
  FileText, Search, ChevronLeft, ChevronRight, User, Settings, Shield, 
  Ban, Gift, Award, Calendar, Download, Filter, X, Clock, Database,
  CreditCard, Bell, Trash2, Edit, Plus, Eye, RefreshCw
} from 'lucide-react'

interface AuditLog {
  id: string
  admin_id: string
  admin_email: string
  action: string
  target_type: string
  target_id: string | null
  details: Record<string, unknown> | null
  ip_address: string | null
  created_at: string
}

interface PaginatedLogs {
  data: AuditLog[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

interface FilterState {
  action: string
  targetType: string
  startDate: string
  endDate: string
}

const ACTIONS = [
  { value: '', label: 'All Actions' },
  { value: 'ban_user', label: 'Ban User' },
  { value: 'unban_user', label: 'Unban User' },
  { value: 'update_plan', label: 'Update Plan' },
  { value: 'grant_rewards', label: 'Grant Rewards' },
  { value: 'create_badge', label: 'Create Badge' },
  { value: 'update_badge', label: 'Update Badge' },
  { value: 'delete_badge', label: 'Delete Badge' },
  { value: 'award_badge', label: 'Award Badge' },
  { value: 'update_setting', label: 'Update Setting' },
  { value: 'update_security_settings', label: 'Security Settings' },
  { value: 'admin_auth_attempt', label: 'Admin Auth' },
  { value: 'create_announcement', label: 'Create Announcement' },
  { value: 'delete_user', label: 'Delete User' },
]

const TARGET_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'user', label: 'User' },
  { value: 'badge', label: 'Badge' },
  { value: 'setting', label: 'Setting' },
  { value: 'system_setting', label: 'System Setting' },
  { value: 'subscription', label: 'Subscription' },
  { value: 'announcement', label: 'Announcement' },
  { value: 'admin_session', label: 'Admin Session' },
]

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<PaginatedLogs | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [expandedLog, setExpandedLog] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<FilterState>({
    action: '',
    targetType: '',
    startDate: '',
    endDate: '',
  })

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: '50',
      })
      if (filters.action) params.set('action', filters.action)
      if (filters.targetType) params.set('targetType', filters.targetType)
      if (filters.startDate) params.set('startDate', filters.startDate)
      if (filters.endDate) params.set('endDate', filters.endDate)

      const res = await fetch(`/api/admin/audit-logs?${params}`)
      const data = await res.json()
      if (data.success) setLogs(data.data)
    } catch (error) {
      console.error('Failed to fetch audit logs:', error)
    } finally {
      setLoading(false)
    }
  }, [page, filters])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const clearFilters = () => {
    setFilters({ action: '', targetType: '', startDate: '', endDate: '' })
    setPage(1)
  }

  const hasActiveFilters = filters.action || filters.targetType || filters.startDate || filters.endDate

  const exportLogs = () => {
    if (!logs?.data) return
    const csv = [
      ['Date', 'Admin', 'Action', 'Target Type', 'Target ID', 'IP Address'].join(','),
      ...logs.data.map(log => [
        new Date(log.created_at).toISOString(),
        log.admin_email,
        log.action,
        log.target_type,
        log.target_id || '',
        log.ip_address || '',
      ].join(','))
    ].join('\n')
    
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  const getActionIcon = (action: string) => {
    if (action.includes('ban')) return Ban
    if (action.includes('user') || action.includes('auth')) return User
    if (action.includes('setting')) return Settings
    if (action.includes('badge') || action.includes('award')) return Award
    if (action.includes('reward') || action.includes('grant')) return Gift
    if (action.includes('admin') || action.includes('security')) return Shield
    if (action.includes('subscription') || action.includes('plan')) return CreditCard
    if (action.includes('notification') || action.includes('announcement')) return Bell
    if (action.includes('delete')) return Trash2
    if (action.includes('update') || action.includes('edit')) return Edit
    if (action.includes('create')) return Plus
    return FileText
  }

  const getActionColor = (action: string) => {
    if (action.includes('ban')) return 'text-red-400 bg-red-500/20'
    if (action.includes('unban')) return 'text-green-400 bg-green-500/20'
    if (action.includes('create')) return 'text-blue-400 bg-blue-500/20'
    if (action.includes('update') || action.includes('edit')) return 'text-amber-400 bg-amber-500/20'
    if (action.includes('delete')) return 'text-red-400 bg-red-500/20'
    if (action.includes('grant') || action.includes('award')) return 'text-purple-400 bg-purple-500/20'
    if (action.includes('security')) return 'text-cyan-400 bg-cyan-500/20'
    if (action.includes('auth')) return 'text-green-400 bg-green-500/20'
    return 'text-gray-400 bg-gray-500/20'
  }

  const formatAction = (action: string) => {
    return action.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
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
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}d ago`
    return d.toLocaleDateString()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <FileText className="h-7 w-7 text-primary" />
            Audit Logs
          </h1>
          <p className="text-foreground-muted mt-1">Track all admin actions and system changes</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-foreground-muted">
            {logs?.total || 0} total entries
          </span>
          <button
            onClick={exportLogs}
            className="flex items-center gap-2 px-3 py-2 border border-border rounded-lg hover:bg-card-hover transition-colors"
          >
            <Download className="h-4 w-4" />
            Export
          </button>
          <button
            onClick={fetchLogs}
            className="flex items-center gap-2 px-3 py-2 border border-border rounded-lg hover:bg-card-hover transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="flex flex-wrap gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
            <input
              type="text"
              placeholder="Search by admin email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
              hasActiveFilters ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-card-hover'
            }`}
          >
            <Filter className="h-4 w-4" />
            Filters
            {hasActiveFilters && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary text-white rounded-full">
                {[filters.action, filters.targetType, filters.startDate, filters.endDate].filter(Boolean).length}
              </span>
            )}
          </button>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-foreground">Filter Logs</h3>
              {hasActiveFilters && (
                <button onClick={clearFilters} className="text-sm text-primary hover:underline flex items-center gap-1">
                  <X className="h-3 w-3" /> Clear all
                </button>
              )}
            </div>
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <label className="block text-sm text-foreground-muted mb-1">Action</label>
                <select
                  value={filters.action}
                  onChange={(e) => { setFilters({ ...filters, action: e.target.value }); setPage(1) }}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {ACTIONS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-foreground-muted mb-1">Target Type</label>
                <select
                  value={filters.targetType}
                  onChange={(e) => { setFilters({ ...filters, targetType: e.target.value }); setPage(1) }}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {TARGET_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-foreground-muted mb-1">Start Date</label>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => { setFilters({ ...filters, startDate: e.target.value }); setPage(1) }}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm text-foreground-muted mb-1">End Date</label>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => { setFilters({ ...filters, endDate: e.target.value }); setPage(1) }}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Logs List */}
      <div className="space-y-2">
        {loading ? (
          [...Array(10)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-4 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 bg-card-hover rounded-lg" />
                <div className="flex-1">
                  <div className="h-5 w-48 bg-card-hover rounded mb-2" />
                  <div className="h-4 w-32 bg-card-hover rounded" />
                </div>
                <div className="h-4 w-24 bg-card-hover rounded" />
              </div>
            </div>
          ))
        ) : logs?.data.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-12 text-center">
            <FileText className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
            <p className="text-foreground-muted">No audit logs found</p>
            {hasActiveFilters && (
              <button onClick={clearFilters} className="mt-2 text-primary hover:underline">
                Clear filters
              </button>
            )}
          </div>
        ) : (
          logs?.data
            .filter(log => !search || log.admin_email.toLowerCase().includes(search.toLowerCase()))
            .map((log) => {
              const Icon = getActionIcon(log.action)
              const colorClass = getActionColor(log.action)
              const isExpanded = expandedLog === log.id

              return (
                <div key={log.id} className="rounded-xl border border-border bg-card overflow-hidden">
                  <button
                    onClick={() => setExpandedLog(isExpanded ? null : log.id)}
                    className="w-full p-4 flex items-center gap-4 hover:bg-card-hover transition-colors text-left"
                  >
                    <div className={`p-2.5 rounded-lg ${colorClass}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-foreground">{formatAction(log.action)}</span>
                        <span className="px-2 py-0.5 rounded-full bg-surface text-xs text-foreground-muted">
                          {log.target_type}
                        </span>
                      </div>
                      <p className="text-sm text-foreground-muted truncate mt-0.5">
                        by {log.admin_email}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm text-foreground-muted flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTime(log.created_at)}
                      </p>
                      <p className="text-xs text-foreground-muted">
                        {new Date(log.created_at).toLocaleTimeString()}
                      </p>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 border-t border-border pt-4 bg-card-hover/50">
                      <div className="grid gap-3 text-sm">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <span className="text-foreground-muted block mb-1">Admin ID</span>
                            <code className="text-foreground text-xs bg-surface px-2 py-1 rounded">{log.admin_id}</code>
                          </div>
                          {log.target_id && (
                            <div>
                              <span className="text-foreground-muted block mb-1">Target ID</span>
                              <code className="text-foreground text-xs bg-surface px-2 py-1 rounded">{log.target_id}</code>
                            </div>
                          )}
                        </div>
                        {log.ip_address && (
                          <div>
                            <span className="text-foreground-muted block mb-1">IP Address</span>
                            <code className="text-foreground text-xs bg-surface px-2 py-1 rounded">{log.ip_address}</code>
                          </div>
                        )}
                        <div>
                          <span className="text-foreground-muted block mb-1">Timestamp</span>
                          <code className="text-foreground text-xs bg-surface px-2 py-1 rounded">
                            {new Date(log.created_at).toISOString()}
                          </code>
                        </div>
                        {log.details && Object.keys(log.details).length > 0 && (
                          <div>
                            <span className="text-foreground-muted block mb-2">Details</span>
                            <pre className="p-3 rounded-lg bg-background text-xs text-foreground overflow-x-auto max-h-48">
                              {JSON.stringify(log.details, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })
        )}
      </div>

      {/* Pagination */}
      {logs && logs.totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <p className="text-sm text-foreground-muted">
            Showing {((page - 1) * 50) + 1} to {Math.min(page * 50, logs.total)} of {logs.total} entries
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(1)}
              disabled={page === 1}
              className="px-3 py-1.5 text-sm rounded-lg border border-border hover:bg-card-hover disabled:opacity-50 disabled:cursor-not-allowed"
            >
              First
            </button>
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 rounded-lg border border-border hover:bg-card-hover disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, logs.totalPages) }, (_, i) => {
                let pageNum: number
                if (logs.totalPages <= 5) {
                  pageNum = i + 1
                } else if (page <= 3) {
                  pageNum = i + 1
                } else if (page >= logs.totalPages - 2) {
                  pageNum = logs.totalPages - 4 + i
                } else {
                  pageNum = page - 2 + i
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-8 h-8 text-sm rounded-lg transition-colors ${
                      page === pageNum
                        ? 'bg-primary text-white'
                        : 'hover:bg-card-hover text-foreground-muted'
                    }`}
                  >
                    {pageNum}
                  </button>
                )
              })}
            </div>
            <button
              onClick={() => setPage(p => Math.min(logs.totalPages, p + 1))}
              disabled={page === logs.totalPages}
              className="p-2 rounded-lg border border-border hover:bg-card-hover disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => setPage(logs.totalPages)}
              disabled={page === logs.totalPages}
              className="px-3 py-1.5 text-sm rounded-lg border border-border hover:bg-card-hover disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Last
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
