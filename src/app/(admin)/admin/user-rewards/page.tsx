'use client'

import { useState, useEffect } from 'react'
import { Search, Plus, Minus, TrendingUp, Coins, Gem, Zap, Users, Filter, Download, RefreshCw } from 'lucide-react'

interface UserReward {
  user_id: string
  email: string
  username: string | null
  coins: number
  gems: number
  xp: number
  level: number
  created_at: string
}

interface RewardTransaction {
  id: string
  user_id: string
  type: 'coins' | 'gems' | 'xp'
  amount: number
  reason: string
  created_at: string
  admin_email: string
}

export default function UserRewardsPage() {
  const [users, setUsers] = useState<UserReward[]>([])
  const [transactions, setTransactions] = useState<RewardTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedUser, setSelectedUser] = useState<UserReward | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [filterType, setFilterType] = useState<'all' | 'high' | 'low'>('all')

  // Add/Remove reward form
  const [rewardType, setRewardType] = useState<'coins' | 'gems' | 'xp'>('coins')
  const [rewardAmount, setRewardAmount] = useState('')
  const [rewardReason, setRewardReason] = useState('')
  const [isAdding, setIsAdding] = useState(true)

  // Bulk operation form
  const [bulkType, setBulkType] = useState<'coins' | 'gems' | 'xp'>('coins')
  const [bulkAmount, setBulkAmount] = useState('')
  const [bulkReason, setBulkReason] = useState('')
  const [bulkFilter, setBulkFilter] = useState<'all' | 'active' | 'premium'>('all')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [usersRes, transactionsRes] = await Promise.all([
        fetch('/api/admin/user-rewards'),
        fetch('/api/admin/user-rewards/transactions')
      ])

      if (usersRes.ok) {
        const data = await usersRes.json()
        setUsers(data.users || [])
      }

      if (transactionsRes.ok) {
        const data = await transactionsRes.json()
        setTransactions(data.transactions || [])
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddRemoveReward = async () => {
    if (!selectedUser || !rewardAmount || !rewardReason) return

    const amount = parseInt(rewardAmount)
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount')
      return
    }

    try {
      const response = await fetch('/api/admin/user-rewards/adjust', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: selectedUser.user_id,
          type: rewardType,
          amount: isAdding ? amount : -amount,
          reason: rewardReason
        })
      })

      if (response.ok) {
        alert(`Successfully ${isAdding ? 'added' : 'removed'} ${amount} ${rewardType}`)
        setShowAddModal(false)
        setRewardAmount('')
        setRewardReason('')
        fetchData()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to adjust rewards')
      }
    } catch (error) {
      console.error('Error adjusting rewards:', error)
      alert('Failed to adjust rewards')
    }
  }

  const handleBulkOperation = async () => {
    if (!bulkAmount || !bulkReason) {
      alert('Please fill in all fields')
      return
    }

    const amount = parseInt(bulkAmount)
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount')
      return
    }

    if (!confirm(`Are you sure you want to add ${amount} ${bulkType} to ${bulkFilter} users?`)) {
      return
    }

    try {
      const response = await fetch('/api/admin/user-rewards/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: bulkType,
          amount,
          reason: bulkReason,
          filter: bulkFilter
        })
      })

      if (response.ok) {
        const data = await response.json()
        alert(`Successfully added ${amount} ${bulkType} to ${data.affected_users} users`)
        setShowBulkModal(false)
        setBulkAmount('')
        setBulkReason('')
        fetchData()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to perform bulk operation')
      }
    } catch (error) {
      console.error('Error performing bulk operation:', error)
      alert('Failed to perform bulk operation')
    }
  }

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.username?.toLowerCase().includes(searchQuery.toLowerCase())
    
    if (!matchesSearch) return false

    if (filterType === 'high') return user.coins >= 1000 || user.gems >= 100
    if (filterType === 'low') return user.coins < 100 && user.gems < 10
    return true
  })

  const stats = {
    totalUsers: users.length,
    totalCoins: users.reduce((sum, u) => sum + u.coins, 0),
    totalGems: users.reduce((sum, u) => sum + u.gems, 0),
    avgLevel: users.length > 0 ? Math.round(users.reduce((sum, u) => sum + u.level, 0) / users.length) : 0
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-foreground-muted">Loading...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Rewards</h1>
          <p className="text-foreground-muted">Manage user coins, gems, and XP</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowBulkModal(true)}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            <Users size={16} />
            Bulk Operation
          </button>
          <button
            onClick={fetchData}
            className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-surface"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-foreground-muted mb-1">
            <Users size={16} />
            <span className="text-sm">Total Users</span>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.totalUsers.toLocaleString()}</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-accent-warning mb-1">
            <Coins size={16} />
            <span className="text-sm">Total Coins</span>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.totalCoins.toLocaleString()}</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-purple-400 mb-1">
            <Gem size={16} />
            <span className="text-sm">Total Gems</span>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.totalGems.toLocaleString()}</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-blue-400 mb-1">
            <TrendingUp size={16} />
            <span className="text-sm">Avg Level</span>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.avgLevel}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            placeholder="Search by email or username..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as any)}
          className="px-4 py-2 rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="all">All Users</option>
          <option value="high">High Balance</option>
          <option value="low">Low Balance</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-border bg-surface">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-foreground-muted">User</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-foreground-muted">Coins</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-foreground-muted">Gems</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-foreground-muted">XP</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-foreground-muted">Level</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-foreground-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredUsers.map((user) => (
                <tr key={user.user_id} className="hover:bg-surface">
                  <td className="px-4 py-3">
                    <div>
                      <div className="font-medium text-foreground">{user.username || 'No username'}</div>
                      <div className="text-sm text-foreground-muted">{user.email}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-accent-warning">
                      <Coins size={14} />
                      <span className="font-medium">{user.coins.toLocaleString()}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-purple-400">
                      <Gem size={14} />
                      <span className="font-medium">{user.gems.toLocaleString()}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-blue-400">
                      <Zap size={14} />
                      <span className="font-medium">{user.xp.toLocaleString()}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                      Lv {user.level}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setSelectedUser(user)
                          setIsAdding(true)
                          setShowAddModal(true)
                        }}
                        className="flex items-center gap-1 rounded-lg bg-accent-success/10 px-2 py-1 text-xs font-medium text-accent-success hover:bg-accent-success/20"
                      >
                        <Plus size={12} />
                        Add
                      </button>
                      <button
                        onClick={() => {
                          setSelectedUser(user)
                          setIsAdding(false)
                          setShowAddModal(true)
                        }}
                        className="flex items-center gap-1 rounded-lg bg-accent-error/10 px-2 py-1 text-xs font-medium text-accent-error hover:bg-accent-error/20"
                      >
                        <Minus size={12} />
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Recent Transactions</h2>
        <div className="space-y-2">
          {transactions.slice(0, 10).map((tx) => (
            <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg bg-surface">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${
                  tx.type === 'coins' ? 'bg-accent-warning/10 text-accent-warning' :
                  tx.type === 'gems' ? 'bg-purple-400/10 text-purple-400' :
                  'bg-blue-400/10 text-blue-400'
                }`}>
                  {tx.type === 'coins' ? <Coins size={16} /> :
                   tx.type === 'gems' ? <Gem size={16} /> :
                   <Zap size={16} />}
                </div>
                <div>
                  <div className="text-sm font-medium text-foreground">
                    {tx.amount > 0 ? '+' : ''}{tx.amount} {tx.type}
                  </div>
                  <div className="text-xs text-foreground-muted">{tx.reason}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-foreground-muted">{tx.admin_email}</div>
                <div className="text-xs text-foreground-muted">
                  {new Date(tx.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add/Remove Modal */}
      {showAddModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">
              {isAdding ? 'Add' : 'Remove'} Rewards - {selectedUser.username || selectedUser.email}
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Reward Type</label>
                <select
                  value={rewardType}
                  onChange={(e) => setRewardType(e.target.value as any)}
                  className="w-full px-4 py-2 rounded-xl border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="coins">Coins</option>
                  <option value="gems">Gems</option>
                  <option value="xp">XP</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Amount</label>
                <input
                  type="number"
                  value={rewardAmount}
                  onChange={(e) => setRewardAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full px-4 py-2 rounded-xl border border-border bg-surface text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Reason</label>
                <textarea
                  value={rewardReason}
                  onChange={(e) => setRewardReason(e.target.value)}
                  placeholder="Enter reason for adjustment"
                  rows={3}
                  className="w-full px-4 py-2 rounded-xl border border-border bg-surface text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 rounded-xl border border-border bg-surface text-foreground hover:bg-card"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddRemoveReward}
                  className={`flex-1 px-4 py-2 rounded-xl text-white ${
                    isAdding ? 'bg-accent-success hover:opacity-90' : 'bg-accent-error hover:opacity-90'
                  }`}
                >
                  {isAdding ? 'Add' : 'Remove'} Rewards
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Operation Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">Bulk Reward Operation</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Reward Type</label>
                <select
                  value={bulkType}
                  onChange={(e) => setBulkType(e.target.value as any)}
                  className="w-full px-4 py-2 rounded-xl border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="coins">Coins</option>
                  <option value="gems">Gems</option>
                  <option value="xp">XP</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Amount</label>
                <input
                  type="number"
                  value={bulkAmount}
                  onChange={(e) => setBulkAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full px-4 py-2 rounded-xl border border-border bg-surface text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Target Users</label>
                <select
                  value={bulkFilter}
                  onChange={(e) => setBulkFilter(e.target.value as any)}
                  className="w-full px-4 py-2 rounded-xl border border-border bg-surface text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="all">All Users</option>
                  <option value="active">Active Users (logged in last 7 days)</option>
                  <option value="premium">Premium Users</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Reason</label>
                <textarea
                  value={bulkReason}
                  onChange={(e) => setBulkReason(e.target.value)}
                  placeholder="Enter reason for bulk operation"
                  rows={3}
                  className="w-full px-4 py-2 rounded-xl border border-border bg-surface text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setShowBulkModal(false)}
                  className="flex-1 px-4 py-2 rounded-xl border border-border bg-surface text-foreground hover:bg-card"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkOperation}
                  className="flex-1 px-4 py-2 rounded-xl bg-primary text-white hover:opacity-90"
                >
                  Execute Bulk Operation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
