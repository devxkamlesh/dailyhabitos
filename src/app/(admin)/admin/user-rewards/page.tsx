'use client'

import { useEffect, useState, useCallback } from 'react'
import { Gift, Search, RefreshCw, ChevronLeft, ChevronRight, Coins, Gem, Star, TrendingUp, X, Plus, Minus, Users, Edit2 } from 'lucide-react'

interface UserReward {
  id: string
  user_id: string
  display_name: string
  username: string
  xp: number
  total_xp: number
  level: number
  coins: number
  gems: number
  current_streak: number
  longest_streak: number
  updated_at: string
}

interface Stats {
  totalUsers: number
  totalXP: number
  totalCoins: number
  totalGems: number
  avgLevel: number
}

export default function UserRewardsPage() {
  const [rewards, setRewards] = useState<UserReward[]>([])
  const [stats, setStats] = useState<Stats>({ totalUsers: 0, totalXP: 0, totalCoins: 0, totalGems: 0, avgLevel: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [sortBy, setSortBy] = useState('total_xp')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [editModal, setEditModal] = useState<UserReward | null>(null)
  const [saving, setSaving] = useState(false)
  const [editMode, setEditMode] = useState<'set' | 'add'>('add')
  const [editForm, setEditForm] = useState({ coins: '', gems: '', xp: '', reason: '' })

  const fetchRewards = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: '20',
        sortBy,
        sortOrder,
        ...(search && { search }),
      })
      const res = await fetch(`/api/admin/user-rewards?${params}`)
      const data = await res.json()
      if (data.success) {
        setRewards(data.data.rewards || [])
        setTotalPages(data.data.totalPages || 1)
        setStats(data.data.stats || { totalUsers: 0, totalXP: 0, totalCoins: 0, totalGems: 0, avgLevel: 0 })
      }
    } catch (error) {
      console.error('Failed to fetch rewards:', error)
    } finally {
      setLoading(false)
    }
  }, [page, search, sortBy, sortOrder])

  useEffect(() => {
    fetchRewards()
  }, [fetchRewards])

  const openEditModal = (reward: UserReward) => {
    setEditModal(reward)
    setEditForm({ coins: '', gems: '', xp: '', reason: '' })
    setEditMode('add')
  }

  const saveEdit = async () => {
    if (!editModal) return
    setSaving(true)
    try {
      const body: Record<string, unknown> = { user_id: editModal.user_id }
      
      if (editForm.reason) body.reason = editForm.reason

      if (editMode === 'set') {
        if (editForm.coins) body.coins = parseInt(editForm.coins)
        if (editForm.gems) body.gems = parseInt(editForm.gems)
        if (editForm.xp) body.xp = parseInt(editForm.xp)
      } else {
        if (editForm.coins) body.add_coins = parseInt(editForm.coins)
        if (editForm.gems) body.add_gems = parseInt(editForm.gems)
        if (editForm.xp) body.add_xp = parseInt(editForm.xp)
      }

      const res = await fetch('/api/admin/user-rewards', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (data.success) {
        fetchRewards()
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

  const quickAdd = async (userId: string, type: 'coins' | 'gems' | 'xp', amount: number) => {
    try {
      const body: Record<string, unknown> = { user_id: userId }
      if (type === 'coins') body.add_coins = amount
      if (type === 'gems') body.add_gems = amount
      if (type === 'xp') body.add_xp = amount
      body.reason = `Quick ${amount >= 0 ? 'add' : 'remove'} ${Math.abs(amount)} ${type}`

      const res = await fetch('/api/admin/user-rewards', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) fetchRewards()
    } catch (error) {
      console.error('Quick add failed:', error)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Rewards</h1>
          <p className="text-foreground-muted">Manage user XP, coins, gems, and levels</p>
        </div>
        <button
          onClick={fetchRewards}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 border border-border text-foreground rounded-lg hover:bg-card transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/20">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.totalUsers.toLocaleString()}</p>
              <p className="text-xs text-foreground-muted">Total Users</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/20">
              <Star className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-purple-400">{stats.totalXP.toLocaleString()}</p>
              <p className="text-xs text-foreground-muted">Total XP</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20">
              <Coins className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-400">{stats.totalCoins.toLocaleString()}</p>
              <p className="text-xs text-foreground-muted">Total Coins</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/20">
              <Gem className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-cyan-400">{stats.totalGems.toLocaleString()}</p>
              <p className="text-xs text-foreground-muted">Total Gems</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/20">
              <TrendingUp className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-green-400">{stats.avgLevel}</p>
              <p className="text-xs text-foreground-muted">Avg Level</p>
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
            placeholder="Search by username..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => { setSortBy(e.target.value); setPage(1) }}
          className="px-4 py-2 rounded-lg border border-border bg-card text-foreground"
        >
          <option value="total_xp">Sort by XP</option>
          <option value="level">Sort by Level</option>
          <option value="coins">Sort by Coins</option>
          <option value="gems">Sort by Gems</option>
          <option value="current_streak">Sort by Streak</option>
        </select>
        <select
          value={sortOrder}
          onChange={(e) => { setSortOrder(e.target.value as 'asc' | 'desc'); setPage(1) }}
          className="px-4 py-2 rounded-lg border border-border bg-card text-foreground"
        >
          <option value="desc">Highest First</option>
          <option value="asc">Lowest First</option>
        </select>
      </div>

      {/* Edit Modal */}
      {editModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Edit Rewards</h2>
              <button onClick={() => setEditModal(null)} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="mb-4 p-3 rounded-lg bg-surface border border-border">
              <p className="text-sm text-foreground-muted">User</p>
              <p className="font-medium text-foreground">{editModal.display_name}</p>
              <p className="text-xs text-foreground-muted">@{editModal.username}</p>
            </div>

            <div className="mb-4 grid grid-cols-3 gap-2 text-center text-sm">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Coins className="h-4 w-4 text-amber-400 mx-auto mb-1" />
                <p className="font-medium text-foreground">{editModal.coins.toLocaleString()}</p>
              </div>
              <div className="p-2 rounded-lg bg-cyan-500/10">
                <Gem className="h-4 w-4 text-cyan-400 mx-auto mb-1" />
                <p className="font-medium text-foreground">{editModal.gems.toLocaleString()}</p>
              </div>
              <div className="p-2 rounded-lg bg-purple-500/10">
                <Star className="h-4 w-4 text-purple-400 mx-auto mb-1" />
                <p className="font-medium text-foreground">{editModal.total_xp.toLocaleString()}</p>
              </div>
            </div>

            <div className="mb-4">
              <div className="flex rounded-lg border border-border overflow-hidden">
                <button
                  onClick={() => setEditMode('add')}
                  className={`flex-1 px-4 py-2 text-sm font-medium transition ${editMode === 'add' ? 'bg-primary text-white' : 'bg-card text-foreground-muted hover:text-foreground'}`}
                >
                  <Plus className="h-4 w-4 inline mr-1" />
                  Add/Remove
                </button>
                <button
                  onClick={() => setEditMode('set')}
                  className={`flex-1 px-4 py-2 text-sm font-medium transition ${editMode === 'set' ? 'bg-primary text-white' : 'bg-card text-foreground-muted hover:text-foreground'}`}
                >
                  Set Value
                </button>
              </div>
              <p className="text-xs text-foreground-muted mt-1">
                {editMode === 'add' ? 'Use negative numbers to remove' : 'Set exact values'}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  <Coins className="h-4 w-4 inline mr-1 text-amber-400" />
                  Coins {editMode === 'add' && '(+/-)'}
                </label>
                <input
                  type="number"
                  value={editForm.coins}
                  onChange={(e) => setEditForm({ ...editForm, coins: e.target.value })}
                  placeholder={editMode === 'add' ? 'e.g. 100 or -50' : 'e.g. 500'}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  <Gem className="h-4 w-4 inline mr-1 text-cyan-400" />
                  Gems {editMode === 'add' && '(+/-)'}
                </label>
                <input
                  type="number"
                  value={editForm.gems}
                  onChange={(e) => setEditForm({ ...editForm, gems: e.target.value })}
                  placeholder={editMode === 'add' ? 'e.g. 10 or -5' : 'e.g. 50'}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  <Star className="h-4 w-4 inline mr-1 text-purple-400" />
                  XP {editMode === 'add' && '(+/-)'}
                </label>
                <input
                  type="number"
                  value={editForm.xp}
                  onChange={(e) => setEditForm({ ...editForm, xp: e.target.value })}
                  placeholder={editMode === 'add' ? 'e.g. 500 or -100' : 'e.g. 5000'}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Reason (optional)</label>
                <input
                  type="text"
                  value={editForm.reason}
                  onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
                  placeholder="e.g. Bug fix compensation"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button onClick={() => setEditModal(null)} className="px-4 py-2 text-foreground-muted hover:text-foreground">
                  Cancel
                </button>
                <button
                  onClick={saveEdit}
                  disabled={saving || (!editForm.coins && !editForm.gems && !editForm.xp)}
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
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Level</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">XP</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Coins</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Gems</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Streak</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-foreground-muted uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                [...Array(10)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-3"><div className="h-10 w-32 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-6 w-16 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-20 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-16 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-12 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-12 bg-card-hover rounded" /></td>
                    <td className="px-4 py-3"><div className="h-8 w-24 bg-card-hover rounded ml-auto" /></td>
                  </tr>
                ))
              ) : rewards.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <Gift className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
                    <p className="text-foreground-muted">No user rewards found</p>
                  </td>
                </tr>
              ) : (
                rewards.map((reward) => (
                  <tr key={reward.id} className="hover:bg-card-hover transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-foreground">{reward.display_name}</p>
                        <p className="text-xs text-foreground-muted">@{reward.username}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-1 rounded-full text-sm font-medium bg-purple-500/20 text-purple-400">
                        Lv. {reward.level}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-foreground font-medium">{reward.total_xp.toLocaleString()}</p>
                        <p className="text-xs text-foreground-muted">Current: {reward.xp.toLocaleString()}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1 text-amber-400 font-medium">
                          <Coins className="h-4 w-4" />
                          {reward.coins.toLocaleString()}
                        </span>
                        <div className="flex gap-0.5">
                          <button
                            onClick={() => quickAdd(reward.user_id, 'coins', 100)}
                            className="p-1 rounded text-green-400 hover:bg-green-500/20"
                            title="Add 100"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => quickAdd(reward.user_id, 'coins', -100)}
                            className="p-1 rounded text-red-400 hover:bg-red-500/20"
                            title="Remove 100"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1 text-cyan-400 font-medium">
                          <Gem className="h-4 w-4" />
                          {reward.gems.toLocaleString()}
                        </span>
                        <div className="flex gap-0.5">
                          <button
                            onClick={() => quickAdd(reward.user_id, 'gems', 10)}
                            className="p-1 rounded text-green-400 hover:bg-green-500/20"
                            title="Add 10"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => quickAdd(reward.user_id, 'gems', -10)}
                            className="p-1 rounded text-red-400 hover:bg-red-500/20"
                            title="Remove 10"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-foreground font-medium">{reward.current_streak || 0} days</p>
                        <p className="text-xs text-foreground-muted">Best: {reward.longest_streak || 0}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <button
                          onClick={() => openEditModal(reward)}
                          className="flex items-center gap-1 px-3 py-1.5 text-sm text-primary hover:bg-primary/10 rounded-lg transition-colors"
                        >
                          <Edit2 className="h-4 w-4" />
                          Edit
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
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-sm text-foreground-muted">
              Page {page} of {totalPages}
            </p>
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
    </div>
  )
}
