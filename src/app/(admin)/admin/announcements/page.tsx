'use client'

import { useEffect, useState, useMemo } from 'react'
import { Megaphone, Plus, Edit, Trash2, Eye, EyeOff, X, Send, Calendar, Users, AlertTriangle, CheckCircle, Sparkles, Info, RefreshCw, Clock } from 'lucide-react'

interface Announcement {
  id: string
  title: string
  content: string
  type: 'info' | 'warning' | 'success' | 'promo'
  target_audience: 'all' | 'free' | 'pro' | 'premium'
  is_active: boolean
  priority: number
  starts_at: string | null
  ends_at: string | null
  created_at: string
  created_by: string | null
}

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null)
  const [saving, setSaving] = useState(false)
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive' | 'scheduled'>('all')

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    type: 'info' as 'info' | 'warning' | 'success' | 'promo',
    target_audience: 'all' as 'all' | 'free' | 'pro' | 'premium',
    is_active: true,
    priority: 0,
    starts_at: '',
    ends_at: '',
  })

  useEffect(() => {
    fetchAnnouncements()
  }, [])

  async function fetchAnnouncements() {
    try {
      const res = await fetch('/api/admin/announcements')
      if (res.ok) {
        const data = await res.json()
        if (data.success) setAnnouncements(data.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch announcements:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleRefresh() {
    setRefreshing(true)
    await fetchAnnouncements()
    setRefreshing(false)
  }

  async function saveAnnouncement() {
    setSaving(true)
    try {
      const url = editingAnnouncement ? `/api/admin/announcements/${editingAnnouncement.id}` : '/api/admin/announcements'
      const method = editingAnnouncement ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        fetchAnnouncements()
        closeModal()
      }
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(announcement: Announcement) {
    try {
      await fetch(`/api/admin/announcements/${announcement.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !announcement.is_active }),
      })
      setAnnouncements(announcements.map(a => a.id === announcement.id ? { ...a, is_active: !a.is_active } : a))
    } catch (error) {
      console.error('Failed to toggle announcement:', error)
    }
  }

  async function deleteAnnouncement(id: string) {
    if (!confirm('Are you sure you want to delete this announcement?')) return
    try {
      await fetch(`/api/admin/announcements/${id}`, { method: 'DELETE' })
      setAnnouncements(announcements.filter(a => a.id !== id))
    } catch (error) {
      console.error('Failed to delete announcement:', error)
    }
  }

  function openEdit(announcement: Announcement) {
    setEditingAnnouncement(announcement)
    setFormData({
      title: announcement.title,
      content: announcement.content,
      type: announcement.type,
      target_audience: announcement.target_audience,
      is_active: announcement.is_active,
      priority: announcement.priority || 0,
      starts_at: announcement.starts_at ? new Date(announcement.starts_at).toISOString().slice(0, 16) : '',
      ends_at: announcement.ends_at ? new Date(announcement.ends_at).toISOString().slice(0, 16) : '',
    })
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingAnnouncement(null)
    setFormData({
      title: '',
      content: '',
      type: 'info',
      target_audience: 'all',
      is_active: true,
      priority: 0,
      starts_at: '',
      ends_at: '',
    })
  }

  const stats = useMemo(() => {
    const now = new Date()
    return {
      total: announcements.length,
      active: announcements.filter(a => a.is_active).length,
      inactive: announcements.filter(a => !a.is_active).length,
      scheduled: announcements.filter(a => a.starts_at && new Date(a.starts_at) > now).length,
      byType: {
        info: announcements.filter(a => a.type === 'info').length,
        warning: announcements.filter(a => a.type === 'warning').length,
        success: announcements.filter(a => a.type === 'success').length,
        promo: announcements.filter(a => a.type === 'promo').length,
      },
    }
  }, [announcements])

  const filteredAnnouncements = useMemo(() => {
    const now = new Date()
    switch (filter) {
      case 'active': return announcements.filter(a => a.is_active)
      case 'inactive': return announcements.filter(a => !a.is_active)
      case 'scheduled': return announcements.filter(a => a.starts_at && new Date(a.starts_at) > now)
      default: return announcements
    }
  }, [announcements, filter])

  const getTypeConfig = (type: string) => {
    const configs = {
      info: { color: 'text-blue-400', bg: 'bg-blue-500/20', border: 'border-blue-500/30', icon: Info },
      warning: { color: 'text-amber-400', bg: 'bg-amber-500/20', border: 'border-amber-500/30', icon: AlertTriangle },
      success: { color: 'text-green-400', bg: 'bg-green-500/20', border: 'border-green-500/30', icon: CheckCircle },
      promo: { color: 'text-purple-400', bg: 'bg-purple-500/20', border: 'border-purple-500/30', icon: Sparkles },
    }
    return configs[type as keyof typeof configs] || configs.info
  }

  const getAudienceLabel = (audience: string) => {
    const labels = { all: 'All Users', free: 'Free Only', pro: 'Pro Only', premium: 'Premium Only' }
    return labels[audience as keyof typeof labels] || audience
  }

  const isScheduled = (announcement: Announcement) => {
    if (!announcement.starts_at) return false
    return new Date(announcement.starts_at) > new Date()
  }

  const isExpired = (announcement: Announcement) => {
    if (!announcement.ends_at) return false
    return new Date(announcement.ends_at) < new Date()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Megaphone className="h-7 w-7 text-primary" />
            Announcements
          </h1>
          <p className="text-foreground-muted">Manage in-app announcements and banners</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleRefresh} disabled={refreshing} className="p-2 rounded-lg border border-border hover:bg-card-hover">
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
            <Plus className="h-4 w-4" />
            New Announcement
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Total</p>
            <Megaphone className="h-4 w-4 text-foreground-muted" />
          </div>
          <p className="text-2xl font-bold text-foreground mt-1">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Active</p>
            <Eye className="h-4 w-4 text-green-400" />
          </div>
          <p className="text-2xl font-bold text-green-400 mt-1">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Inactive</p>
            <EyeOff className="h-4 w-4 text-gray-400" />
          </div>
          <p className="text-2xl font-bold text-gray-400 mt-1">{stats.inactive}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Scheduled</p>
            <Clock className="h-4 w-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-blue-400 mt-1">{stats.scheduled}</p>
        </div>
      </div>

      {/* Type Distribution */}
      <div className="flex items-center gap-4">
        <span className="text-sm text-foreground-muted">By Type:</span>
        <div className="flex gap-2">
          {Object.entries(stats.byType).map(([type, count]) => {
            const config = getTypeConfig(type)
            return (
              <span key={type} className={`px-2 py-1 rounded text-xs font-medium ${config.bg} ${config.color}`}>
                {type}: {count}
              </span>
            )
          })}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-border">
        {(['all', 'active', 'inactive', 'scheduled'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              filter === f ? 'border-primary text-primary' : 'border-transparent text-foreground-muted hover:text-foreground'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
            {f !== 'all' && <span className="ml-1 text-xs">({f === 'active' ? stats.active : f === 'inactive' ? stats.inactive : stats.scheduled})</span>}
          </button>
        ))}
      </div>


      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">
                {editingAnnouncement ? 'Edit Announcement' : 'Create Announcement'}
              </h2>
              <button onClick={closeModal} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Announcement title..."
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Content *</label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  rows={4}
                  placeholder="Announcement content..."
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as typeof formData.type })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="info">ℹ️ Info</option>
                    <option value="warning">⚠️ Warning</option>
                    <option value="success">✅ Success</option>
                    <option value="promo">✨ Promo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Target Audience</label>
                  <select
                    value={formData.target_audience}
                    onChange={(e) => setFormData({ ...formData, target_audience: e.target.value as typeof formData.target_audience })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="all">All Users</option>
                    <option value="free">Free Users Only</option>
                    <option value="pro">Pro Users Only</option>
                    <option value="premium">Premium Users Only</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Priority (higher = more important)</label>
                <input
                  type="number"
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Start Date (optional)</label>
                  <input
                    type="datetime-local"
                    value={formData.starts_at}
                    onChange={(e) => setFormData({ ...formData, starts_at: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">End Date (optional)</label>
                  <input
                    type="datetime-local"
                    value={formData.ends_at}
                    onChange={(e) => setFormData({ ...formData, ends_at: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span className="text-sm text-foreground">Active immediately</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <button onClick={closeModal} className="px-4 py-2 text-foreground-muted hover:text-foreground">Cancel</button>
                <button
                  onClick={saveAnnouncement}
                  disabled={saving || !formData.title || !formData.content}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {saving ? 'Saving...' : editingAnnouncement ? 'Update' : 'Publish'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Announcements List */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="h-6 w-48 bg-card-hover rounded mb-2" />
              <div className="h-4 w-full bg-card-hover rounded mb-2" />
              <div className="h-4 w-3/4 bg-card-hover rounded" />
            </div>
          ))}
        </div>
      ) : filteredAnnouncements.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Megaphone className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted">{filter === 'all' ? 'No announcements yet' : `No ${filter} announcements`}</p>
          {filter === 'all' && (
            <button onClick={() => setShowModal(true)} className="mt-4 text-primary hover:underline">
              Create your first announcement
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAnnouncements.map((announcement) => {
            const typeConfig = getTypeConfig(announcement.type)
            const TypeIcon = typeConfig.icon
            const scheduled = isScheduled(announcement)
            const expired = isExpired(announcement)
            
            return (
              <div
                key={announcement.id}
                className={`rounded-xl border bg-card p-6 transition-all ${
                  !announcement.is_active ? 'border-gray-500/30 opacity-60' :
                  expired ? 'border-red-500/30' :
                  scheduled ? 'border-blue-500/30' :
                  'border-border'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <div className={`p-1.5 rounded-lg ${typeConfig.bg}`}>
                        <TypeIcon className={`h-4 w-4 ${typeConfig.color}`} />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground">{announcement.title}</h3>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium border ${typeConfig.bg} ${typeConfig.color} ${typeConfig.border}`}>
                        {announcement.type}
                      </span>
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-card-hover text-foreground-muted flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {getAudienceLabel(announcement.target_audience)}
                      </span>
                      {scheduled && (
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-500/20 text-blue-400">
                          Scheduled
                        </span>
                      )}
                      {expired && (
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-500/20 text-red-400">
                          Expired
                        </span>
                      )}
                      {announcement.priority > 0 && (
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-amber-500/20 text-amber-400">
                          Priority: {announcement.priority}
                        </span>
                      )}
                    </div>
                    <p className="text-foreground-muted mb-3 whitespace-pre-wrap">{announcement.content}</p>
                    <div className="flex items-center gap-4 text-xs text-foreground-muted flex-wrap">
                      {announcement.starts_at && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Starts: {new Date(announcement.starts_at).toLocaleString('en-IN')}
                        </span>
                      )}
                      {announcement.ends_at && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Ends: {new Date(announcement.ends_at).toLocaleString('en-IN')}
                        </span>
                      )}
                      <span>Created: {new Date(announcement.created_at).toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleActive(announcement)}
                      className={`p-2 rounded-lg transition-colors ${announcement.is_active ? 'text-green-400 hover:bg-green-500/20' : 'text-gray-400 hover:bg-gray-500/20'}`}
                      title={announcement.is_active ? 'Deactivate' : 'Activate'}
                    >
                      {announcement.is_active ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
                    </button>
                    <button
                      onClick={() => openEdit(announcement)}
                      className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover transition-colors"
                      title="Edit"
                    >
                      <Edit className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => deleteAnnouncement(announcement.id)}
                      className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
