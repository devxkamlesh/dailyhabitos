'use client'

import { useEffect, useState } from 'react'
import { Code, Plus, Search, Edit, Trash2, X, RefreshCw, Save, ToggleLeft, ToggleRight, Copy, CheckCircle, AlertTriangle, ExternalLink } from 'lucide-react'

interface TrackingCode {
  id: string
  name: string
  code_type: 'google_analytics' | 'google_tag_manager' | 'google_ads' | 'google_search_console' | 'facebook_pixel' | 'custom'
  tracking_id: string | null
  script_code: string | null
  placement: 'head' | 'body_start' | 'body_end'
  is_active: boolean
  created_at: string
  updated_at: string
}

const codeTypeLabels: Record<string, { label: string; color: string; icon: string; placeholder: string; help: string }> = {
  google_analytics: { 
    label: 'Google Analytics', 
    color: 'bg-orange-500/20 text-orange-400',
    icon: '📊',
    placeholder: 'G-XXXXXXXXXX',
    help: 'Get from Google Analytics > Admin > Data Streams > Measurement ID'
  },
  google_tag_manager: { 
    label: 'Google Tag Manager', 
    color: 'bg-blue-500/20 text-blue-400',
    icon: '🏷️',
    placeholder: 'GTM-XXXXXXX',
    help: 'Get from Tag Manager > Container ID'
  },
  google_ads: { 
    label: 'Google Ads', 
    color: 'bg-yellow-500/20 text-yellow-400',
    icon: '📢',
    placeholder: 'AW-XXXXXXXXX or ca-pub-XXXXXXXX',
    help: 'Get from Google Ads > Tools > Conversions or AdSense Publisher ID'
  },
  google_search_console: { 
    label: 'Google Search Console', 
    color: 'bg-green-500/20 text-green-400',
    icon: '🔍',
    placeholder: 'google-site-verification=XXXXX',
    help: 'Get from Search Console > Settings > Ownership verification > HTML tag'
  },
  facebook_pixel: { 
    label: 'Facebook Pixel', 
    color: 'bg-indigo-500/20 text-indigo-400',
    icon: '📘',
    placeholder: 'XXXXXXXXXXXXXXXX',
    help: 'Get from Meta Events Manager > Pixel ID'
  },
  custom: { 
    label: 'Custom Script', 
    color: 'bg-purple-500/20 text-purple-400',
    icon: '⚙️',
    placeholder: '',
    help: 'Add any custom tracking script'
  },
}

