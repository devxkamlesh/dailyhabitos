'use client'

import { useState, useEffect } from 'react'
import { 
  Lightbulb, Trash2, CheckCircle, Clock, Rocket, Vote, 
  ThumbsUp, Search, Loader2, AlertCircle
} from 'lucide-react'

type Status = 'pending' | 'considering' | 'planned' | 'in-progress' | 'completed' | 'rejected'

interface Feature {
  id: string
  title: string
  description: string | null
  category: string
  status: Status
  votes: number
  quarter: string | null
  submitted_email: string | null
  is_public: boolean
  created_at: string
}

const statusConfig: Record<Status, { label: string; color: string; icon: React.ComponentType<{ className?: string }> }> = {
  pending: { label: 'Pending', color: 'bg-gray-500/10 text-gray-400 border-gray-500/20', icon: Clock },
  considering: { label: 'Considering', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: Vote },
  planned: { label: 'Planned', color: 'bg-purple-500/10 text-purple-400 border-purple-500/20', icon: Rocket },
  'in-progress': { label: 'In Progress', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20', icon: Clock },
  completed: { label: 'Completed', color: 'bg-green-500/10 text-green-400 border-green-500/20', icon: CheckCircle },
  rejected: { label: 'Rejected', color: 'bg-red-500/10 text-red-400 border-red-500/20', icon: AlertCircle },
}

const categories = [
  { value: 'all', label: 'All Categories' },
  { value: 'general', label: 'General' },
  { value: 'productivity', label: 'Productivity' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'journal', label: 'Journal' },
  { value: 'gamification', label: 'Gamification' },
  { value: 'social', label: 'Social' },
  { value: 'analytics', label: 'Analytics' },
  { value: 'platform', label: 'Platform & Apps' },
]

const quarters = ['Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026', 'Q1 2027', 'Q2 2027']

export default function AdminFeaturesPage() {
  const [features, setFeatures] = useState<Feature[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active')

  useEffect(() => {
    fetchFeatures()
  }, [])

  const fetchFeatures = async () => {
    try {
      const res = await fetch('/api/admin/features')
      const data = await res.json()
      if (data.features) {
        setFeatures(data.features)
      }
    } catch (error) {
      console.error('Error fetching features:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this feature request?')) return
    
    setDeletingId(id)
    try {
      const res = await fetch(`/api/admin/features/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setFeatures(prev => prev.filter(f => f.id !== id))
      }
    } catch (error) {
      console.error('Error deleting feature:', error)
    } finally {
      setDeletingId(null)
    }
  }

  const handleUpdateStatus = async (id: string, status: Status, quarter?: string) => {
    setUpdatingId(id)
    try {
      const res = await fetch(`/api/admin/features/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, quarter })
      })
      if (res.ok) {
        setFeatures(prev => prev.map(f => f.id === id ? { ...f, status, quarter: quarter || f.quarter } : f))
      }
    } catch (error) {
      console.error('Error updating feature:', error)
    } finally {
      setUpdatingId(null)
    }
  }

  const handleTogglePublic = async (id: string, isPublic: boolean) => {
    try {
      const res = await fetch(`/api/admin/features/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_public: isPublic })
      })
      if (res.ok) {
        setFeatures(prev => prev.map(f => f.id === id ? { ...f, is_public: isPublic } : f))
      }
    } catch (error) {
      console.error('Error updating feature:', error)
    }
  }

  const filteredFeatures = features.filter(f => {
    const matchesSearch = f.title.toLowerCase().includes(search.toLowerCase()) ||
                          f.description?.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = categoryFilter === 'all' || f.category === categoryFilter
    
    // Tab filter
    if (activeTab === 'completed') {
      // Show only completed features
      if (f.status !== 'completed') return false
    } else {
      // Show all non-completed features
      if (f.status === 'completed') return false
    }
    
    // Status filter (only apply if not 'all' and we're on active tab)
    if (activeTab === 'active' && statusFilter !== 'all' && f.status !== statusFilter) {
      return false
    }
    
    return matchesSearch && matchesCategory
  })

  const stats = {
    total: features.length,
    pending: features.filter(f => f.status === 'pending').length,
    considering: features.filter(f => f.status === 'considering').length,
    planned: features.filter(f => f.status === 'planned').length,
    inProgress: features.filter(f => f.status === 'in-progress').length,
    completed: features.filter(f => f.status === 'completed').length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Feature Requests</h1>
          <p className="text-foreground-muted">Manage user feature requests and roadmap items</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <StatCard label="Total" value={stats.total} icon={Lightbulb} color="text-foreground" />
        <StatCard label="Pending" value={stats.pending} icon={Clock} color="text-gray-400" />
        <StatCard label="Considering" value={stats.considering} icon={Vote} color="text-amber-400" />
        <StatCard label="Planned" value={stats.planned} icon={Rocket} color="text-purple-400" />
        <StatCard label="In Progress" value={stats.inProgress} icon={Clock} color="text-blue-400" />
        <StatCard label="Completed" value={stats.completed} icon={CheckCircle} color="text-green-400" />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border">
        <button
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'active'
              ? 'border-primary text-primary'
              : 'border-transparent text-foreground-muted hover:text-foreground'
          }`}
        >
          Active Requests ({features.filter(f => f.status !== 'completed').length})
        </button>
        <button
          onClick={() => setActiveTab('completed')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'completed'
              ? 'border-green-500 text-green-400'
              : 'border-transparent text-foreground-muted hover:text-foreground'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Completed ({stats.completed})
          </span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search features..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-surface border border-border text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 rounded-lg bg-surface border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="considering">Considering</option>
            <option value="planned">Planned</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2 rounded-lg bg-surface border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {categories.map(cat => (
              <option key={cat.value} value={cat.value}>{cat.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Features List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredFeatures.length === 0 ? (
        <div className="text-center py-12 text-foreground-muted">
          <Lightbulb className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No feature requests found</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-surface/50">
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Feature</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Category</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Votes</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Status</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Quarter</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Public</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredFeatures.map((feature) => {
                  const config = statusConfig[feature.status]
                  return (
                    <tr key={feature.id} className="hover:bg-surface/30">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-foreground">{feature.title}</p>
                          {feature.description && (
                            <p className="text-sm text-foreground-muted line-clamp-1">{feature.description}</p>
                          )}
                          {feature.submitted_email && (
                            <p className="text-xs text-foreground-muted mt-1">From: {feature.submitted_email}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-foreground-muted capitalize">{feature.category}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 text-foreground">
                          <ThumbsUp className="h-4 w-4" />
                          {feature.votes}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={feature.status}
                          onChange={(e) => handleUpdateStatus(feature.id, e.target.value as Status)}
                          disabled={updatingId === feature.id}
                          className={`px-2 py-1 rounded-lg text-xs font-medium border ${config.color} bg-transparent focus:outline-none cursor-pointer`}
                        >
                          <option value="pending">Pending</option>
                          <option value="considering">Considering</option>
                          <option value="planned">Planned</option>
                          <option value="in-progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={feature.quarter || ''}
                          onChange={(e) => handleUpdateStatus(feature.id, feature.status, e.target.value || undefined)}
                          className="px-2 py-1 rounded-lg text-xs bg-surface border border-border text-foreground focus:outline-none cursor-pointer"
                        >
                          <option value="">No quarter</option>
                          {quarters.map(q => (
                            <option key={q} value={q}>{q}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleTogglePublic(feature.id, !feature.is_public)}
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            feature.is_public 
                              ? 'bg-green-500/10 text-green-400' 
                              : 'bg-red-500/10 text-red-400'
                          }`}
                        >
                          {feature.is_public ? 'Yes' : 'No'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleDelete(feature.id)}
                          disabled={deletingId === feature.id}
                          className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                        >
                          {deletingId === feature.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ComponentType<{ className?: string }>; color: string }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <div className="flex items-center gap-3">
        <Icon className={`h-5 w-5 ${color}`} />
        <div>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          <p className="text-sm text-foreground-muted">{label}</p>
        </div>
      </div>
    </div>
  )
}
