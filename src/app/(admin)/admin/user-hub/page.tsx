'use client'

import { useState, useEffect, useCallback } from 'react'
import { 
  Users, Search, Filter, Download, Tag, Zap, Coins, Bell, RefreshCw,
  ChevronLeft, ChevronRight, Check, X, Crown, Flame, TrendingUp,
  UserCheck, Clock, AlertTriangle, MoreHorizontal, Eye, Gift, Ban,
  Sparkles, Shield, Heart, Star, BadgeCheck, GitBranch, FlaskConical,
  CheckSquare, Square, Minus
} from 'lucide-react'
import { UserProfileDrawer } from '@/components/admin/UserProfileDrawer'
import { UserHubAnalytics } from '@/components/admin/UserHubAnalytics'
import { SavedSegments } from '@/components/admin/SavedSegments'

interface UserTag {
  id: string
  name: string
  icon: string
  color: string
  bg_color: string
}

interface HubUser {
  id: string
  email: string
  username: string | null
  display_name: string | null
  avatar_config: any
  plan: string
  plan_expires: string | null
  is_banned: boolean
  created_at: string
  last_sign_in: string | null
  last_active: string | null
  activity_status: string
  level: number
  total_xp: number
  coins: number
  current_streak: number
  longest_streak: number
  streak_status: string
  tags: UserTag[]
}

interface Stats {
  total: number
  byPlan: { free: number; pro: number; premium: number }
  byActivity: { active_7d: number; active_30d: number; dormant: number; churned: number; never: number }
  byStreak: { on_fire: number; building: number; lost: number; never: number }
  banned: number
}

interface CustomTag {
  id: string
  name: string
  icon: string
  color: string
  bg_color: string
  is_active: boolean
}

const iconMap: Record<string, any> = {
  'sparkles': Sparkles, 'crown': Crown, 'shield': Shield, 'heart': Heart,
  'flame': Flame, 'star': Star, 'badge-check': BadgeCheck, 'git-branch': GitBranch,
  'flask-conical': FlaskConical, 'tag': Tag,
}

