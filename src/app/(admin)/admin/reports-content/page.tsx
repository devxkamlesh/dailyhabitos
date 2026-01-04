'use client'

import { useEffect, useState, useCallback } from 'react'
import { AlertTriangle, Search, RefreshCw, ChevronLeft, ChevronRight, Eye, CheckCircle, XCircle, Clock } from 'lucide-react'

interface ContentReport {
  id: string
  reporter_id: string
  reporter_name: string
  reported_user_id: string
  reported_user_name: string
  content_type: 'habit' | 'profile' | 'comment' | 'message'
  content_id: string
  reason: string
  description: string
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed'
  created_at: string
  reviewed_at: string | null
  reviewed_by: string | null
}

export default function ContentReportsPage() {
  const [reports, setReports] = useState<ContentReport[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedReport, setSelectedReport] = useState<ContentReport | null>(null)

  const fetchReports = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: '20',
        ...(search && { search }),
        ...(statusFilter && { status: statusFilter }),
        ...(typeFilter && { type: typeFilter }),
      })
      const res = await fetch(`/api/admin/content-reports?${params}`)
      const data = await res.json()
      if (data.success) {
        setReports(data.data.reports || [])
        setTotalPages(data.data.totalPages || 1)
      }
    } catch (error) {
      console.error('Failed to fetch reports:', error)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, typeFilter])

  useEffect(() => {
    fetchReports()
  }, [fetchReports])

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-amber-500/20 text-amber-400',
      reviewed: 'bg-blue-500/20 text-blue-400',
      resolved: 'bg-green-500/20 text-green-400',
      dismissed: 'bg-gray-500/20 text-gray-400',
    }
    return styles[status] || styles.pending
  }

  const getTypeBadge = (type: string) => {
    const styles: Record<string, string> = {
      habit: 'bg-purple-500/20 text-purple-400',
      profile: 'bg-blue-500/20 text-blue-400',
      comment: 'bg-green-500/20 text-green-400',
      message: 'bg-amber-500/20 text-amber-400',
    }
    return styles[type] || 'bg-gray-500/20 text-gray-400'
  }

  const stats = {
    total: reports.length,
    pending: reports.filter(r => r.status === 'pending').length,
    resolved: reports.filter(r => r.status === 'resolved').length,
    dismissed: reports.filter(r => r.status === 'dismissed').length,
  }

  const handleAction = async (reportId: string, action: 'resolve' | 'dismiss') => {
    try {
      await fetch(`/api/admin/content-reports/${reportId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: action === 'resolve' ? 'resolved' : 'dismissed' }),
      })
      fetchReports()
      setSelectedReport(null)
    } catch (error) {
      console.error('Failed to update report:', error)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Content Reports</h1>
          <p className="text-foreground-muted">Review and moderate reported content</p>
        </div>
        <button
          onClick={fetchReports}
          className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-card-hover transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Total Reports</p>
          <p className="text-2xl font-bold text-foreground">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Pending Review</p>
          <p className="text-2xl font-bold text-amber-400">{stats.pending}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Resolved</p>
          <p className="text-2xl font-bold text-green-400">{stats.resolved}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Dismissed</p>
          <p className="text-2xl font-bold text-gray-400">{stats.dismissed}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            placeholder="Search reports..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
          className="px-4 py-2 rounded-lg border border-border bg-card text-foreground"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="reviewed">Reviewed</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </select>
        <select
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}
          className="px-4 py-2 rounded-lg border border-border bg-card text-foreground"
        >
          <option value="">All Types</option>
          <option value="habit">Habit</option>
          <option value="profile">Profile</option>
          <option value="comment">Comment</option>
          <option value="message">Message</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-card-hover border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Reporter</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Reported User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Type</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Reason</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                [...Array(10)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-3"><div className="h-4 w-24 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-24 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-16 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-32 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-16 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-20 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-24 bg-card-hover rounded" /></td>
                  </tr>
                ))
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <AlertTriangle className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
                    <p className="text-foreground-muted">No content reports found</p>
                  </td>
                </tr>
              ) : (
                reports.map((report) => (
                  <tr key={report.id} className="hover:bg-card-hover transition-colors">
                    <td className="px-4 py-3 text-foreground">{report.reporter_name}</td>
                    <td className="px-4 py-3 text-foreground">{report.reported_user_name}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${getTypeBadge(report.content_type)}`}>
                        {report.content_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-foreground-muted max-w-[200px] truncate">{report.reason}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${getStatusBadge(report.status)}`}>
                        {report.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground-muted">
                      {new Date(report.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedReport(report)}
                          className="p-1 hover:bg-card-hover rounded"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4 text-foreground-muted" />
                        </button>
                        {report.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleAction(report.id, 'resolve')}
                              className="p-1 hover:bg-green-500/20 rounded"
                              title="Resolve"
                            >
                              <CheckCircle className="h-4 w-4 text-green-400" />
                            </button>
                            <button
                              onClick={() => handleAction(report.id, 'dismiss')}
                              className="p-1 hover:bg-red-500/20 rounded"
                              title="Dismiss"
                            >
                              <XCircle className="h-4 w-4 text-red-400" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-sm text-foreground-muted">Page {page} of {totalPages}</p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg border border-border hover:bg-card-hover disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-lg border border-border hover:bg-card-hover disabled:opacity-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card border border-border rounded-xl p-6 max-w-lg w-full mx-4">
            <h3 className="text-lg font-semibold text-foreground mb-4">Report Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-foreground-muted">Reporter:</span>
                <span className="text-foreground">{selectedReport.reporter_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-foreground-muted">Reported User:</span>
                <span className="text-foreground">{selectedReport.reported_user_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-foreground-muted">Content Type:</span>
                <span className={`px-2 py-0.5 rounded text-xs ${getTypeBadge(selectedReport.content_type)}`}>
                  {selectedReport.content_type}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-foreground-muted">Reason:</span>
                <span className="text-foreground">{selectedReport.reason}</span>
              </div>
              <div>
                <span className="text-foreground-muted">Description:</span>
                <p className="text-foreground mt-1 p-2 bg-card-hover rounded">{selectedReport.description}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setSelectedReport(null)}
                className="px-4 py-2 border border-border rounded-lg hover:bg-card-hover"
              >
                Close
              </button>
              {selectedReport.status === 'pending' && (
                <>
                  <button
                    onClick={() => handleAction(selectedReport.id, 'dismiss')}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                  >
                    Dismiss
                  </button>
                  <button
                    onClick={() => handleAction(selectedReport.id, 'resolve')}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    Resolve
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
