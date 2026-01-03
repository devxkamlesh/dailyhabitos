'use client'

import { useEffect, useState, useCallback } from 'react'
import { Ban, Search, UserCheck, Eye, ChevronLeft, ChevronRight } from 'lucide-react'

interface BannedUser {
  id: string
  email: string
  full_name: string | null
  username: string | null
  ban_reason: string | null
  banned_at: string
  created_at: string
}

interface PaginatedUsers {
  data: BannedUser[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export default function BannedUsersPage() {
  const [users, setUsers] = useState<PaginatedUsers | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: '20',
        status: 'banned',
        ...(search && { search }),
      })
      const res = await fetch(`/api/admin/users?${params}`)
      const data = await res.json()
      if (data.success) setUsers(data.data)
    } catch (error) {
      console.error('Failed to fetch banned users:', error)
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const handleUnban = async (userId: string) => {
    if (!confirm('Are you sure you want to unban this user?')) return
    setActionLoading(userId)
    try {
      await fetch(`/api/admin/users/${userId}/unban`, { method: 'POST' })
      fetchUsers()
    } finally {
      setActionLoading(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Banned Users</h1>
          <p className="text-foreground-muted">Manage banned user accounts</p>
        </div>
        <div className="text-sm text-foreground-muted">
          Total: {users?.total || 0} banned
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
        <input
          type="text"
          placeholder="Search banned users..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Users Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-card-hover border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Ban Reason</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Banned At</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Joined</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-foreground-muted uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-3"><div className="h-10 w-48 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-6 w-32 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-6 w-24 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-6 w-24 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-6 w-16 bg-card-hover rounded ml-auto" /></td>
                  </tr>
                ))
              ) : users?.data.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center">
                    <Ban className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
                    <p className="text-foreground-muted">No banned users</p>
                  </td>
                </tr>
              ) : (
                users?.data.map((user) => (
                  <tr key={user.id} className="hover:bg-card-hover transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-red-500/20 flex items-center justify-center">
                          <Ban className="h-5 w-5 text-red-400" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{user.full_name || 'No name'}</p>
                          <p className="text-sm text-foreground-muted">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-foreground-muted max-w-xs truncate">
                        {user.ban_reason || 'No reason provided'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground-muted">
                      {user.banned_at ? new Date(user.banned_at).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground-muted">
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={`/admin/users/${user.id}`}
                          className="p-2 rounded-lg hover:bg-card-hover text-foreground-muted hover:text-foreground transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                        </a>
                        <button
                          onClick={() => handleUnban(user.id)}
                          disabled={actionLoading === user.id}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors disabled:opacity-50"
                        >
                          <UserCheck className="h-4 w-4" />
                          Unban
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
    </div>
  )
}
