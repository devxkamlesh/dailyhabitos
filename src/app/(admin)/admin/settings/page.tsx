'use client'

import { useEffect, useState } from 'react'
import { Settings, Save, Plus, Search, Edit, Trash2, X, RefreshCw, Server, Globe, Shield, Zap, Clock, Database, Code, CheckCircle, AlertTriangle, ToggleLeft, ToggleRight, Copy, ExternalLink, Eye, EyeOff } from 'lucide-react'

interface SystemSetting {
  id: string
  key: string
  value: string
  description: string | null
  category: string
  is_public: boolean
  updated_at: string
  updated_by: string | null
}

interface EnvInfo {
  nodeEnv: string
  vercelEnv: string | null
  region: string | null
  appVersion: string
}

const categoryIcons: Record<string, typeof Settings> = {
  general: Settings,
  features: Zap,
  limits: Shield,
  rewards: Globe,
  billing: Database,
  notifications: Clock,
}

const categoryDescriptions: Record<string, string> = {
  general: 'Core application settings',
  features: 'Feature toggles and flags',
  limits: 'Rate limits and quotas',
  rewards: 'Gamification settings',
  billing: 'Payment and subscription config',
  notifications: 'Alert and notification settings',
}

export default function SystemSettingsPage() {
  const [settings, setSettings] = useState<SystemSetting[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingSetting, setEditingSetting] = useState<SystemSetting | null>(null)
  const [saving, setSaving] = useState(false)
  const [editingInline, setEditingInline] = useState<string | null>(null)
  const [inlineValue, setInlineValue] = useState('')
  const [showValues, setShowValues] = useState<Set<string>>(new Set())
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    key: '',
    value: '',
    description: '',
    category: 'general',
    is_public: false,
  })

  const envInfo: EnvInfo = {
    nodeEnv: process.env.NODE_ENV || 'development',
    vercelEnv: null,
    region: null,
    appVersion: '1.0.0',
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  async function fetchSettings() {
    try {
      const res = await fetch('/api/admin/settings')
      const data = await res.json()
      if (data.success) setSettings(data.data || [])
    } catch (error) {
      console.error('Failed to fetch settings:', error)
    } finally {
      setLoading(false)
    }
  }

  async function saveSetting() {
    setSaving(true)
    try {
      const url = editingSetting ? `/api/admin/settings/${editingSetting.id}` : '/api/admin/settings'
      const method = editingSetting ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        fetchSettings()
        closeModal()
      }
    } finally {
      setSaving(false)
    }
  }

  async function updateInline(setting: SystemSetting) {
    setSaving(true)
    try {
      await fetch(`/api/admin/settings/${setting.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: inlineValue }),
      })
      setSettings(settings.map(s => s.id === setting.id ? { ...s, value: inlineValue } : s))
      setEditingInline(null)
    } finally {
      setSaving(false)
    }
  }

  async function toggleBooleanSetting(setting: SystemSetting) {
    const newValue = setting.value === 'true' ? 'false' : 'true'
    setSaving(true)
    try {
      await fetch(`/api/admin/settings/${setting.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: newValue }),
      })
      setSettings(settings.map(s => s.id === setting.id ? { ...s, value: newValue } : s))
    } finally {
      setSaving(false)
    }
  }

  async function deleteSetting(id: string) {
    if (!confirm('Are you sure you want to delete this setting?')) return
    try {
      await fetch(`/api/admin/settings/${id}`, { method: 'DELETE' })
      setSettings(settings.filter(s => s.id !== id))
    } catch (error) {
      console.error('Failed to delete setting:', error)
    }
  }

  function openEdit(setting: SystemSetting) {
    setEditingSetting(setting)
    setFormData({
      key: setting.key,
      value: setting.value,
      description: setting.description || '',
      category: setting.category,
      is_public: setting.is_public,
    })
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingSetting(null)
    setFormData({ key: '', value: '', description: '', category: 'general', is_public: false })
  }

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  function toggleShowValue(key: string) {
    setShowValues(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function isBooleanSetting(value: string): boolean {
    return value === 'true' || value === 'false'
  }

  function isSensitiveSetting(key: string): boolean {
    const sensitivePatterns = ['SECRET', 'KEY', 'PASSWORD', 'TOKEN', 'API_KEY']
    return sensitivePatterns.some(p => key.toUpperCase().includes(p))
  }

  const categories = [...new Set(settings.map(s => s.category))]
  const filteredSettings = settings.filter(s =>
    (s.key.toLowerCase().includes(search.toLowerCase()) || s.description?.toLowerCase().includes(search.toLowerCase())) &&
    (!categoryFilter || s.category === categoryFilter)
  )

  const groupedSettings = filteredSettings.reduce((acc, setting) => {
    if (!acc[setting.category]) acc[setting.category] = []
    acc[setting.category].push(setting)
    return acc
  }, {} as Record<string, SystemSetting[]>)

  const stats = {
    total: settings.length,
    public: settings.filter(s => s.is_public).length,
    private: settings.filter(s => !s.is_public).length,
    categories: categories.length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Settings className="h-7 w-7 text-primary" />
            System Configuration
          </h1>
          <p className="text-foreground-muted">Manage application settings and environment</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchSettings} className="p-2 border border-border rounded-lg hover:bg-card-hover">
            <RefreshCw className="h-4 w-4" />
          </button>
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
            <Plus className="h-4 w-4" />
            Add Setting
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-foreground-muted">Total Settings</p>
            <Settings className="h-4 w-4 text-foreground-muted" />
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-foreground-muted">Public</p>
            <Globe className="h-4 w-4 text-green-400" />
          </div>
          <p className="text-2xl font-bold text-green-400">{stats.public}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-foreground-muted">Private</p>
            <Shield className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400">{stats.private}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-foreground-muted">Categories</p>
            <Zap className="h-4 w-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-blue-400">{stats.categories}</p>
        </div>
      </div>

      {/* Environment Info */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 bg-card-hover border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Server className="h-5 w-5 text-primary" />
            Environment
          </h2>
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${envInfo.nodeEnv === 'production' ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400'}`}>
            {envInfo.nodeEnv}
          </span>
        </div>
        <div className="p-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-foreground-muted mb-1">Node Environment</p>
            <p className="text-sm font-medium text-foreground">{envInfo.nodeEnv}</p>
          </div>
          <div>
            <p className="text-xs text-foreground-muted mb-1">App Version</p>
            <p className="text-sm font-medium text-foreground">{envInfo.appVersion}</p>
          </div>
          <div>
            <p className="text-xs text-foreground-muted mb-1">Framework</p>
            <p className="text-sm font-medium text-foreground">Next.js 16</p>
          </div>
          <div>
            <p className="text-xs text-foreground-muted mb-1">Database</p>
            <p className="text-sm font-medium text-foreground">Supabase PostgreSQL</p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <a href="/admin/database" className="rounded-xl border border-border bg-card p-4 hover:border-primary/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <Database className="h-5 w-5 text-blue-400" />
            </div>
            <h3 className="font-semibold text-foreground">Database</h3>
          </div>
          <p className="text-sm text-foreground-muted">View tables and data</p>
        </a>
        <a href="/admin/health" className="rounded-xl border border-border bg-card p-4 hover:border-primary/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-green-500/20">
              <CheckCircle className="h-5 w-5 text-green-400" />
            </div>
            <h3 className="font-semibold text-foreground">Health</h3>
          </div>
          <p className="text-sm text-foreground-muted">System status and metrics</p>
        </a>
        <a href="/admin/api-logs" className="rounded-xl border border-border bg-card p-4 hover:border-primary/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-purple-500/20">
              <Code className="h-5 w-5 text-purple-400" />
            </div>
            <h3 className="font-semibold text-foreground">API Logs</h3>
          </div>
          <p className="text-sm text-foreground-muted">Request and error logs</p>
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input type="text" placeholder="Search settings..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-4 py-2 rounded-lg border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
          <option value="">All Categories</option>
          {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
        </select>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">{editingSetting ? 'Edit Setting' : 'Add Setting'}</h2>
              <button onClick={closeModal} className="text-foreground-muted hover:text-foreground"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Key</label>
                <input type="text" value={formData.key} onChange={(e) => setFormData({ ...formData, key: e.target.value.toUpperCase().replace(/\s/g, '_') })} placeholder="SETTING_KEY" disabled={!!editingSetting} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Value</label>
                <textarea value={formData.value} onChange={(e) => setFormData({ ...formData, value: e.target.value })} rows={3} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                <input type="text" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Category</label>
                <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
                  <option value="general">General</option>
                  <option value="features">Features</option>
                  <option value="limits">Limits</option>
                  <option value="rewards">Rewards</option>
                  <option value="billing">Billing</option>
                  <option value="notifications">Notifications</option>
                </select>
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={formData.is_public} onChange={(e) => setFormData({ ...formData, is_public: e.target.checked })} className="rounded border-border" />
                <span className="text-sm text-foreground">Public (visible to clients)</span>
              </label>
              <div className="flex justify-end gap-2 pt-4">
                <button onClick={closeModal} className="px-4 py-2 text-foreground-muted hover:text-foreground">Cancel</button>
                <button onClick={saveSetting} disabled={saving || !formData.key || !formData.value} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50">
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings List */}
      {loading ? (
        <div className="space-y-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="h-6 w-32 bg-card-hover rounded mb-4" />
              <div className="space-y-3">{[...Array(3)].map((_, j) => <div key={j} className="h-12 bg-card-hover rounded" />)}</div>
            </div>
          ))}
        </div>
      ) : Object.keys(groupedSettings).length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Settings className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted">No settings found</p>
          <button onClick={() => setShowModal(true)} className="mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">Add First Setting</button>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedSettings).map(([category, categorySettings]) => {
            const Icon = categoryIcons[category] || Settings
            return (
              <div key={category} className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="px-6 py-4 bg-card-hover border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Icon className="h-5 w-5 text-primary" />
                    <div>
                      <h2 className="text-lg font-semibold text-foreground capitalize">{category}</h2>
                      <p className="text-xs text-foreground-muted">{categoryDescriptions[category] || ''}</p>
                    </div>
                  </div>
                  <span className="text-sm text-foreground-muted">{categorySettings.length} settings</span>
                </div>
                <div className="divide-y divide-border">
                  {categorySettings.map((setting) => {
                    const isBoolean = isBooleanSetting(setting.value)
                    const isSensitive = isSensitiveSetting(setting.key)
                    const isValueVisible = showValues.has(setting.key)
                    
                    return (
                      <div key={setting.id} className="px-6 py-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <code className="text-sm font-medium text-foreground">{setting.key}</code>
                              {setting.is_public && <span className="px-1.5 py-0.5 rounded text-xs bg-green-500/20 text-green-400">public</span>}
                              {isSensitive && <span className="px-1.5 py-0.5 rounded text-xs bg-red-500/20 text-red-400">sensitive</span>}
                            </div>
                            {setting.description && <p className="text-sm text-foreground-muted mb-2">{setting.description}</p>}
                            
                            {editingInline === setting.id ? (
                              <div className="flex items-center gap-2">
                                <input type="text" value={inlineValue} onChange={(e) => setInlineValue(e.target.value)} className="flex-1 px-3 py-1.5 rounded border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" autoFocus />
                                <button onClick={() => updateInline(setting)} disabled={saving} className="px-3 py-1.5 bg-primary text-white rounded text-sm hover:bg-primary/90">Save</button>
                                <button onClick={() => setEditingInline(null)} className="px-3 py-1.5 text-foreground-muted hover:text-foreground text-sm">Cancel</button>
                              </div>
                            ) : isBoolean ? (
                              <button onClick={() => toggleBooleanSetting(setting)} disabled={saving} className="flex items-center gap-2">
                                {setting.value === 'true' ? (
                                  <ToggleRight className="h-6 w-6 text-green-400" />
                                ) : (
                                  <ToggleLeft className="h-6 w-6 text-foreground-muted" />
                                )}
                                <span className={`text-sm font-medium ${setting.value === 'true' ? 'text-green-400' : 'text-foreground-muted'}`}>
                                  {setting.value === 'true' ? 'Enabled' : 'Disabled'}
                                </span>
                              </button>
                            ) : (
                              <div className="flex items-center gap-2">
                                <code className="text-sm text-primary bg-primary/10 px-2 py-1 rounded">
                                  {isSensitive && !isValueVisible ? '••••••••' : (setting.value.length > 100 ? setting.value.slice(0, 100) + '...' : setting.value)}
                                </code>
                                {isSensitive && (
                                  <button onClick={() => toggleShowValue(setting.key)} className="p-1 text-foreground-muted hover:text-foreground">
                                    {isValueVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                  </button>
                                )}
                                <button onClick={() => copyToClipboard(setting.value, setting.key)} className="p-1 text-foreground-muted hover:text-foreground">
                                  {copiedKey === setting.key ? <CheckCircle className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                                </button>
                              </div>
                            )}
                          </div>
                          {editingInline !== setting.id && !isBoolean && (
                            <div className="flex items-center gap-1">
                              <button onClick={() => { setEditingInline(setting.id); setInlineValue(setting.value) }} className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover">
                                <Edit className="h-4 w-4" />
                              </button>
                              <button onClick={() => deleteSetting(setting.id)} className="p-2 rounded-lg text-red-400 hover:bg-red-500/20">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                          {!isBoolean && editingInline !== setting.id && (
                            <div className="flex items-center gap-1">
                              <button onClick={() => openEdit(setting)} className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover">
                                <ExternalLink className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Info */}
      <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-blue-400">Configuration Tips</h3>
            <p className="text-sm text-foreground-muted">Boolean settings (true/false) can be toggled directly. Sensitive settings are masked by default. Use categories to organize related settings.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
