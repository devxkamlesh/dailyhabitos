'use client'

import { useEffect, useState } from 'react'
import { Award, Plus, Search, Edit, Trash2, Eye, EyeOff, X, Coins, Zap, Flame, Star, Target, Sparkles, Brain, Briefcase, Crown, type LucideIcon } from 'lucide-react'

// Icon options for badges
const iconOptions: { value: string; label: string; icon: LucideIcon; color: string }[] = [
  { value: 'flame', label: 'Flame (Streak)', icon: Flame, color: 'text-orange-500' },
  { value: 'star', label: 'Star (Level)', icon: Star, color: 'text-yellow-500' },
  { value: 'target', label: 'Target (Habits)', icon: Target, color: 'text-green-500' },
  { value: 'sparkles', label: 'Sparkles (Perfect)', icon: Sparkles, color: 'text-pink-500' },
  { value: 'brain', label: 'Brain (Focus)', icon: Brain, color: 'text-cyan-500' },
  { value: 'briefcase', label: 'Briefcase (Pro)', icon: Briefcase, color: 'text-purple-500' },
  { value: 'crown', label: 'Crown (Premium)', icon: Crown, color: 'text-amber-500' },
  { value: 'award', label: 'Award (Special)', icon: Award, color: 'text-blue-500' },
]

const getIconComponent = (iconName: string) => {
  const found = iconOptions.find(i => i.value === iconName)
  return found || iconOptions[0]
}

interface Badge {
  id: string
  key: string
  name: string
  description: string | null
  icon: string | null
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  category: string | null
  requirement_type: string | null
  requirement_value: number | null
  xp_reward: number
  coin_reward: number
  is_active: boolean
  sort_order: number
  created_at: string
}

