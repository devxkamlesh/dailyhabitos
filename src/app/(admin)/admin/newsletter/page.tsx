'use client'

import { useState, useEffect } from 'react'
import { 
  Mail, Users, Send, Plus, Search, Filter, Trash2, 
  RefreshCw, CheckCircle, XCircle, Clock, AlertCircle,
  BarChart3, TrendingUp, Eye, MousePointer, ChevronDown
} from 'lucide-react'

interface Subscriber {
  id: string
  email: string
  name: string | null
  status: 'active' | 'unsubscribed' | 'bounced' | 'complained'
  source: string
  subscribed_at: string
  unsubscribed_at: string | null
  emails_received: number
  emails_opened: number
  emails_clicked: number
  is_verified: boolean
}

interface Campaign {
  id: string
  name: string
  subject: string
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'cancelled'
  total_recipients: number
  emails_sent: number
  emails_opened: number
  emails_clicked: number
  created_at: string
  sent_at: string | null
}

interface Stats {
  total: number
  active: number
  unsubscribed: number
  bounced: number
}

export default function NewsletterPage() {
  const [activeTab, setActiveTab] = useState<'subscribers' | 'campaigns' | 'compose'>('subscribers')
  const [subscribers, setSubscribers] = useState<Subscriber[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, active: 0, unsubscribed: 0, bounced: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showCompose, setShowCompose] = useState(false)

  // Compose form state
  const [campaignName, setCampaignName] = useState('')
  const [subject, setSubject] = useState('')
  const [previewText, setPreviewText] = useState('')
  const [content, setContent] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    fetchSubscribers()
    fetchCampaigns()
  }, [statusFilter, search])

  const fetchSubscribers = async () => {
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        search,
        limit: '100'
      })
      const res = await fetch(`/api/admin/newsletter/subscribers?${params}`)
      const data = await res.json()
      setSubscribers(data.subscribers || [])
      setStats(data.stats || { total: 0, active: 0, unsubscribed: 0, bounced: 0 })
    } catch (error) {
      console.error('Error fetching subscribers:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchCampaigns = async () => {
    try {
      const res = await fetch('/api/admin/newsletter/campaigns')
      const data = await res.json()
      setCampaigns(data.campaigns || [])
    } catch (error) {
      console.error('Error fetching campaigns:', error)
    }
  }

  const deleteSubscriber = async (id: string) => {
    if (!confirm('Delete this subscriber?')) return
    
    try {
      await fetch('/api/admin/newsletter/subscribers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      })
      fetchSubscribers()
    } catch (error) {
      console.error('Error deleting subscriber:', error)
    }
  }

  const createCampaign = async () => {
    if (!campaignName || !subject || !content) {
      alert('Please fill all required fields')
      return
    }

    setSending(true)
    try {
      const res = await fetch('/api/admin/newsletter/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: campaignName,
          subject,
          preview_text: previewText,
          content_html: content,
          content_text: content.replace(/<[^>]*>/g, '')
        })
      })
      
      if (res.ok) {
        setCampaignName('')
        setSubject('')
        setPreviewText('')
        setContent('')
        setShowCompose(false)
        fetchCampaigns()
        alert('Campaign created successfully!')
      }
    } catch (error) {
      console.error('Error creating campaign:', error)
      alert('Failed to create campaign')
    } finally {
      setSending(false)
    }
  }

  const sendCampaign = async (id: string) => {
    if (!confirm('Send this campaign to all active subscribers?')) return

    try {
      const res = await fetch(`/api/admin/newsletter/campaigns/${id}/send`, {
        method: 'POST'
      })
      const data = await res.json()
      
      if (res.ok) {
        alert(`Campaign sent to ${data.sent} subscribers!`)
        fetchCampaigns()
      } else {
        alert(data.error || 'Failed to send campaign')
      }
    } catch (error) {
      console.error('Error sending campaign:', error)
      alert('Failed to send campaign')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-400 bg-green-500/10'
      case 'unsubscribed': return 'text-yellow-400 bg-yellow-500/10'
      case 'bounced': return 'text-red-400 bg-red-500/10'
      case 'draft': return 'text-gray-400 bg-gray-500/10'
      case 'sent': return 'text-green-400 bg-green-500/10'
      case 'sending': return 'text-blue-400 bg-blue-500/10'
      default: return 'text-gray-400 bg-gray-500/10'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle className="h-4 w-4" />
      case 'unsubscribed': return <XCircle className="h-4 w-4" />
      case 'bounced': return <AlertCircle className="h-4 w-4" />
      case 'sent': return <CheckCircle className="h-4 w-4" />
      case 'sending': return <Clock className="h-4 w-4 animate-spin" />
      default: return <Clock className="h-4 w-4" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Newsletter</h1>
          <p className="text-foreground-muted">Manage subscribers and send campaigns</p>
        </div>
        <button
          onClick={() => setShowCompose(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <Users className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.total}</p>
              <p className="text-sm text-foreground-muted">Total Subscribers</p>
            </div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-500/10 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.active}</p>
              <p className="text-sm text-foreground-muted">Active</p>
            </div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-500/10 rounded-lg">
              <XCircle className="h-5 w-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.unsubscribed}</p>
              <p className="text-sm text-foreground-muted">Unsubscribed</p>
            </div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-500/10 rounded-lg">
              <Send className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{campaigns.filter(c => c.status === 'sent').length}</p>
              <p className="text-sm text-foreground-muted">Campaigns Sent</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border">
        <button
          onClick={() => setActiveTab('subscribers')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'subscribers'
              ? 'border-primary text-primary'
              : 'border-transparent text-foreground-muted hover:text-foreground'
          }`}
        >
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Subscribers
          </div>
        </button>
        <button
          onClick={() => setActiveTab('campaigns')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'campaigns'
              ? 'border-primary text-primary'
              : 'border-transparent text-foreground-muted hover:text-foreground'
          }`}
        >
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Campaigns
          </div>
        </button>
      </div>

      {/* Subscribers Tab */}
      {activeTab === 'subscribers' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
              <input
                type="text"
                placeholder="Search by email or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-surface border border-border rounded-lg text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 bg-surface border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="unsubscribed">Unsubscribed</option>
              <option value="bounced">Bounced</option>
            </select>
            <button
              onClick={fetchSubscribers}
              className="p-2 bg-surface border border-border rounded-lg text-foreground-muted hover:text-foreground transition-colors"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
          </div>

          {/* Subscribers Table */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-surface border-b border-border">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">Email</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">Source</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">Subscribed</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-foreground-muted uppercase">Emails</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-foreground-muted uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-foreground-muted">
                        Loading...
                      </td>
                    </tr>
                  ) : subscribers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-foreground-muted">
                        No subscribers found
                      </td>
                    </tr>
                  ) : (
                    subscribers.map((sub) => (
                      <tr key={sub.id} className="hover:bg-surface/50">
                        <td className="px-4 py-3">
                          <div>
                            <p className="text-sm font-medium text-foreground">{sub.email}</p>
                            {sub.name && <p className="text-xs text-foreground-muted">{sub.name}</p>}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(sub.status)}`}>
                            {getStatusIcon(sub.status)}
                            {sub.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-foreground-muted capitalize">{sub.source}</td>
                        <td className="px-4 py-3 text-sm text-foreground-muted">
                          {new Date(sub.subscribed_at).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3 text-xs text-foreground-muted">
                            <span className="flex items-center gap-1">
                              <Mail className="h-3 w-3" /> {sub.emails_received}
                            </span>
                            <span className="flex items-center gap-1">
                              <Eye className="h-3 w-3" /> {sub.emails_opened}
                            </span>
                            <span className="flex items-center gap-1">
                              <MousePointer className="h-3 w-3" /> {sub.emails_clicked}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => deleteSubscriber(sub.id)}
                            className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Campaigns Tab */}
      {activeTab === 'campaigns' && (
        <div className="space-y-4">
          {campaigns.length === 0 ? (
            <div className="bg-card border border-border rounded-xl p-8 text-center">
              <Mail className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">No campaigns yet</h3>
              <p className="text-foreground-muted mb-4">Create your first newsletter campaign</p>
              <button
                onClick={() => setShowCompose(true)}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors"
              >
                Create Campaign
              </button>
            </div>
          ) : (
            <div className="grid gap-4">
              {campaigns.map((campaign) => (
                <div key={campaign.id} className="bg-card border border-border rounded-xl p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-foreground">{campaign.name}</h3>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(campaign.status)}`}>
                          {getStatusIcon(campaign.status)}
                          {campaign.status}
                        </span>
                      </div>
                      <p className="text-sm text-foreground-muted mb-3">{campaign.subject}</p>
                      <div className="flex items-center gap-4 text-xs text-foreground-muted">
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" /> {campaign.total_recipients} recipients
                        </span>
                        {campaign.status === 'sent' && (
                          <>
                            <span className="flex items-center gap-1">
                              <Send className="h-3 w-3" /> {campaign.emails_sent} sent
                            </span>
                            <span className="flex items-center gap-1">
                              <Eye className="h-3 w-3" /> {campaign.emails_opened} opened
                            </span>
                            <span className="flex items-center gap-1">
                              <MousePointer className="h-3 w-3" /> {campaign.emails_clicked} clicked
                            </span>
                          </>
                        )}
                        <span>
                          {campaign.sent_at 
                            ? `Sent ${new Date(campaign.sent_at).toLocaleDateString()}`
                            : `Created ${new Date(campaign.created_at).toLocaleDateString()}`
                          }
                        </span>
                      </div>
                    </div>
                    {campaign.status === 'draft' && (
                      <button
                        onClick={() => sendCampaign(campaign.id)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-primary text-white text-sm rounded-lg hover:bg-primary-hover transition-colors"
                      >
                        <Send className="h-4 w-4" />
                        Send
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Compose Modal */}
      {showCompose && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
            <div className="p-6 border-b border-border">
              <h2 className="text-xl font-bold text-foreground">Create Campaign</h2>
              <p className="text-sm text-foreground-muted">Compose a new newsletter to send to subscribers</p>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Campaign Name *</label>
                <input
                  type="text"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  placeholder="e.g., December Newsletter"
                  className="w-full px-4 py-2 bg-surface border border-border rounded-lg text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Subject Line *</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., 🎉 New Features This Month!"
                  className="w-full px-4 py-2 bg-surface border border-border rounded-lg text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Preview Text</label>
                <input
                  type="text"
                  value={previewText}
                  onChange={(e) => setPreviewText(e.target.value)}
                  placeholder="Brief preview shown in inbox..."
                  className="w-full px-4 py-2 bg-surface border border-border rounded-lg text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Content (HTML) *</label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="<h1>Hello!</h1><p>Your newsletter content here...</p>"
                  rows={10}
                  className="w-full px-4 py-2 bg-surface border border-border rounded-lg text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50 font-mono text-sm"
                />
              </div>
              <div className="bg-surface/50 border border-border rounded-lg p-3">
                <p className="text-sm text-foreground-muted">
                  <strong className="text-foreground">Recipients:</strong> {stats.active} active subscribers
                </p>
              </div>
            </div>
            <div className="p-6 border-t border-border flex justify-end gap-3">
              <button
                onClick={() => setShowCompose(false)}
                className="px-4 py-2 text-foreground-muted hover:text-foreground transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={createCampaign}
                disabled={sending}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
              >
                {sending ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Create Campaign
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