export default function TrackingCodesPage() {
  const [codes, setCodes] = useState<TrackingCode[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingCode, setEditingCode] = useState<TrackingCode | null>(null)
  const [saving, setSaving] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    code_type: 'google_analytics' as TrackingCode['code_type'],
    tracking_id: '',
    script_code: '',
    placement: 'head' as TrackingCode['placement'],
    is_active: true,
  })

  useEffect(() => {
    fetchCodes()
  }, [])

  async function fetchCodes() {
    try {
      const res = await fetch('/api/admin/tracking-codes')
      const data = await res.json()
      if (data.success) setCodes(data.data || [])
    } catch (error) {
      console.error('Failed to fetch tracking codes:', error)
    } finally {
      setLoading(false)
    }
  }

  async function saveCode() {
    setSaving(true)
    try {
      const url = editingCode ? `/api/admin/tracking-codes/${editingCode.id}` : '/api/admin/tracking-codes'
      const method = editingCode ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        fetchCodes()
        closeModal()
      }
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(code: TrackingCode) {
    try {
      await fetch(`/api/admin/tracking-codes/${code.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !code.is_active }),
      })
      setCodes(codes.map(c => c.id === code.id ? { ...c, is_active: !c.is_active } : c))
    } catch (error) {
      console.error('Failed to toggle:', error)
    }
  }

  async function deleteCode(id: string) {
    if (!confirm('Are you sure you want to delete this tracking code?')) return
    try {
      await fetch(`/api/admin/tracking-codes/${id}`, { method: 'DELETE' })
      setCodes(codes.filter(c => c.id !== id))
    } catch (error) {
      console.error('Failed to delete:', error)
    }
  }

  function openEdit(code: TrackingCode) {
    setEditingCode(code)
    setFormData({
      name: code.name,
      code_type: code.code_type,
      tracking_id: code.tracking_id || '',
      script_code: code.script_code || '',
      placement: code.placement,
      is_active: code.is_active,
    })
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingCode(null)
    setFormData({
      name: '',
      code_type: 'google_analytics',
      tracking_id: '',
      script_code: '',
      placement: 'head',
      is_active: true,
    })
  }

  function copyToClipboard(text: string, id: string) {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const filteredCodes = codes.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.tracking_id?.toLowerCase().includes(search.toLowerCase())
  )

  const stats = {
    total: codes.length,
    active: codes.filter(c => c.is_active).length,
    inactive: codes.filter(c => !c.is_active).length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Code className="h-7 w-7 text-primary" />
            Tracking Codes
          </h1>
          <p className="text-foreground-muted">Manage Google Analytics, GSC, Ads, and other tracking scripts</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchCodes} className="p-2 border border-border rounded-lg hover:bg-card-hover">
            <RefreshCw className="h-4 w-4" />
          </button>
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
            <Plus className="h-4 w-4" />
            Add Code
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-foreground-muted">Total Codes</p>
            <Code className="h-4 w-4 text-foreground-muted" />
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-foreground-muted">Active</p>
            <CheckCircle className="h-4 w-4 text-green-400" />
          </div>
          <p className="text-2xl font-bold text-green-400">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-foreground-muted">Inactive</p>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400">{stats.inactive}</p>
        </div>
      </div>

      {/* Quick Add Buttons */}
      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="text-sm font-medium text-foreground mb-3">Quick Add</h3>
        <div className="flex flex-wrap gap-2">
          {Object.entries(codeTypeLabels).map(([type, info]) => (
            <button
              key={type}
              onClick={() => {
                setFormData({ ...formData, code_type: type as any, name: info.label })
                setShowModal(true)
              }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${info.color} hover:opacity-80 transition-opacity`}
            >
              {info.icon} {info.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
        <input
          type="text"
          placeholder="Search tracking codes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">
                {editingCode ? 'Edit Tracking Code' : 'Add Tracking Code'}
              </h2>
              <button onClick={closeModal} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Google Analytics Production"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Type</label>
                <select
                  value={formData.code_type}
                  onChange={(e) => setFormData({ ...formData, code_type: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {Object.entries(codeTypeLabels).map(([type, info]) => (
                    <option key={type} value={type}>{info.icon} {info.label}</option>
                  ))}
                </select>
                <p className="text-xs text-foreground-muted mt-1">
                  {codeTypeLabels[formData.code_type]?.help}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Tracking ID</label>
                <input
                  type="text"
                  value={formData.tracking_id}
                  onChange={(e) => setFormData({ ...formData, tracking_id: e.target.value })}
                  placeholder={codeTypeLabels[formData.code_type]?.placeholder}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary font-mono"
                />
              </div>

              {formData.code_type === 'custom' && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Custom Script Code</label>
                  <textarea
                    value={formData.script_code}
                    onChange={(e) => setFormData({ ...formData, script_code: e.target.value })}
                    rows={6}
                    placeholder="<script>...</script>"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Placement</label>
                <select
                  value={formData.placement}
                  onChange={(e) => setFormData({ ...formData, placement: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="head">Head (recommended)</option>
                  <option value="body_start">Body Start</option>
                  <option value="body_end">Body End</option>
                </select>
              </div>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="rounded border-border"
                />
                <span className="text-sm text-foreground">Active (inject into pages)</span>
              </label>

              <div className="flex justify-end gap-2 pt-4">
                <button onClick={closeModal} className="px-4 py-2 text-foreground-muted hover:text-foreground">
                  Cancel
                </button>
                <button
                  onClick={saveCode}
                  disabled={saving || !formData.name}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Codes List */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="h-6 w-48 bg-card-hover rounded mb-2" />
              <div className="h-4 w-32 bg-card-hover rounded" />
            </div>
          ))}
        </div>
      ) : filteredCodes.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Code className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted mb-4">No tracking codes found</p>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
            Add First Code
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCodes.map((code) => {
            const typeInfo = codeTypeLabels[code.code_type]
            return (
              <div key={code.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">{typeInfo?.icon}</span>
                      <h3 className="font-semibold text-foreground">{code.name}</h3>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${typeInfo?.color}`}>
                        {typeInfo?.label}
                      </span>
                      {!code.is_active && (
                        <span className="px-2 py-0.5 rounded text-xs bg-red-500/20 text-red-400">Inactive</span>
                      )}
                    </div>
                    
                    {code.tracking_id && (
                      <div className="flex items-center gap-2 mt-2">
                        <code className="text-sm text-primary bg-primary/10 px-2 py-1 rounded font-mono">
                          {code.tracking_id}
                        </code>
                        <button
                          onClick={() => copyToClipboard(code.tracking_id!, code.id)}
                          className="p-1 text-foreground-muted hover:text-foreground"
                        >
                          {copiedId === code.id ? (
                            <CheckCircle className="h-4 w-4 text-green-400" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-4 mt-2 text-xs text-foreground-muted">
                      <span>Placement: {code.placement}</span>
                      <span>Updated: {new Date(code.updated_at).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleActive(code)}
                      className="p-2 rounded-lg hover:bg-card-hover"
                      title={code.is_active ? 'Deactivate' : 'Activate'}
                    >
                      {code.is_active ? (
                        <ToggleRight className="h-5 w-5 text-green-400" />
                      ) : (
                        <ToggleLeft className="h-5 w-5 text-foreground-muted" />
                      )}
                    </button>
                    <button
                      onClick={() => openEdit(code)}
                      className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteCode(code.id)}
                      className="p-2 rounded-lg text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Help Section */}
      <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4">
        <div className="flex items-start gap-3">
          <ExternalLink className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-blue-400 mb-2">How to get tracking IDs</h3>
            <ul className="text-sm text-foreground-muted space-y-1">
              <li>• <strong>Google Analytics:</strong> Admin → Data Streams → Select stream → Measurement ID (G-XXXXXXXX)</li>
              <li>• <strong>Google Tag Manager:</strong> Container → Container ID (GTM-XXXXXXX)</li>
              <li>• <strong>Google Ads:</strong> Tools → Conversions → Conversion ID (AW-XXXXXXXX)</li>
              <li>• <strong>Google Search Console:</strong> Settings → Ownership verification → HTML tag</li>
              <li>• <strong>AdSense:</strong> Account → Publisher ID (ca-pub-XXXXXXXX)</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
