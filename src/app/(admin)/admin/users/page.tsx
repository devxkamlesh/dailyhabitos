'use client'

import { useEffect, useState, useCallback } from 'react'
import { Search, MoreVertical, Ban, UserCheck, Eye, Gift, Crown, ChevronLeft, ChevronRight, Clock, X, AlertTriangle } from 'lucide-react'

interface User {
  id: string
  email: string
  display_name: string | null
  username: string | null
  avatar_url: string | null
  plan: 'free' | 'pro' | 'premium'
  is_banned: boolean
  ban_type: 'temp' | 'permanent' | null
  ban_reason: string | null
  banned_at: string | null
  banned_until: string | null
  created_at: string
  habits_count: number
}

interface PaginatedUsers {
  data: User[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

interface BanModalState {
  isOpen: boolean
  userId: string | null
  userName: string | null
}

export default function UsersPage() {
  const [users, setUsers] = useState<PaginatedUsers | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [page, setPage] = useState(1)
  const [selectedUser, setSelectedUser] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  
  // Ban modal state
  const [banModal, setBanModal] = useState<BanModalState>({ isOpen: false, userId: null, userName: null })
  const [banType, setBanType] = useState<'temp' | 'permanent'>('temp')
  const [banDuration, setBanDuration] = useState<number>(24)
  const [banReason, setBanReason] = useState('')

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: '20',
        ...(search && { search }),
        ...(planFilter && { plan: planFilter }),
        ...(statusFilter && { status: statusFilter }),
      })
      const res = await fetch(`/api/admin/users?${params}`)
      const data = await res.json()
      if (data.success) setUsers(data.data)
    } catch (error) {
      console.error('Failed to fetch users:', error)
    } finally {
      setLoading(false)
    }
  }, [page, search, planFilter, statusFilter])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])


  const openBanModal = (user: User) => {
    setBanModal({ isOpen: true, userId: user.id, userName: user.display_name || user.email })
    setBanType('temp')
    setBanDuration(24)
    setBanReason('')
    setSelectedUser(null)
  }

  const closeBanModal = () => {
    setBanModal({ isOpen: false, userId: null, userName: null })
    setBanType('temp')
    setBanDuration(24)
    setBanReason('')
  }

  const handleBan = async () => {
    if (!banModal.userId) return
    setActionLoading(banModal.userId)
    try {
      await fetch(`/api/admin/users/${banModal.userId}/ban`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ban_type: banType,
          reason: banReason,
          duration_hours: banType === 'temp' ? banDuration : null,
        }),
      })
      closeBanModal()
      fetchUsers()
    } finally {
      setActionLoading(null)
    }
  }

  const handleUnban = async (userId: string) => {
    setActionLoading(userId)
    setSelectedUser(null)
    try {
      await fetch(`/api/admin/users/${userId}/unban`, { method: 'POST' })
      fetchUsers()
    } finally {
      setActionLoading(null)
    }
  }

  const getPlanBadge = (plan: string) => {
    const styles = {
      free: 'bg-gray-500/20 text-gray-400',
      pro: 'bg-blue-500/20 text-blue-400',
      premium: 'bg-amber-500/20 text-amber-400',
    }
    return styles[plan as keyof typeof styles] || styles.free
  }

  const getBanBadge = (user: User) => {
    if (!user.is_banned) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400">
          <UserCheck className="h-3 w-3" /> Active
        </span>
      )
    }
    if (user.ban_type === 'temp') {
      return (
        <div className="flex flex-col gap-1">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-amber-500/20 text-amber-400">
            <Clock className="h-3 w-3" /> Temp Ban
          </span>
          {user.banned_until && (
            <span className="text-[10px] text-foreground-muted">
              Until {new Date(user.banned_until).toLocaleDateString()}
            </span>
          )}
        </div>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-400">
        <Ban className="h-3 w-3" /> Permanent
      </span>
    )
  }

  const formatTimeRemaining = (bannedUntil: string) => {
    const diff = new Date(bannedUntil).getTime() - Date.now()
    if (diff <= 0) return 'Expired'
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(hours / 24)
    if (days > 0) return `${days}d ${hours % 24}h remaining`
    return `${hours}h remaining`
  }


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Management</h1>
          <p className="text-foreground-muted">Manage all registered users</p>
        </div>
        <div className="text-sm text-foreground-muted">
          Total: {users?.total || 0} users
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            placeholder="Search by email, name, or username..."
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
          <option value="free">Free</option>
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
          <option value="banned">Banned</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-card-hover border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Plan</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Habits</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Joined</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-foreground-muted uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-3"><div className="h-10 w-48 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-6 w-16 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-6 w-16 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-6 w-8 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-6 w-24 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-6 w-8 bg-card-hover rounded ml-auto" /></td>
                  </tr>
                ))
              ) : users?.data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-foreground-muted">
                    No users found
                  </td>
                </tr>
              ) : (
                users?.data.map((user) => (
                  <tr key={user.id} className="hover:bg-card-hover transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={`https://api.dicebear.com/7.x/adventurer/svg?seed=${user.username || user.id}`}
                          alt="Avatar"
                          className="h-10 w-10 rounded-full bg-card-hover"
                        />
                        <div>
                          <p className="font-medium text-foreground">{user.display_name || 'No name'}</p>
                          <p className="text-sm text-foreground-muted">{user.email}</p>
                          {user.username && <p className="text-xs text-foreground-muted">@{user.username}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getPlanBadge(user.plan)}`}>
                        {user.plan === 'premium' && <Crown className="h-3 w-3" />}
                        {user.plan.charAt(0).toUpperCase() + user.plan.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3">{getBanBadge(user)}</td>
                    <td className="px-4 py-3 text-foreground">{user.habits_count}</td>
                    <td className="px-4 py-3 text-foreground-muted text-sm">
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2 relative">
                        <a
                          href={`/admin/users/${user.id}`}
                          className="p-2 rounded-lg hover:bg-card-hover text-foreground-muted hover:text-foreground transition-colors"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </a>
                        <button
                          onClick={() => setSelectedUser(selectedUser === user.id ? null : user.id)}
                          className="p-2 rounded-lg hover:bg-card-hover text-foreground-muted hover:text-foreground transition-colors"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                        {selectedUser === user.id && (
                          <div className="absolute right-0 top-10 w-52 rounded-lg border border-border bg-card shadow-lg z-10">
                            <div className="py-1">
                              <a 
                                href={`/admin/users/${user.id}`}
                                className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-card-hover"
                              >
                                <Eye className="h-4 w-4" /> View Details
                              </a>
                              <button className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-card-hover w-full text-left">
                                <Gift className="h-4 w-4" /> Grant Rewards
                              </button>
                              <button className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-card-hover w-full text-left">
                                <Crown className="h-4 w-4" /> Change Plan
                              </button>
                              <hr className="my-1 border-border" />
                              {user.is_banned ? (
                                <>
                                  {user.ban_reason && (
                                    <div className="px-4 py-2 text-xs text-foreground-muted">
                                      <span className="font-medium">Reason:</span> {user.ban_reason}
                                    </div>
                                  )}
                                  {user.ban_type === 'temp' && user.banned_until && (
                                    <div className="px-4 py-2 text-xs text-amber-400">
                                      {formatTimeRemaining(user.banned_until)}
                                    </div>
                                  )}
                                  <button
                                    onClick={() => handleUnban(user.id)}
                                    disabled={actionLoading === user.id}
                                    className="flex items-center gap-2 px-4 py-2 text-sm text-green-400 hover:bg-card-hover w-full text-left"
                                  >
                                    <UserCheck className="h-4 w-4" /> Unban User
                                  </button>
                                </>
                              ) : (
                                <button
                                  onClick={() => openBanModal(user)}
                                  disabled={actionLoading === user.id}
                                  className="flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-card-hover w-full text-left"
                                >
                                  <Ban className="h-4 w-4" /> Ban User
                                </button>
                              )}
                            </div>
                          </div>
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
        {users && users.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-sm text-foreground-muted">
              Showing {((page - 1) * 20) + 1} to {Math.min(page * 20, users.total)} of {users.total}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg border border-border hover:bg-card-hover disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-3 py-1 text-sm text-foreground">
                Page {page} of {users.totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(users.totalPages, p + 1))}
                disabled={page === users.totalPages}
                className="p-2 rounded-lg border border-border hover:bg-card-hover disabled:opacity-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Ban Modal */}
      {banModal.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card border border-border rounded-xl p-6 max-w-md w-full mx-4 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-400" />
                Ban User
              </h3>
              <button onClick={closeBanModal} className="p-1 hover:bg-card-hover rounded">
                <X className="h-5 w-5 text-foreground-muted" />
              </button>
            </div>
            
            <p className="text-foreground-muted mb-4">
              You are about to ban <span className="font-medium text-foreground">{banModal.userName}</span>
            </p>

            {/* Ban Type Selection */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-foreground mb-2">Ban Type</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setBanType('temp')}
                  className={`flex-1 py-2 px-4 rounded-lg border text-sm font-medium transition-colors ${
                    banType === 'temp'
                      ? 'border-amber-500 bg-amber-500/20 text-amber-400'
                      : 'border-border text-foreground-muted hover:bg-card-hover'
                  }`}
                >
                  <Clock className="h-4 w-4 inline mr-2" />
                  Temporary
                </button>
                <button
                  onClick={() => setBanType('permanent')}
                  className={`flex-1 py-2 px-4 rounded-lg border text-sm font-medium transition-colors ${
                    banType === 'permanent'
                      ? 'border-red-500 bg-red-500/20 text-red-400'
                      : 'border-border text-foreground-muted hover:bg-card-hover'
                  }`}
                >
                  <Ban className="h-4 w-4 inline mr-2" />
                  Permanent
                </button>
              </div>
            </div>

            {/* Duration (for temp ban) */}
            {banType === 'temp' && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-foreground mb-2">Duration</label>
                <select
                  value={banDuration}
                  onChange={(e) => setBanDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground"
                >
                  <option value={1}>1 hour</option>
                  <option value={6}>6 hours</option>
                  <option value={12}>12 hours</option>
                  <option value={24}>24 hours (1 day)</option>
                  <option value={72}>72 hours (3 days)</option>
                  <option value={168}>168 hours (1 week)</option>
                  <option value={720}>720 hours (30 days)</option>
                </select>
              </div>
            )}

            {/* Reason */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-foreground mb-2">Reason (optional)</label>
              <textarea
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder="Enter reason for ban..."
                rows={3}
                className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted resize-none"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={closeBanModal}
                className="flex-1 py-2 px-4 rounded-lg border border-border text-foreground hover:bg-card-hover transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleBan}
                disabled={actionLoading === banModal.userId}
                className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                  banType === 'permanent'
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-amber-600 text-white hover:bg-amber-700'
                } disabled:opacity-50`}
              >
                {actionLoading === banModal.userId ? 'Banning...' : `${banType === 'permanent' ? 'Permanently' : 'Temporarily'} Ban`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
