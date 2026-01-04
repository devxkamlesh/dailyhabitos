'use client'

import { useEffect, useState } from 'react'
import { Flag, Plus, Search, ToggleLeft, ToggleRight, Trash2, Edit, Save, X } from 'lucide-react'

interface FeatureFlag {
  id: string
  key: string
  name: string
  description: string | null
  is_enabled: boolean
  rollout_percentage: number
  allowed_plans: string[]
  created_at: string
  updated_at: string
}

export default function FeatureFlagsPage() {
  const [flags, setFlags] = useState<FeatureFlag[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState<string | null>(null)

  const [newFlag, setNewFlag] = useState({
    key: '',
    name: '',
    description: '',
    is_enabled: false,
    rollout_percentage: 100,
    allowed_plans: ['free', 'pro', 'premium'],
  })

  useEffect(() => {
    fetchFlags()
  }, [])

  async function fetchFlags() {
    try {
      const res = await fetch('/api/admin/feature-flags')
      const data = await res.json()
      if (data.success) setFlags(data.data || [])
    } catch (error) {
      console.error('Failed to fetch flags:', error)
    } finally {
      setLoading(false)
    }
  }

  async function toggleFlag(flag: FeatureFlag) {
    setSaving(flag.id)
    try {
      await fetch(`/api/admin/feature-flags/${flag.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_enabled: !flag.is_enabled }),
      })
      setFlags(flags.map(f => f.id === flag.id ? { ...f, is_enabled: !f.is_enabled } : f))
    } finally {
      setSaving(null)
    }
  }

  async function createFlag() {
    if (!newFlag.key || !newFlag.name) return
    setSaving('new')
    try {
      const res = await fetch('/api/admin/feature-flags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newFlag),
      })
      const data = await res.json()
      if (data.success) {
        setFlags([...flags, data.data])
        setShowCreate(false)
        setNewFlag({ key: '', name: '', description: '', is_enabled: false, rollout_percentage: 100, allowed_plans: ['free', 'pro', 'premium'] })
      }
    } finally {
      setSaving(null)
    }
  }

  async function deleteFlag(id: string) {
    if (!confirm('Are you sure you want to delete this feature flag?')) return
    setSaving(id)
    try {
      await fetch(`/api/admin/feature-flags/${id}`, { method: 'DELETE' })
      setFlags(flags.filter(f => f.id !== id))
    } finally {
      setSaving(null)
    }
  }

  const filteredFlags = flags.filter(f =>
    f.key.toLowerCase().includes(search.toLowerCase()) ||
    f.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Feature Flags</h1>
          <p className="text-foreground-muted">Control feature rollouts and A/B testing</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Flag
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
        <input
          type="text"
          placeholder="Search flags..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Create Feature Flag</h2>
              <button onClick={() => setShowCreate(false)} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Key</label>
                <input
                  type="text"
                  value={newFlag.key}
                  onChange={(e) => setNewFlag({ ...newFlag, key: e.target.value.toLowerCase().replace(/\s/g, '_') })}
                  placeholder="feature_key"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Name</label>
                <input
                  type="text"
                  value={newFlag.name}
                  onChange={(e) => setNewFlag({ ...newFlag, name: e.target.value })}
                  placeholder="Feature Name"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                <textarea
                  value={newFlag.description}
                  onChange={(e) => setNewFlag({ ...newFlag, description: e.target.value })}
                  placeholder="What does this flag control?"
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Rollout %</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={newFlag.rollout_percentage}
                  onChange={(e) => setNewFlag({ ...newFlag, rollout_percentage: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Allowed Plans</label>
                <div className="flex gap-2">
                  {['free', 'pro', 'premium'].map((plan) => (
                    <label key={plan} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={newFlag.allowed_plans.includes(plan)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setNewFlag({ ...newFlag, allowed_plans: [...newFlag.allowed_plans, plan] })
                          } else {
                            setNewFlag({ ...newFlag, allowed_plans: newFlag.allowed_plans.filter(p => p !== plan) })
                          }
                        }}
                        className="rounded border-border"
                      />
                      <span className="text-sm text-foreground capitalize">{plan}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 text-foreground-muted hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={createFlag}
                  disabled={saving === 'new' || !newFlag.key || !newFlag.name}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  {saving === 'new' ? 'Creating...' : 'Create Flag'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Flags List */}
      <div className="space-y-4">
        {loading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="h-6 w-48 bg-card-hover rounded mb-2" />
              <div className="h-4 w-96 bg-card-hover rounded" />
            </div>
          ))
        ) : filteredFlags.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-12 text-center">
            <Flag className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
            <p className="text-foreground-muted">No feature flags found</p>
          </div>
        ) : (
          filteredFlags.map((flag) => (
            <div key={flag.id} className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-foreground">{flag.name}</h3>
                    <code className="px-2 py-0.5 rounded bg-card-hover text-xs text-foreground-muted">{flag.key}</code>
                  </div>
                  {flag.description && (
                    <p className="text-sm text-foreground-muted mt-1">{flag.description}</p>
                  )}
                  <div className="flex items-center gap-4 mt-3">
                    <span className="text-xs text-foreground-muted">
                      Rollout: <span className="text-foreground">{flag.rollout_percentage}%</span>
                    </span>
                    <span className="text-xs text-foreground-muted">
                      Plans: <span className="text-foreground">{flag.allowed_plans.join(', ')}</span>
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleFlag(flag)}
                    disabled={saving === flag.id}
                    className={`p-2 rounded-lg transition-colors ${
                      flag.is_enabled
                        ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                        : 'bg-gray-500/20 text-gray-400 hover:bg-gray-500/30'
                    }`}
                  >
                    {flag.is_enabled ? <ToggleRight className="h-6 w-6" /> : <ToggleLeft className="h-6 w-6" />}
                  </button>
                  <button
                    onClick={() => deleteFlag(flag.id)}
                    disabled={saving === flag.id}
                    className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