export default function BadgesPage() {
  const [badges, setBadges] = useState<Badge[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingBadge, setEditingBadge] = useState<Badge | null>(null)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    key: '',
    name: '',
    description: '',
    icon: 'flame',
    rarity: 'common' as 'common' | 'rare' | 'epic' | 'legendary',
    category: 'streak',
    requirement_type: 'streak',
    requirement_value: 7,
    xp_reward: 50,
    coin_reward: 25,
    is_active: true,
    sort_order: 0,
  })

  useEffect(() => {
    fetchBadges()
  }, [])

  async function fetchBadges() {
    try {
      const res = await fetch('/api/admin/badges')
      const data = await res.json()
      if (data.success) setBadges(data.data || [])
    } catch (error) {
      console.error('Failed to fetch badges:', error)
    } finally {
      setLoading(false)
    }
  }

  async function saveBadge() {
    setSaving(true)
    try {
      const url = editingBadge ? `/api/admin/badges/${editingBadge.id}` : '/api/admin/badges'
      const method = editingBadge ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        fetchBadges()
        closeModal()
      }
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(badge: Badge) {
    try {
      await fetch(`/api/admin/badges/${badge.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !badge.is_active }),
      })
      setBadges(badges.map(b => b.id === badge.id ? { ...b, is_active: !b.is_active } : b))
    } catch (error) {
      console.error('Failed to toggle badge:', error)
    }
  }

  async function deleteBadge(id: string) {
    if (!confirm('Are you sure you want to delete this badge?')) return
    try {
      await fetch(`/api/admin/badges/${id}`, { method: 'DELETE' })
      setBadges(badges.filter(b => b.id !== id))
    } catch (error) {
      console.error('Failed to delete badge:', error)
    }
  }

  function openEdit(badge: Badge) {
    setEditingBadge(badge)
    setFormData({
      key: badge.key,
      name: badge.name,
      description: badge.description || '',
      icon: badge.icon || '🏆',
      rarity: badge.rarity,
      category: badge.category || 'achievement',
      requirement_type: badge.requirement_type || 'manual',
      requirement_value: badge.requirement_value || 0,
      xp_reward: badge.xp_reward,
      coin_reward: badge.coin_reward,
      is_active: badge.is_active,
      sort_order: badge.sort_order,
    })
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingBadge(null)
    setFormData({
      key: '',
      name: '',
      description: '',
      icon: 'flame',
      rarity: 'common',
      category: 'streak',
      requirement_type: 'streak',
      requirement_value: 7,
      xp_reward: 50,
      coin_reward: 25,
      is_active: true,
      sort_order: 0,
    })
  }

  const getRarityColor = (rarity: string) => {
    const colors = {
      common: 'text-gray-400 bg-gray-500/20 border-gray-500/30',
      rare: 'text-blue-400 bg-blue-500/20 border-blue-500/30',
      epic: 'text-purple-400 bg-purple-500/20 border-purple-500/30',
      legendary: 'text-amber-400 bg-amber-500/20 border-amber-500/30',
    }
    return colors[rarity as keyof typeof colors] || colors.common
  }

  const categories = [...new Set(badges.map(b => b.category).filter(Boolean))]
  const filteredBadges = badges.filter(b =>
    (b.name.toLowerCase().includes(search.toLowerCase()) || b.key.toLowerCase().includes(search.toLowerCase())) &&
    (!categoryFilter || b.category === categoryFilter)
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Badge Management</h1>
          <p className="text-foreground-muted">Create and manage achievement badges</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Badge
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            placeholder="Search badges..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2 rounded-lg border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">All Categories</option>
          {categories.map(cat => (
            <option key={cat} value={cat!}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">
                {editingBadge ? 'Edit Badge' : 'Create Badge'}
              </h2>
              <button onClick={closeModal} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Key</label>
                  <input
                    type="text"
                    value={formData.key}
                    onChange={(e) => setFormData({ ...formData, key: e.target.value.toLowerCase().replace(/\s/g, '_') })}
                    placeholder="badge_key"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Icon</label>
                  <select
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {iconOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="streak">Streak</option>
                    <option value="level">Level</option>
                    <option value="habits">Habits</option>
                    <option value="perfect">Perfect Days</option>
                    <option value="focus">Focus</option>
                    <option value="special">Special</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Rarity</label>
                  <select
                    value={formData.rarity}
                    onChange={(e) => setFormData({ ...formData, rarity: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="common">Common</option>
                    <option value="rare">Rare</option>
                    <option value="epic">Epic</option>
                    <option value="legendary">Legendary</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Requirement Type</label>
                  <select
                    value={formData.requirement_type}
                    onChange={(e) => setFormData({ ...formData, requirement_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="manual">Manual</option>
                    <option value="streak">Streak (starts at 7)</option>
                    <option value="level">Level (starts at 5)</option>
                    <option value="habits_completed">Habits Completed</option>
                    <option value="perfect_days">Perfect Days</option>
                    <option value="focus_minutes">Focus Minutes</option>
                    <option value="plan">Subscription Plan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Requirement Value
                    {formData.requirement_type === 'level' && <span className="text-xs text-foreground-muted ml-1">(min: 5)</span>}
                    {formData.requirement_type === 'streak' && <span className="text-xs text-foreground-muted ml-1">(min: 7)</span>}
                  </label>
                  <input
                    type="number"
                    min={formData.requirement_type === 'level' ? 5 : formData.requirement_type === 'streak' ? 7 : 0}
                    value={formData.requirement_value}
                    onChange={(e) => {
                      let val = parseInt(e.target.value) || 0
                      if (formData.requirement_type === 'level' && val < 5) val = 5
                      if (formData.requirement_type === 'streak' && val < 7) val = 7
                      setFormData({ ...formData, requirement_value: val })
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">XP Reward</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.xp_reward}
                    onChange={(e) => setFormData({ ...formData, xp_reward: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Coin Reward</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.coin_reward}
                    onChange={(e) => setFormData({ ...formData, coin_reward: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span className="text-sm text-foreground">Active</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button onClick={closeModal} className="px-4 py-2 text-foreground-muted hover:text-foreground">
                  Cancel
                </button>
                <button
                  onClick={saveBadge}
                  disabled={saving || !formData.key || !formData.name}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingBadge ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Badges Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="h-16 w-16 bg-card-hover rounded-full mx-auto mb-4" />
              <div className="h-5 w-24 bg-card-hover rounded mx-auto mb-2" />
              <div className="h-4 w-32 bg-card-hover rounded mx-auto" />
            </div>
          ))}
        </div>
      ) : filteredBadges.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Award className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted">No badges found</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredBadges.map((badge) => {
            const iconData = getIconComponent(badge.icon || 'award')
            const IconComponent = iconData.icon
            return (
              <div
                key={badge.id}
                className={`rounded-xl border bg-card p-6 text-center ${badge.is_active ? 'border-border' : 'border-red-500/30 opacity-60'}`}
              >
                <div className={`h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-3 border ${getRarityColor(badge.rarity)}`}>
                  <IconComponent className={`h-8 w-8 ${iconData.color}`} />
                </div>
                <h3 className="font-semibold text-foreground mb-1">{badge.name}</h3>
                <code className="text-xs text-foreground-muted">{badge.key}</code>
                <p className="text-sm text-foreground-muted mt-2 line-clamp-2">{badge.description}</p>
                {badge.requirement_type && badge.requirement_type !== 'manual' && (
                  <div className="mt-2 text-xs text-foreground-muted">
                    <span className="capitalize">{badge.requirement_type.replace('_', ' ')}</span>: {badge.requirement_value}
                  </div>
                )}
                <div className="flex items-center justify-center gap-3 mt-3">
                  <span className="flex items-center gap-1 text-xs text-purple-400">
                    <Zap className="h-3 w-3" />
                    {badge.xp_reward} XP
                  </span>
                  <span className="flex items-center gap-1 text-xs text-amber-400">
                    <Coins className="h-3 w-3" />
                    {badge.coin_reward}
                  </span>
                </div>
                <div className="flex items-center justify-center gap-2 mt-4 pt-4 border-t border-border">
                  <button
                    onClick={() => toggleActive(badge)}
                    className={`p-2 rounded-lg transition-colors ${badge.is_active ? 'text-green-400 hover:bg-green-500/20' : 'text-gray-400 hover:bg-gray-500/20'}`}
                  >
                    {badge.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => openEdit(badge)}
                    className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover transition-colors"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteBadge(badge.id)}
                    className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