export default function UserHubPage() {
  const [users, setUsers] = useState<HubUser[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [allTags, setAllTags] = useState<CustomTag[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  
  // Pagination
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const pageSize = 25

  // Filters
  const [search, setSearch] = useState('')
  const [selectedPlans, setSelectedPlans] = useState<string[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [selectedActivity, setSelectedActivity] = useState('')
  const [selectedStreak, setSelectedStreak] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  // Selection
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set())
  const [selectAll, setSelectAll] = useState(false)

  // Modals
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [bulkAction, setBulkAction] = useState('')
  const [bulkParams, setBulkParams] = useState<any>({})
  const [bulkLoading, setBulkLoading] = useState(false)

  // Profile Drawer
  const [drawerUser, setDrawerUser] = useState<HubUser | null>(null)
  const [showDrawer, setShowDrawer] = useState(false)

  const openDrawer = (user: HubUser) => {
    setDrawerUser(user)
    setShowDrawer(true)
  }

  const closeDrawer = () => {
    setShowDrawer(false)
    setDrawerUser(null)
  }

  // Fetch users
  const fetchUsers = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: pageSize.toString(),
        ...(search && { search }),
        ...(selectedPlans.length && { plans: selectedPlans.join(',') }),
        ...(selectedTags.length && { tags: selectedTags.join(',') }),
        ...(selectedActivity && { activity: selectedActivity }),
        ...(selectedStreak && { streakStatus: selectedStreak }),
        ...(selectedStatus && { status: selectedStatus }),
      })

      const res = await fetch(`/api/admin/user-hub?${params}`)
      const data = await res.json()
      
      if (data.success) {
        setUsers(data.data.users)
        setStats(data.data.stats)
        setTotal(data.data.total)
        setTotalPages(data.data.totalPages)
      }
    } catch (error) {
      console.error('Failed to fetch users:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [page, search, selectedPlans, selectedTags, selectedActivity, selectedStreak, selectedStatus])

  // Fetch tags
  const fetchTags = async () => {
    try {
      const res = await fetch('/api/admin/tags')
      const data = await res.json()
      if (data.success) setAllTags(data.data || [])
    } catch (error) {
      console.error('Failed to fetch tags:', error)
    }
  }

  useEffect(() => { fetchTags() }, [])
  useEffect(() => { fetchUsers() }, [fetchUsers])

  const handleRefresh = () => {
    setRefreshing(true)
    fetchUsers()
  }

  // Selection handlers
  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedUsers(new Set())
    } else {
      setSelectedUsers(new Set(users.map(u => u.id)))
    }
    setSelectAll(!selectAll)
  }

  const toggleSelectUser = (userId: string) => {
    const newSelected = new Set(selectedUsers)
    if (newSelected.has(userId)) {
      newSelected.delete(userId)
    } else {
      newSelected.add(userId)
    }
    setSelectedUsers(newSelected)
    setSelectAll(newSelected.size === users.length)
  }

  // Bulk action handler
  const executeBulkAction = async () => {
    if (selectedUsers.size === 0) return
    setBulkLoading(true)

    try {
      const res = await fetch('/api/admin/user-hub/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: bulkAction,
          user_ids: Array.from(selectedUsers),
          params: bulkParams,
        }),
      })

      const data = await res.json()
      
      if (data.success) {
        if (bulkAction === 'export_csv' && data.data.csv) {
          // Download CSV
          const blob = new Blob([data.data.csv], { type: 'text/csv' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = data.data.filename
          a.click()
          URL.revokeObjectURL(url)
        }
        
        alert(`Success! ${data.data.affected} users affected.`)
        setShowBulkModal(false)
        setBulkAction('')
        setBulkParams({})
        setSelectedUsers(new Set())
        setSelectAll(false)
        fetchUsers()
      } else {
        alert(`Error: ${data.error}`)
      }
    } catch (error) {
      console.error('Bulk action failed:', error)
      alert('Failed to execute bulk action')
    } finally {
      setBulkLoading(false)
    }
  }

  const openBulkModal = (action: string) => {
    setBulkAction(action)
    setBulkParams({})
    setShowBulkModal(true)
  }

  const clearFilters = () => {
    setSearch('')
    setSelectedPlans([])
    setSelectedTags([])
    setSelectedActivity('')
    setSelectedStreak('')
    setSelectedStatus('')
    setPage(1)
  }

  const hasActiveFilters = search || selectedPlans.length || selectedTags.length || selectedActivity || selectedStreak || selectedStatus

  // Apply segment filters
  const applySegmentFilters = (filters: Record<string, any>) => {
    if (filters.plans) setSelectedPlans(filters.plans)
    else setSelectedPlans([])
    
    if (filters.tags) setSelectedTags(filters.tags)
    else setSelectedTags([])
    
    if (filters.activity) setSelectedActivity(filters.activity)
    else setSelectedActivity('')
    
    if (filters.streakStatus) setSelectedStreak(filters.streakStatus)
    else setSelectedStreak('')
    
    if (filters.status) setSelectedStatus(filters.status)
    else setSelectedStatus('')
    
    if (filters.search) setSearch(filters.search)
    else setSearch('')
    
    setPage(1)
  }

  // Helper functions
  const getPlanBadge = (plan: string) => {
    const styles: Record<string, string> = {
      free: 'bg-zinc-500/20 text-zinc-400',
      pro: 'bg-blue-500/20 text-blue-400',
      premium: 'bg-amber-500/20 text-amber-400',
    }
    return styles[plan] || styles.free
  }

  const getActivityBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string; label: string }> = {
      active_7d: { bg: 'bg-green-500/20', text: 'text-green-400', label: 'Active' },
      active_30d: { bg: 'bg-blue-500/20', text: 'text-blue-400', label: '30d' },
      dormant: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', label: 'Dormant' },
      churned: { bg: 'bg-red-500/20', text: 'text-red-400', label: 'Churned' },
      never: { bg: 'bg-zinc-500/20', text: 'text-zinc-400', label: 'Never' },
    }
    return styles[status] || styles.never
  }

  const getStreakBadge = (status: string, streak: number) => {
    if (status === 'on_fire') return { icon: Flame, color: 'text-orange-400', bg: 'bg-orange-500/20' }
    if (status === 'building') return { icon: TrendingUp, color: 'text-green-400', bg: 'bg-green-500/20' }
    if (status === 'lost') return { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/20' }
    return { icon: Minus, color: 'text-zinc-400', bg: 'bg-zinc-500/20' }
  }

  const formatDate = (date: string | null) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })
  }

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" />
            User Hub
          </h1>
          <p className="text-sm text-foreground-muted">Advanced user management with filtering and bulk actions</p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing} className="rounded-lg border border-border p-2 hover:bg-surface disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Analytics Dashboard */}
      <UserHubAnalytics stats={stats} />

      {/* Stats Bar */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
          <StatCard label="Total" value={stats.total} icon={Users} color="text-foreground" />
          <StatCard label="Free" value={stats.byPlan.free} icon={Users} color="text-zinc-400" onClick={() => { setSelectedPlans(['free']); setPage(1) }} />
          <StatCard label="Pro" value={stats.byPlan.pro} icon={Crown} color="text-blue-400" onClick={() => { setSelectedPlans(['pro']); setPage(1) }} />
          <StatCard label="Premium" value={stats.byPlan.premium} icon={Crown} color="text-amber-400" onClick={() => { setSelectedPlans(['premium']); setPage(1) }} />
          <StatCard label="Active (7d)" value={stats.byActivity.active_7d} icon={UserCheck} color="text-green-400" onClick={() => { setSelectedActivity('active_7d'); setPage(1) }} />
          <StatCard label="Dormant" value={stats.byActivity.dormant} icon={Clock} color="text-yellow-400" onClick={() => { setSelectedActivity('dormant'); setPage(1) }} />
          <StatCard label="Banned" value={stats.banned} icon={Ban} color="text-red-400" onClick={() => { setSelectedStatus('banned'); setPage(1) }} />
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[250px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
            <input
              type="text"
              placeholder="Search by email, username, or name..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition ${showFilters ? 'border-primary bg-primary/10 text-primary' : 'border-border text-foreground-muted hover:bg-surface'}`}
          >
            <Filter className="h-4 w-4" />
            Filters
            {hasActiveFilters && <span className="h-2 w-2 rounded-full bg-primary" />}
          </button>
          <SavedSegments
            currentFilters={{
              search,
              plans: selectedPlans,
              tags: selectedTags,
              activity: selectedActivity,
              streakStatus: selectedStreak,
              status: selectedStatus,
            }}
            onApplySegment={applySegmentFilters}
          />
          {hasActiveFilters && (
            <button onClick={clearFilters} className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm text-foreground-muted hover:text-foreground hover:bg-surface">
              <X className="h-4 w-4" /> Clear
            </button>
          )}
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="p-4 rounded-xl border border-border bg-card space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Plan Filter */}
              <div>
                <label className="block text-xs font-medium text-foreground-muted mb-2">Plan</label>
                <div className="flex flex-wrap gap-1">
                  {['free', 'pro', 'premium'].map(plan => (
                    <button
                      key={plan}
                      onClick={() => {
                        setSelectedPlans(prev => prev.includes(plan) ? prev.filter(p => p !== plan) : [...prev, plan])
                        setPage(1)
                      }}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition ${selectedPlans.includes(plan) ? getPlanBadge(plan) : 'bg-surface text-foreground-muted hover:bg-surface/80'}`}
                    >
                      {plan.charAt(0).toUpperCase() + plan.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Activity Filter */}
              <div>
                <label className="block text-xs font-medium text-foreground-muted mb-2">Activity</label>
                <select
                  value={selectedActivity}
                  onChange={(e) => { setSelectedActivity(e.target.value); setPage(1) }}
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-surface text-sm"
                >
                  <option value="">All Activity</option>
                  <option value="active_7d">Active (7 days)</option>
                  <option value="active_30d">Active (30 days)</option>
                  <option value="dormant">Dormant (30-90 days)</option>
                  <option value="churned">Churned (90+ days)</option>
                  <option value="never">Never Active</option>
                </select>
              </div>

              {/* Streak Filter */}
              <div>
                <label className="block text-xs font-medium text-foreground-muted mb-2">Streak Status</label>
                <select
                  value={selectedStreak}
                  onChange={(e) => { setSelectedStreak(e.target.value); setPage(1) }}
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-surface text-sm"
                >
                  <option value="">All Streaks</option>
                  <option value="on_fire">🔥 On Fire (7+ days)</option>
                  <option value="building">📈 Building (1-6 days)</option>
                  <option value="lost">⚠️ Lost Streak</option>
                  <option value="never">Never Started</option>
                </select>
              </div>

              {/* Status Filter */}
              <div>
                <label className="block text-xs font-medium text-foreground-muted mb-2">Account Status</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => { setSelectedStatus(e.target.value); setPage(1) }}
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-surface text-sm"
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="banned">Banned</option>
                </select>
              </div>
            </div>

            {/* Tags Filter */}
            {allTags.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-foreground-muted mb-2">Custom Tags</label>
                <div className="flex flex-wrap gap-1">
                  {allTags.filter(t => t.is_active).map(tag => {
                    const Icon = iconMap[tag.icon] || Tag
                    const isSelected = selectedTags.includes(tag.id)
                    return (
                      <button
                        key={tag.id}
                        onClick={() => {
                          setSelectedTags(prev => isSelected ? prev.filter(t => t !== tag.id) : [...prev, tag.id])
                          setPage(1)
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition ${isSelected ? '' : 'opacity-50 hover:opacity-75'}`}
                        style={{ backgroundColor: `${tag.bg_color}30`, color: tag.color }}
                      >
                        <Icon className="h-3 w-3" />
                        {tag.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bulk Actions Bar */}
      {selectedUsers.size > 0 && (
        <div className="flex items-center justify-between p-3 rounded-xl border border-primary/50 bg-primary/10">
          <span className="text-sm font-medium text-primary">
            {selectedUsers.size} user{selectedUsers.size > 1 ? 's' : ''} selected
          </span>
          <div className="flex items-center gap-2">
            <button onClick={() => openBulkModal('assign_tags')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface text-sm font-medium hover:bg-surface/80">
              <Tag className="h-4 w-4" /> Assign Tags
            </button>
            <button onClick={() => openBulkModal('remove_tags')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface text-sm font-medium hover:bg-surface/80">
              <X className="h-4 w-4" /> Remove Tags
            </button>
            <button onClick={() => openBulkModal('give_xp')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface text-sm font-medium hover:bg-surface/80">
              <Zap className="h-4 w-4" /> Give XP
            </button>
            <button onClick={() => openBulkModal('give_coins')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface text-sm font-medium hover:bg-surface/80">
              <Coins className="h-4 w-4" /> Give Coins
            </button>
            <button onClick={() => openBulkModal('send_notification')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface text-sm font-medium hover:bg-surface/80">
              <Bell className="h-4 w-4" /> Notify
            </button>
            <button onClick={() => openBulkModal('export_csv')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface text-sm font-medium hover:bg-surface/80">
              <Download className="h-4 w-4" /> Export
            </button>
            <button onClick={() => { setSelectedUsers(new Set()); setSelectAll(false) }} className="p-1.5 rounded-lg hover:bg-surface">
              <X className="h-4 w-4 text-foreground-muted" />
            </button>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-surface border-b border-border">
              <tr>
                <th className="px-3 py-3 text-left">
                  <button onClick={toggleSelectAll} className="p-1 rounded hover:bg-card">
                    {selectAll ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-foreground-muted" />}
                  </button>
                </th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">User</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Plan</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Tags</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Activity</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Streak</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Level</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Joined</th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-foreground-muted uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-foreground-muted">
                    No users found matching your filters
                  </td>
                </tr>
              ) : (
                users.map(user => <UserRow key={user.id} user={user} selected={selectedUsers.has(user.id)} onToggle={() => toggleSelectUser(user.id)} onOpenDrawer={() => openDrawer(user)} />)
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-sm text-foreground-muted">
              Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total}
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-lg border border-border hover:bg-surface disabled:opacity-50">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-3 py-1 text-sm">Page {page} of {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-2 rounded-lg border border-border hover:bg-surface disabled:opacity-50">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bulk Action Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {bulkAction === 'assign_tags' && 'Assign Tags'}
                {bulkAction === 'remove_tags' && 'Remove Tags'}
                {bulkAction === 'give_xp' && 'Give XP'}
                {bulkAction === 'give_coins' && 'Give Coins'}
                {bulkAction === 'send_notification' && 'Send Notification'}
                {bulkAction === 'export_csv' && 'Export Users'}
              </h2>
              <button onClick={() => setShowBulkModal(false)} className="p-1 rounded-lg hover:bg-surface">
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-foreground-muted mb-4">
              This action will affect {selectedUsers.size} user{selectedUsers.size > 1 ? 's' : ''}
            </p>

            {/* Tag Selection */}
            {(bulkAction === 'assign_tags' || bulkAction === 'remove_tags') && (
              <div className="space-y-3">
                <label className="block text-sm font-medium">Select Tags</label>
                <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-2 rounded-lg border border-border">
                  {allTags.filter(t => t.is_active).map(tag => {
                    const Icon = iconMap[tag.icon] || Tag
                    const isSelected = (bulkParams.tag_ids || []).includes(tag.id)
                    return (
                      <button
                        key={tag.id}
                        onClick={() => {
                          const current = bulkParams.tag_ids || []
                          setBulkParams({
                            ...bulkParams,
                            tag_ids: isSelected ? current.filter((t: string) => t !== tag.id) : [...current, tag.id]
                          })
                        }}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition ${isSelected ? 'ring-2 ring-white' : 'opacity-60 hover:opacity-100'}`}
                        style={{ backgroundColor: `${tag.bg_color}30`, color: tag.color }}
                      >
                        <Icon className="h-3 w-3" />
                        {tag.name}
                        {isSelected && <Check className="h-3 w-3" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* XP/Coins Amount */}
            {(bulkAction === 'give_xp' || bulkAction === 'give_coins') && (
              <div className="space-y-3">
                <label className="block text-sm font-medium">Amount (1-10000)</label>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={bulkParams.amount || ''}
                  onChange={(e) => setBulkParams({ ...bulkParams, amount: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface"
                  placeholder={bulkAction === 'give_xp' ? 'Enter XP amount' : 'Enter coin amount'}
                />
              </div>
            )}

            {/* Notification */}
            {bulkAction === 'send_notification' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Title</label>
                  <input
                    type="text"
                    value={bulkParams.title || ''}
                    onChange={(e) => setBulkParams({ ...bulkParams, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-surface"
                    placeholder="Notification title"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Message</label>
                  <textarea
                    value={bulkParams.message || ''}
                    onChange={(e) => setBulkParams({ ...bulkParams, message: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-surface resize-none"
                    rows={3}
                    placeholder="Notification message"
                  />
                </div>
              </div>
            )}

            {/* Export confirmation */}
            {bulkAction === 'export_csv' && (
              <p className="text-sm text-foreground-muted">
                A CSV file will be downloaded with the selected users' data.
              </p>
            )}

            <div className="flex gap-2 mt-6">
              <button onClick={() => setShowBulkModal(false)} className="flex-1 py-2 rounded-lg border border-border hover:bg-surface">
                Cancel
              </button>
              <button
                onClick={executeBulkAction}
                disabled={bulkLoading || (
                  (bulkAction === 'assign_tags' || bulkAction === 'remove_tags') && !(bulkParams.tag_ids?.length) ||
                  (bulkAction === 'give_xp' || bulkAction === 'give_coins') && !bulkParams.amount ||
                  bulkAction === 'send_notification' && (!bulkParams.title || !bulkParams.message)
                )}
                className="flex-1 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-50"
              >
                {bulkLoading ? 'Processing...' : 'Execute'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Profile Drawer */}
      <UserProfileDrawer
        user={drawerUser}
        isOpen={showDrawer}
        onClose={closeDrawer}
        allTags={allTags}
        onRefresh={fetchUsers}
      />
    </div>
  )
}

// Stat Card Component
function StatCard({ label, value, icon: Icon, color, onClick }: { 
  label: string; value: number; icon: any; color: string; onClick?: () => void 
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-surface transition ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
    >
      <Icon className={`h-5 w-5 ${color}`} />
      <div className="text-left">
        <p className="text-lg font-bold">{value.toLocaleString()}</p>
        <p className="text-xs text-foreground-muted">{label}</p>
      </div>
    </button>
  )
}

// User Row Component
function UserRow({ user, selected, onToggle, onOpenDrawer }: { user: HubUser; selected: boolean; onToggle: () => void; onOpenDrawer: () => void }) {
  const activityBadge = getActivityBadgeStatic(user.activity_status)
  const streakBadge = getStreakBadgeStatic(user.streak_status, user.current_streak)
  const StreakIcon = streakBadge.icon

  return (
    <tr className={`hover:bg-surface/50 transition cursor-pointer ${selected ? 'bg-primary/5' : ''}`} onClick={onOpenDrawer}>
      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
        <button onClick={onToggle} className="p-1 rounded hover:bg-card">
          {selected ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-foreground-muted" />}
        </button>
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-3">
          <img
            src={`https://api.dicebear.com/7.x/${user.avatar_config?.style || 'adventurer'}/svg?seed=${user.avatar_config?.seed || user.username || user.id}`}
            alt=""
            className="h-9 w-9 rounded-full bg-surface"
          />
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{user.display_name || 'No name'}</p>
            <p className="text-xs text-foreground-muted truncate">{user.email}</p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3">
        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getPlanBadgeStatic(user.plan)}`}>
          {user.plan === 'premium' && <Crown className="h-3 w-3" />}
          {user.plan.charAt(0).toUpperCase() + user.plan.slice(1)}
        </span>
        {user.is_banned && (
          <span className="ml-1 inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-400">
            <Ban className="h-3 w-3" />
          </span>
        )}
      </td>
      <td className="px-3 py-3">
        <div className="flex flex-wrap gap-1 max-w-[150px]">
          {user.tags.slice(0, 3).map(tag => {
            const Icon = iconMap[tag.icon] || Tag
            return (
              <span
                key={tag.id}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium"
                style={{ backgroundColor: `${tag.bg_color}25`, color: tag.color }}
                title={tag.name}
              >
                <Icon className="h-2.5 w-2.5" />
                {tag.name.length > 8 ? tag.name.slice(0, 8) + '…' : tag.name}
              </span>
            )
          })}
          {user.tags.length > 3 && (
            <span className="text-[10px] text-foreground-muted">+{user.tags.length - 3}</span>
          )}
        </div>
      </td>
      <td className="px-3 py-3">
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${activityBadge.bg} ${activityBadge.text}`}>
          {activityBadge.label}
        </span>
      </td>
      <td className="px-3 py-3">
        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${streakBadge.bg}`}>
          <StreakIcon className={`h-3 w-3 ${streakBadge.color}`} />
          <span className={streakBadge.color}>{user.current_streak}</span>
        </span>
      </td>
      <td className="px-3 py-3">
        <span className="text-sm font-medium">{user.level}</span>
      </td>
      <td className="px-3 py-3 text-sm text-foreground-muted">
        {new Date(user.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center justify-end gap-1">
          <a href={`/admin/users/${user.id}`} className="p-1.5 rounded-lg hover:bg-surface text-foreground-muted hover:text-foreground" title="View">
            <Eye className="h-4 w-4" />
          </a>
        </div>
      </td>
    </tr>
  )
}

// Static helper functions for UserRow
function getPlanBadgeStatic(plan: string) {
  const styles: Record<string, string> = {
    free: 'bg-zinc-500/20 text-zinc-400',
    pro: 'bg-blue-500/20 text-blue-400',
    premium: 'bg-amber-500/20 text-amber-400',
  }
  return styles[plan] || styles.free
}

function getActivityBadgeStatic(status: string) {
  const styles: Record<string, { bg: string; text: string; label: string }> = {
    active_7d: { bg: 'bg-green-500/20', text: 'text-green-400', label: 'Active' },
    active_30d: { bg: 'bg-blue-500/20', text: 'text-blue-400', label: '30d' },
    dormant: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', label: 'Dormant' },
    churned: { bg: 'bg-red-500/20', text: 'text-red-400', label: 'Churned' },
    never: { bg: 'bg-zinc-500/20', text: 'text-zinc-400', label: 'Never' },
  }
  return styles[status] || styles.never
}

function getStreakBadgeStatic(status: string, streak: number) {
  if (status === 'on_fire') return { icon: Flame, color: 'text-orange-400', bg: 'bg-orange-500/20' }
  if (status === 'building') return { icon: TrendingUp, color: 'text-green-400', bg: 'bg-green-500/20' }
  if (status === 'lost') return { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/20' }
  return { icon: Minus, color: 'text-zinc-400', bg: 'bg-zinc-500/20' }
}
