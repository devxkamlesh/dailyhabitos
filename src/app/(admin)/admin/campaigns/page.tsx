'use client'

import { useEffect, useState } from 'react'
import { 
  Zap, Plus, Edit, Trash2, Play, Pause, X, Users, Mail, Bell, Calendar, 
  Target, TrendingUp, Eye, MousePointer, Clock, CheckCircle, AlertCircle,
  BarChart3, Send, Copy, MoreVertical, Filter, ArrowUpRight, Sparkles
} from 'lucide-react'

interface Campaign {
  id: string
  name: string
  description: string | null
  type: 'email' | 'push' | 'in_app'
  status: 'draft' | 'scheduled' | 'active' | 'paused' | 'completed'
  target_audience: 'all' | 'free' | 'pro' | 'premium' | 'inactive' | 'new'
  target_count: number
  sent_count: number
  open_rate: number
  click_rate: number
  scheduled_at: string | null
  started_at: string | null
  completed_at: string | null
  created_at: string
}

type ViewMode = 'grid' | 'list'
type TabFilter = 'all' | 'active' | 'scheduled' | 'draft' | 'completed'

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [tabFilter, setTabFilter] = useState<TabFilter>('all')
  const [typeFilter, setTypeFilter] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [showModal, setShowModal] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null)
  const [saving, setSaving] = useState(false)
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null)
  const [showActions, setShowActions] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'email' as 'email' | 'push' | 'in_app',
    target_audience: 'all' as 'all' | 'free' | 'pro' | 'premium' | 'inactive' | 'new',
    scheduled_at: '',
  })

  useEffect(() => {
    fetchCampaigns()
  }, [])

  async function fetchCampaigns() {
    try {
      const res = await fetch('/api/admin/campaigns')
      const data = await res.json()
      if (data.success) setCampaigns(data.data || [])
    } catch (error) {
      console.error('Failed to fetch campaigns:', error)
    } finally {
      setLoading(false)
    }
  }

  async function saveCampaign() {
    setSaving(true)
    try {
      const url = editingCampaign ? `/api/admin/campaigns/${editingCampaign.id}` : '/api/admin/campaigns'
      const method = editingCampaign ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        fetchCampaigns()
        closeModal()
      }
    } finally {
      setSaving(false)
    }
  }

  async function toggleCampaign(campaign: Campaign) {
    const newStatus = campaign.status === 'active' ? 'paused' : 'active'
    try {
      await fetch(`/api/admin/campaigns/${campaign.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      setCampaigns(campaigns.map(c => c.id === campaign.id ? { ...c, status: newStatus } : c))
    } catch (error) {
      console.error('Failed to toggle campaign:', error)
    }
  }

  async function deleteCampaign(id: string) {
    if (!confirm('Are you sure you want to delete this campaign?')) return
    try {
      await fetch(`/api/admin/campaigns/${id}`, { method: 'DELETE' })
      setCampaigns(campaigns.filter(c => c.id !== id))
      setShowActions(null)
    } catch (error) {
      console.error('Failed to delete campaign:', error)
    }
  }

  async function duplicateCampaign(campaign: Campaign) {
    try {
      const res = await fetch('/api/admin/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${campaign.name} (Copy)`,
          description: campaign.description,
          type: campaign.type,
          target_audience: campaign.target_audience,
        }),
      })
      const data = await res.json()
      if (data.success) {
        fetchCampaigns()
        setShowActions(null)
      }
    } catch (error) {
      console.error('Failed to duplicate campaign:', error)
    }
  }

  function openEdit(campaign: Campaign) {
    setEditingCampaign(campaign)
    setFormData({
      name: campaign.name,
      description: campaign.description || '',
      type: campaign.type,
      target_audience: campaign.target_audience,
      scheduled_at: campaign.scheduled_at || '',
    })
    setShowModal(true)
    setShowActions(null)
  }

  function closeModal() {
    setShowModal(false)
    setEditingCampaign(null)
    setFormData({ name: '', description: '', type: 'email', target_audience: 'all', scheduled_at: '' })
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'email': return Mail
      case 'push': return Bell
      case 'in_app': return Zap
      default: return Zap
    }
  }

  const getTypeConfig = (type: string) => {
    const configs: Record<string, { color: string; bg: string; label: string }> = {
      email: { color: 'text-blue-400', bg: 'bg-blue-500/20', label: 'Email' },
      push: { color: 'text-purple-400', bg: 'bg-purple-500/20', label: 'Push' },
      in_app: { color: 'text-green-400', bg: 'bg-green-500/20', label: 'In-App' },
    }
    return configs[type] || configs.email
  }

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { color: string; bg: string; icon: typeof CheckCircle }> = {
      draft: { color: 'text-gray-400', bg: 'bg-gray-500/20', icon: Edit },
      scheduled: { color: 'text-blue-400', bg: 'bg-blue-500/20', icon: Clock },
      active: { color: 'text-green-400', bg: 'bg-green-500/20', icon: Play },
      paused: { color: 'text-amber-400', bg: 'bg-amber-500/20', icon: Pause },
      completed: { color: 'text-purple-400', bg: 'bg-purple-500/20', icon: CheckCircle },
    }
    return configs[status] || configs.draft
  }

  const getAudienceLabel = (audience: string) => {
    const labels: Record<string, string> = {
      all: 'All Users',
      free: 'Free Users',
      pro: 'Pro Users',
      premium: 'Premium Users',
      inactive: 'Inactive (30d)',
      new: 'New (7d)',
    }
    return labels[audience] || audience
  }

  const filteredCampaigns = campaigns.filter(c => {
    if (tabFilter !== 'all' && c.status !== tabFilter) return false
    if (typeFilter && c.type !== typeFilter) return false
    return true
  })

  const stats = {
    total: campaigns.length,
    active: campaigns.filter(c => c.status === 'active').length,
    scheduled: campaigns.filter(c => c.status === 'scheduled').length,
    totalSent: campaigns.reduce((sum, c) => sum + c.sent_count, 0),
    avgOpenRate: campaigns.length > 0 ? campaigns.reduce((sum, c) => sum + c.open_rate, 0) / campaigns.length : 0,
    avgClickRate: campaigns.length > 0 ? campaigns.reduce((sum, c) => sum + c.click_rate, 0) / campaigns.length : 0,
  }

  const tabCounts = {
    all: campaigns.length,
    active: campaigns.filter(c => c.status === 'active').length,
    scheduled: campaigns.filter(c => c.status === 'scheduled').length,
    draft: campaigns.filter(c => c.status === 'draft').length,
    completed: campaigns.filter(c => c.status === 'completed').length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Zap className="h-7 w-7 text-primary" />
            Campaigns
          </h1>
          <p className="text-foreground-muted">Create and manage marketing campaigns</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Total Campaigns</p>
            <BarChart3 className="h-4 w-4 text-foreground-muted" />
          </div>
          <p className="text-3xl font-bold text-foreground">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Active Now</p>
            <Play className="h-4 w-4 text-green-400" />
          </div>
          <p className="text-3xl font-bold text-green-400">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Total Sent</p>
            <Send className="h-4 w-4 text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-blue-400">{stats.totalSent.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Avg Open Rate</p>
            <Eye className="h-4 w-4 text-purple-400" />
          </div>
          <p className="text-3xl font-bold text-purple-400">{stats.avgOpenRate.toFixed(1)}%</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Avg Click Rate</p>
            <MousePointer className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-3xl font-bold text-amber-400">{stats.avgClickRate.toFixed(1)}%</p>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 p-1 bg-card rounded-lg border border-border">
          {(['all', 'active', 'scheduled', 'draft', 'completed'] as TabFilter[]).map(tab => (
            <button
              key={tab}
              onClick={() => setTabFilter(tab)}
              className={`px-4 py-2 rounded-md text-sm font-medium capitalize ${
                tabFilter === tab ? 'bg-primary text-white' : 'text-foreground-muted hover:text-foreground hover:bg-card-hover'
              }`}
            >
              {tab} {tabCounts[tab] > 0 && <span className="ml-1 opacity-70">({tabCounts[tab]})</span>}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-foreground-muted" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              <option value="">All Types</option>
              <option value="email">Email</option>
              <option value="push">Push</option>
              <option value="in_app">In-App</option>
            </select>
          </div>
          <div className="flex items-center border border-border rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 ${viewMode === 'grid' ? 'bg-primary text-white' : 'bg-card text-foreground-muted hover:bg-card-hover'}`}
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
                <path d="M1 2.5A1.5 1.5 0 0 1 2.5 1h3A1.5 1.5 0 0 1 7 2.5v3A1.5 1.5 0 0 1 5.5 7h-3A1.5 1.5 0 0 1 1 5.5v-3zm8 0A1.5 1.5 0 0 1 10.5 1h3A1.5 1.5 0 0 1 15 2.5v3A1.5 1.5 0 0 1 13.5 7h-3A1.5 1.5 0 0 1 9 5.5v-3zm-8 8A1.5 1.5 0 0 1 2.5 9h3A1.5 1.5 0 0 1 7 10.5v3A1.5 1.5 0 0 1 5.5 15h-3A1.5 1.5 0 0 1 1 13.5v-3zm8 0A1.5 1.5 0 0 1 10.5 9h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 13.5v-3z"/>
              </svg>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 ${viewMode === 'list' ? 'bg-primary text-white' : 'bg-card text-foreground-muted hover:bg-card-hover'}`}
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 16 16">
                <path fillRule="evenodd" d="M2.5 12a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5z"/>
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Campaigns Grid/List */}
      {loading ? (
        <div className={viewMode === 'grid' ? 'grid gap-4 md:grid-cols-2 lg:grid-cols-3' : 'space-y-3'}>
          {[...Array(6)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="h-5 w-32 bg-card-hover rounded mb-3" />
              <div className="h-4 w-48 bg-card-hover rounded" />
            </div>
          ))}
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="h-8 w-8 text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No campaigns found</h3>
          <p className="text-foreground-muted mb-4">Create your first campaign to engage with users</p>
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Create Campaign
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredCampaigns.map((campaign) => {
            const TypeIcon = getTypeIcon(campaign.type)
            const typeConfig = getTypeConfig(campaign.type)
            const statusConfig = getStatusConfig(campaign.status)
            const StatusIcon = statusConfig.icon
            return (
              <div
                key={campaign.id}
                className="rounded-xl border border-border bg-card p-5 hover:border-primary/30 cursor-pointer group"
                onClick={() => setSelectedCampaign(campaign)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-2.5 rounded-lg ${typeConfig.bg}`}>
                    <TypeIcon className={`h-5 w-5 ${typeConfig.color}`} />
                  </div>
                  <div className="relative">
                    <button
                      onClick={(e) => { e.stopPropagation(); setShowActions(showActions === campaign.id ? null : campaign.id) }}
                      className="p-1.5 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                    {showActions === campaign.id && (
                      <div className="absolute right-0 mt-1 w-40 bg-card border border-border rounded-lg shadow-lg z-10 py-1">
                        <button onClick={(e) => { e.stopPropagation(); openEdit(campaign) }} className="w-full px-3 py-2 text-left text-sm text-foreground hover:bg-card-hover flex items-center gap-2">
                          <Edit className="h-4 w-4" /> Edit
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); duplicateCampaign(campaign) }} className="w-full px-3 py-2 text-left text-sm text-foreground hover:bg-card-hover flex items-center gap-2">
                          <Copy className="h-4 w-4" /> Duplicate
                        </button>
                        {(campaign.status === 'active' || campaign.status === 'paused') && (
                          <button onClick={(e) => { e.stopPropagation(); toggleCampaign(campaign) }} className="w-full px-3 py-2 text-left text-sm text-foreground hover:bg-card-hover flex items-center gap-2">
                            {campaign.status === 'active' ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Resume</>}
                          </button>
                        )}
                        <button onClick={(e) => { e.stopPropagation(); deleteCampaign(campaign.id) }} className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2">
                          <Trash2 className="h-4 w-4" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <h3 className="font-semibold text-foreground mb-1 group-hover:text-primary">{campaign.name}</h3>
                {campaign.description && (
                  <p className="text-sm text-foreground-muted mb-3 line-clamp-2">{campaign.description}</p>
                )}
                <div className="flex items-center gap-2 mb-4">
                  <span className={`px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1 ${statusConfig.bg} ${statusConfig.color}`}>
                    <StatusIcon className="h-3 w-3" />
                    {campaign.status}
                  </span>
                  <span className="px-2 py-1 rounded-md text-xs font-medium bg-card-hover text-foreground-muted">
                    {typeConfig.label}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border">
                  <div className="text-center">
                    <p className="text-lg font-semibold text-foreground">{campaign.sent_count.toLocaleString()}</p>
                    <p className="text-xs text-foreground-muted">Sent</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-semibold text-green-400">{campaign.open_rate}%</p>
                    <p className="text-xs text-foreground-muted">Opens</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-semibold text-blue-400">{campaign.click_rate}%</p>
                    <p className="text-xs text-foreground-muted">Clicks</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full">
            <thead className="bg-card-hover border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Campaign</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Type</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Audience</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Sent</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Open Rate</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Click Rate</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredCampaigns.map((campaign) => {
                const TypeIcon = getTypeIcon(campaign.type)
                const typeConfig = getTypeConfig(campaign.type)
                const statusConfig = getStatusConfig(campaign.status)
                return (
                  <tr key={campaign.id} className="hover:bg-card-hover">
                    <td className="px-4 py-4">
                      <p className="font-medium text-foreground">{campaign.name}</p>
                      {campaign.description && <p className="text-xs text-foreground-muted truncate max-w-[200px]">{campaign.description}</p>}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium ${typeConfig.bg} ${typeConfig.color}`}>
                        <TypeIcon className="h-3 w-3" />
                        {typeConfig.label}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 rounded-md text-xs font-medium capitalize ${statusConfig.bg} ${statusConfig.color}`}>
                        {campaign.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-foreground">{getAudienceLabel(campaign.target_audience)}</td>
                    <td className="px-4 py-4 text-sm font-medium text-foreground">{campaign.sent_count.toLocaleString()}</td>
                    <td className="px-4 py-4 text-sm font-medium text-green-400">{campaign.open_rate}%</td>
                    <td className="px-4 py-4 text-sm font-medium text-blue-400">{campaign.click_rate}%</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1">
                        {(campaign.status === 'active' || campaign.status === 'paused') && (
                          <button onClick={() => toggleCampaign(campaign)} className={`p-1.5 rounded-lg ${campaign.status === 'active' ? 'text-amber-400 hover:bg-amber-500/20' : 'text-green-400 hover:bg-green-500/20'}`}>
                            {campaign.status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                          </button>
                        )}
                        <button onClick={() => openEdit(campaign)} className="p-1.5 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover">
                          <Edit className="h-4 w-4" />
                        </button>
                        <button onClick={() => deleteCampaign(campaign.id)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/20">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Campaign Detail Modal */}
      {selectedCampaign && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedCampaign(null)}>
          <div className="bg-card border border-border rounded-xl w-full max-w-2xl shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${getTypeConfig(selectedCampaign.type).bg}`}>
                  {(() => { const Icon = getTypeIcon(selectedCampaign.type); return <Icon className={`h-5 w-5 ${getTypeConfig(selectedCampaign.type).color}`} /> })()}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{selectedCampaign.name}</h3>
                  <p className="text-sm text-foreground-muted">{getTypeConfig(selectedCampaign.type).label} Campaign</p>
                </div>
              </div>
              <button onClick={() => setSelectedCampaign(null)} className="p-1 rounded hover:bg-card-hover">
                <X className="h-5 w-5 text-foreground-muted" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              {selectedCampaign.description && (
                <p className="text-foreground-muted">{selectedCampaign.description}</p>
              )}
              <div className="grid grid-cols-4 gap-4">
                <div className="p-4 rounded-lg bg-card-hover text-center">
                  <p className="text-2xl font-bold text-foreground">{selectedCampaign.target_count.toLocaleString()}</p>
                  <p className="text-xs text-foreground-muted">Target</p>
                </div>
                <div className="p-4 rounded-lg bg-card-hover text-center">
                  <p className="text-2xl font-bold text-blue-400">{selectedCampaign.sent_count.toLocaleString()}</p>
                  <p className="text-xs text-foreground-muted">Sent</p>
                </div>
                <div className="p-4 rounded-lg bg-card-hover text-center">
                  <p className="text-2xl font-bold text-green-400">{selectedCampaign.open_rate}%</p>
                  <p className="text-xs text-foreground-muted">Open Rate</p>
                </div>
                <div className="p-4 rounded-lg bg-card-hover text-center">
                  <p className="text-2xl font-bold text-purple-400">{selectedCampaign.click_rate}%</p>
                  <p className="text-xs text-foreground-muted">Click Rate</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-card-hover">
                  <p className="text-xs text-foreground-muted mb-1">Status</p>
                  <span className={`px-2 py-1 rounded-md text-xs font-medium capitalize ${getStatusConfig(selectedCampaign.status).bg} ${getStatusConfig(selectedCampaign.status).color}`}>
                    {selectedCampaign.status}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-card-hover">
                  <p className="text-xs text-foreground-muted mb-1">Target Audience</p>
                  <p className="font-medium text-foreground flex items-center gap-1">
                    <Target className="h-4 w-4" />
                    {getAudienceLabel(selectedCampaign.target_audience)}
                  </p>
                </div>
                {selectedCampaign.scheduled_at && (
                  <div className="p-3 rounded-lg bg-card-hover">
                    <p className="text-xs text-foreground-muted mb-1">Scheduled</p>
                    <p className="font-medium text-foreground flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {new Date(selectedCampaign.scheduled_at).toLocaleString()}
                    </p>
                  </div>
                )}
                {selectedCampaign.started_at && (
                  <div className="p-3 rounded-lg bg-card-hover">
                    <p className="text-xs text-foreground-muted mb-1">Started</p>
                    <p className="font-medium text-foreground">{new Date(selectedCampaign.started_at).toLocaleString()}</p>
                  </div>
                )}
                {selectedCampaign.completed_at && (
                  <div className="p-3 rounded-lg bg-card-hover">
                    <p className="text-xs text-foreground-muted mb-1">Completed</p>
                    <p className="font-medium text-foreground">{new Date(selectedCampaign.completed_at).toLocaleString()}</p>
                  </div>
                )}
                <div className="p-3 rounded-lg bg-card-hover">
                  <p className="text-xs text-foreground-muted mb-1">Created</p>
                  <p className="font-medium text-foreground">{new Date(selectedCampaign.created_at).toLocaleString()}</p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <button onClick={() => { openEdit(selectedCampaign); setSelectedCampaign(null) }} className="px-4 py-2 border border-border rounded-lg text-foreground hover:bg-card-hover flex items-center gap-2">
                  <Edit className="h-4 w-4" /> Edit
                </button>
                {(selectedCampaign.status === 'active' || selectedCampaign.status === 'paused') && (
                  <button
                    onClick={() => { toggleCampaign(selectedCampaign); setSelectedCampaign(null) }}
                    className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
                      selectedCampaign.status === 'active' ? 'bg-amber-500/20 text-amber-400' : 'bg-green-500/20 text-green-400'
                    }`}
                  >
                    {selectedCampaign.status === 'active' ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Resume</>}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={closeModal}>
          <div className="bg-card border border-border rounded-xl w-full max-w-lg shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">
                {editingCampaign ? 'Edit Campaign' : 'Create Campaign'}
              </h2>
              <button onClick={closeModal} className="p-1 rounded hover:bg-card-hover">
                <X className="h-5 w-5 text-foreground-muted" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Campaign Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Welcome Series"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-foreground-muted"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of the campaign..."
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-foreground-muted resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Type</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['email', 'push', 'in_app'] as const).map(type => {
                      const Icon = getTypeIcon(type)
                      const config = getTypeConfig(type)
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setFormData({ ...formData, type })}
                          className={`p-3 rounded-lg border text-center ${
                            formData.type === type ? `border-primary ${config.bg}` : 'border-border hover:bg-card-hover'
                          }`}
                        >
                          <Icon className={`h-5 w-5 mx-auto mb-1 ${formData.type === type ? config.color : 'text-foreground-muted'}`} />
                          <span className={`text-xs ${formData.type === type ? config.color : 'text-foreground-muted'}`}>{config.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Target Audience</label>
                  <select
                    value={formData.target_audience}
                    onChange={(e) => setFormData({ ...formData, target_audience: e.target.value as typeof formData.target_audience })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  >
                    <option value="all">All Users</option>
                    <option value="free">Free Users</option>
                    <option value="pro">Pro Users</option>
                    <option value="premium">Premium Users</option>
                    <option value="inactive">Inactive (30 days)</option>
                    <option value="new">New Users (7 days)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Schedule (optional)</label>
                <input
                  type="datetime-local"
                  value={formData.scheduled_at}
                  onChange={(e) => setFormData({ ...formData, scheduled_at: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
                <p className="text-xs text-foreground-muted mt-1">Leave empty to save as draft</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-6 py-4 border-t border-border">
              <button onClick={closeModal} className="px-4 py-2 text-foreground-muted hover:text-foreground">
                Cancel
              </button>
              <button
                onClick={saveCampaign}
                disabled={saving || !formData.name}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? 'Saving...' : editingCampaign ? 'Update Campaign' : 'Create Campaign'}
                {!saving && <ArrowUpRight className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
