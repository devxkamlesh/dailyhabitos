'use client'

import { useEffect, useState, useCallback } from 'react'
import { CreditCard, Search, Crown, ChevronLeft, ChevronRight, Users, TrendingUp, Zap, RefreshCw, MoreVertical, X, Ban, Play, Calendar, Edit2 } from 'lucide-react'

interface Subscription {
  id: string
  user_id: string
  user_email: string
  plan_key: string
  status: 'active' | 'cancelled' | 'expired' | 'trial'
  started_at: string
  expires_at: string | null
  cancelled_at: string | null
}

interface Stats {
  total: number
  active: number
  pro: number
  premium: number
}

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, active: 0, pro: 0, premium: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [actionMenu, setActionMenu] = useState<string | null>(null)
  const [editModal, setEditModal] = useState<Subscription | null>(null)
  const [saving, setSaving] = useState(false)

  const [editForm, setEditForm] = useState({
    plan_key: '',
    status: '',
    extend_days: '',
  })

  const fetchSubscriptions = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        ...(search && { search }),
        ...(planFilter && { plan: planFilter }),
        ...(statusFilter && { status: statusFilter }),
      })
      const res = await fetch(`/api/admin/subscriptions?${params}`)
      const data = await res.json()
      if (data.success) {
        setSubscriptions(data.data || [])
        setStats(data.stats || { total: 0, active: 0, pro: 0, premium: 0 })
        setHasMore(data.pagination?.hasMore || false)
      }
    } catch (error) {
      console.error('Failed to fetch subscriptions:', error)
    } finally {
      setLoading(false)
    }
  }, [page, search, planFilter, statusFilter])

  useEffect(() => {
    fetchSubscriptions()
  }, [fetchSubscriptions])

  const cancelSubscription = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this subscription?')) return
    try {
      const res = await fetch(`/api/admin/subscriptions/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        fetchSubscriptions()
      } else {
        alert(data.error || 'Failed to cancel subscription')
      }
    } catch (error) {
      console.error('Failed to cancel:', error)
      alert('Failed to cancel subscription')
    }
    setActionMenu(null)
  }

  const reactivateSubscription = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/subscriptions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'active' }),
      })
      const data = await res.json()
      if (data.success) {
        fetchSubscriptions()
      } else {
        alert(data.error || 'Failed to reactivate')
      }
    } catch (error) {
      console.error('Failed to reactivate:', error)
    }
    setActionMenu(null)
  }

  const openEditModal = (sub: Subscription) => {
    setEditModal(sub)
    setEditForm({
      plan_key: sub.plan_key,
      status: sub.status,
      extend_days: '',
    })
    setActionMenu(null)
  }

  const saveEdit = async () => {
    if (!editModal) return
    setSaving(true)
    try {
      const updates: Record<string, unknown> = {}
      if (editForm.plan_key !== editModal.plan_key) updates.plan_key = editForm.plan_key
      if (editForm.status !== editModal.status) updates.status = editForm.status
      if (editForm.extend_days) updates.extend_days = parseInt(editForm.extend_days)

      const res = await fetch(`/api/admin/subscriptions/${editModal.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })
      const data = await res.json()
      if (data.success) {
        fetchSubscriptions()
        setEditModal(null)
      } else {
        alert(data.error || 'Failed to update')
      }
    } catch (error) {
      console.error('Failed to update:', error)
    } finally {
      setSaving(false)
    }
  }

  const getPlanColor = (plan: string) => {
    const colors: Record<string, string> = {
      free: 'text-gray-400 bg-gray-500/20',
      pro: 'text-blue-400 bg-blue-500/20',
      premium: 'text-amber-400 bg-amber-500/20',
    }
    return colors[plan] || colors.free
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      active: 'text-green-400 bg-green-500/20',
      cancelled: 'text-red-400 bg-red-500/20',
      expired: 'text-gray-400 bg-gray-500/20',
      trial: 'text-purple-400 bg-purple-500/20',
    }
    return colors[status] || colors.active
  }

  const isExpiringSoon = (expiresAt: string | null) => {
    if (!expiresAt) return false
    const daysUntilExpiry = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    return daysUntilExpiry > 0 && daysUntilExpiry <= 7
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Subscriptions</h1>
          <p className="text-foreground-muted">Manage user subscriptions and plans</p>
        </div>
        <button
          onClick={fetchSubscriptions}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 border border-border text-foreground rounded-lg hover:bg-card transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/20">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.total}</p>
              <p className="text-xs text-foreground-muted">Total Subscriptions</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/20">
              <TrendingUp className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-green-400">{stats.active}</p>
              <p className="text-xs text-foreground-muted">Active</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <Zap className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-400">{stats.pro}</p>
              <p className="text-xs text-foreground-muted">Pro Users</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20">
              <Crown className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-400">{stats.premium}</p>
              <p className="text-xs text-foreground-muted">Premium Users</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            placeholder="Search by email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <select
          value={planFilter}
          onChange={(e) => { setPlanFilter(e.target.value); setPage(1) }}
          className="px-4 py-2 rounded-lg border border-border bg-card text-foreground"
        >
          <option value="">All Plans</option>
          <option value="pro">Pro</option>
          <option value="premium">Premium</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
          className="px-4 py-2 rounded-lg border border-border bg-card text-foreground"
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="cancelled">Cancelled</option>
          <option value="expired">Expired</option>
          <option value="trial">Trial</option>
        </select>
      </div>

      {/* Edit Modal */}
      {editModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Edit Subscription</h2>
              <button onClick={() => setEditModal(null)} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mb-4 p-3 rounded-lg bg-surface border border-border">
              <p className="text-sm text-foreground-muted">User</p>
              <p className="font-medium text-foreground">{editModal.user_email}</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Plan</label>
                <select
                  value={editForm.plan_key}
                  onChange={(e) => setEditForm({ ...editForm, plan_key: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                >
                  <option value="pro">Pro</option>
                  <option value="premium">Premium</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                >
                  <option value="active">Active</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="expired">Expired</option>
                  <option value="trial">Trial</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Extend by (days)</label>
                <input
                  type="number"
                  value={editForm.extend_days}
                  onChange={(e) => setEditForm({ ...editForm, extend_days: e.target.value })}
                  placeholder="e.g. 30"
                  min="0"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
                <p className="text-xs text-foreground-muted mt-1">
                  Current expiry: {editModal.expires_at ? new Date(editModal.expires_at).toLocaleDateString() : 'Never'}
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button onClick={() => setEditModal(null)} className="px-4 py-2 text-foreground-muted hover:text-foreground">
                  Cancel
                </button>
                <button
                  onClick={saveEdit}
                  disabled={saving}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-card-hover border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Plan</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Started</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Expires</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-foreground-muted uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-3"><div className="h-5 w-48 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-5 w-16 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-5 w-16 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-5 w-24 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-5 w-24 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-5 w-8 bg-card-hover rounded ml-auto" /></td>
                  </tr>
                ))
              ) : subscriptions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <CreditCard className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
                    <p className="text-foreground-muted">No subscriptions found</p>
                  </td>
                </tr>
              ) : (
                subscriptions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-card-hover transition-colors">
                    <td className="px-4 py-3">
                      <p className="text-foreground font-medium">{sub.user_email}</p>
                      <p className="text-xs text-foreground-muted">{sub.user_id.slice(0, 8)}...</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${getPlanColor(sub.plan_key)}`}>
                        {sub.plan_key === 'premium' && <Crown className="h-3 w-3" />}
                        {sub.plan_key === 'pro' && <Zap className="h-3 w-3" />}
                        {sub.plan_key}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(sub.status)}`}>
                        {sub.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground-muted">
                      {new Date(sub.started_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      {sub.expires_at ? (
                        <div className="flex items-center gap-2">
                          <span className={`text-sm ${isExpiringSoon(sub.expires_at) ? 'text-amber-400 font-medium' : 'text-foreground-muted'}`}>
                            {new Date(sub.expires_at).toLocaleDateString()}
                          </span>
                          {isExpiringSoon(sub.expires_at) && (
                            <span className="px-1.5 py-0.5 text-xs rounded bg-amber-500/20 text-amber-400">Soon</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-foreground-muted">Never</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative flex justify-end">
                        <button
                          onClick={() => setActionMenu(actionMenu === sub.id ? null : sub.id)}
                          className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-surface transition-colors"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                        {actionMenu === sub.id && (
                          <>
                            <div className="fixed inset-0 z-10" onClick={() => setActionMenu(null)} />
                            <div className="absolute right-0 top-full mt-1 z-20 w-48 rounded-lg border border-border bg-card shadow-lg py-1">
                              <button
                                onClick={() => openEditModal(sub)}
                                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-surface"
                              >
                                <Edit2 className="h-4 w-4" />
                                Edit Subscription
                              </button>
                              <button
                                onClick={() => openEditModal(sub)}
                                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-surface"
                              >
                                <Calendar className="h-4 w-4" />
                                Extend Duration
                              </button>
                              {sub.status === 'active' ? (
                                <button
                                  onClick={() => cancelSubscription(sub.id)}
                                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10"
                                >
                                  <Ban className="h-4 w-4" />
                                  Cancel Subscription
                                </button>
                              ) : (
                                <button
                                  onClick={() => reactivateSubscription(sub.id)}
                                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-green-400 hover:bg-green-500/10"
                                >
                                  <Play className="h-4 w-4" />
                                  Reactivate
                                </button>
                              )}
                            </div>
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
        {(page > 1 || hasMore) && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="flex items-center gap-1 px-3 py-1.5 text-sm text-foreground-muted hover:text-foreground disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <span className="text-sm text-foreground-muted">Page {page}</span>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={!hasMore}
              className="flex items-center gap-1 px-3 py-1.5 text-sm text-foreground-muted hover:text-foreground disabled:opacity-50"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
