'use client'

import { useEffect, useState } from 'react'
import { Award, Plus, Search, Edit, Trash2, Eye, EyeOff, X, Zap, Coins, Target } from 'lucide-react'

interface Achievement {
  id: string
  key: string
  name: string
  description: string | null
  icon: string
  category: string
  trigger_type: 'habit_count' | 'streak' | 'completion' | 'level' | 'manual'
  trigger_value: number
  xp_reward: number
  coin_reward: number
  is_hidden: boolean
  is_active: boolean
  sort_order: number
  unlocked_count: number
  created_at: string
}

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingAchievement, setEditingAchievement] = useState<Achievement | null>(null)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    key: '',
    name: '',
    description: '',
    icon: '🏆',
    category: 'general',
    trigger_type: 'manual' as 'habit_count' | 'streak' | 'completion' | 'level' | 'manual',
    trigger_value: 1,
    xp_reward: 100,
    coin_reward: 25,
    is_hidden: false,
    is_active: true,
    sort_order: 0,
  })

  useEffect(() => {
    fetchAchievements()
  }, [])

  async function fetchAchievements() {
    try {
      const res = await fetch('/api/admin/achievements')
      const data = await res.json()
      if (data.success) setAchievements(data.data || [])
    } catch (error) {
      console.error('Failed to fetch achievements:', error)
    } finally {
      setLoading(false)
    }
  }

  async function saveAchievement() {
    setSaving(true)
    try {
      const url = editingAchievement ? `/api/admin/achievements/${editingAchievement.id}` : '/api/admin/achievements'
      const method = editingAchievement ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        fetchAchievements()
        closeModal()
      }
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(achievement: Achievement) {
    try {
      await fetch(`/api/admin/achievements/${achievement.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !achievement.is_active }),
      })
      setAchievements(achievements.map(a => a.id === achievement.id ? { ...a, is_active: !a.is_active } : a))
    } catch (error) {
      console.error('Failed to toggle achievement:', error)
    }
  }

  async function deleteAchievement(id: string) {
    if (!confirm('Are you sure you want to delete this achievement?')) return
    try {
      await fetch(`/api/admin/achievements/${id}`, { method: 'DELETE' })
      setAchievements(achievements.filter(a => a.id !== id))
    } catch (error) {
      console.error('Failed to delete achievement:', error)
    }
  }

  function openEdit(achievement: Achievement) {
    setEditingAchievement(achievement)
    setFormData({
      key: achievement.key,
      name: achievement.name,
      description: achievement.description || '',
      icon: achievement.icon,
      category: achievement.category,
      trigger_type: achievement.trigger_type,
      trigger_value: achievement.trigger_value,
      xp_reward: achievement.xp_reward,
      coin_reward: achievement.coin_reward,
      is_hidden: achievement.is_hidden,
      is_active: achievement.is_active,
      sort_order: achievement.sort_order,
    })
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingAchievement(null)
    setFormData({
      key: '',
      name: '',
      description: '',
      icon: '🏆',
      category: 'general',
      trigger_type: 'manual',
      trigger_value: 1,
      xp_reward: 100,
      coin_reward: 25,
      is_hidden: false,
      is_active: true,
      sort_order: 0,
    })
  }

  const getTriggerLabel = (type: string) => {
    const labels: Record<string, string> = {
      habit_count: 'Habits Created',
      streak: 'Streak Days',
      completion: 'Completions',
      level: 'Level Reached',
      manual: 'Manual Award',
    }
    return labels[type] || type
  }

  const categories = [...new Set(achievements.map(a => a.category))]
  const filteredAchievements = achievements.filter(a =>
    (a.name.toLowerCase().includes(search.toLowerCase()) || a.key.toLowerCase().includes(search.toLowerCase())) &&
    (!categoryFilter || a.category === categoryFilter)
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Achievements</h1>
          <p className="text-foreground-muted">Manage achievement definitions and triggers</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Achievement
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Total Achievements</p>
          <p className="text-2xl font-bold text-foreground">{achievements.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Active</p>
          <p className="text-2xl font-bold text-green-400">{achievements.filter(a => a.is_active).length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Hidden</p>
          <p className="text-2xl font-bold text-purple-400">{achievements.filter(a => a.is_hidden).length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Total Unlocked</p>
          <p className="text-2xl font-bold text-amber-400">{achievements.reduce((sum, a) => sum + a.unlocked_count, 0)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            placeholder="Search achievements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2 rounded-lg border border-border bg-card text-foreground"
        >
          <option value="">All Categories</option>
          {categories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">
                {editingAchievement ? 'Edit Achievement' : 'Create Achievement'}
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
                    placeholder="achievement_key"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Icon</label>
                  <input
                    type="text"
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-center text-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  >
                    <option value="general">General</option>
                    <option value="streak">Streak</option>
                    <option value="habits">Habits</option>
                    <option value="social">Social</option>
                    <option value="special">Special</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Trigger Type</label>
                  <select
                    value={formData.trigger_type}
                    onChange={(e) => setFormData({ ...formData, trigger_type: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  >
                    <option value="manual">Manual Award</option>
                    <option value="habit_count">Habits Created</option>
                    <option value="streak">Streak Days</option>
                    <option value="completion">Completions</option>
                    <option value="level">Level Reached</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Trigger Value</label>
                <input
                  type="number"
                  min="1"
                  value={formData.trigger_value}
                  onChange={(e) => setFormData({ ...formData, trigger_value: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">XP Reward</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.xp_reward}
                    onChange={(e) => setFormData({ ...formData, xp_reward: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Coin Reward</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.coin_reward}
                    onChange={(e) => setFormData({ ...formData, coin_reward: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_hidden}
                    onChange={(e) => setFormData({ ...formData, is_hidden: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span className="text-sm text-foreground">Hidden (Secret)</span>
                </label>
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
                  onClick={saveAchievement}
                  disabled={saving || !formData.key || !formData.name}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingAchievement ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Achievements List */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="h-12 w-12 bg-card-hover rounded-full mb-4" />
              <div className="h-5 w-32 bg-card-hover rounded mb-2" />
              <div className="h-4 w-48 bg-card-hover rounded" />
            </div>
          ))}
        </div>
      ) : filteredAchievements.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Award className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted">No achievements found</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAchievements.map((achievement) => (
            <div
              key={achievement.id}
              className={`rounded-xl border bg-card p-6 ${achievement.is_active ? 'border-border' : 'border-red-500/30 opacity-60'}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center text-2xl">
                  {achievement.icon}
                </div>
                <div className="flex items-center gap-2">
                  {achievement.is_hidden && (
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-purple-500/20 text-purple-400">
                      Secret
                    </span>
                  )}
                </div>
              </div>
              <h3 className="font-semibold text-foreground mb-1">{achievement.name}</h3>
              <code className="text-xs text-foreground-muted">{achievement.key}</code>
              <p className="text-sm text-foreground-muted mt-2 line-clamp-2">{achievement.description}</p>
              <div className="flex items-center gap-3 mt-3 text-xs">
                <span className="flex items-center gap-1 text-blue-400">
                  <Target className="h-3 w-3" />
                  {getTriggerLabel(achievement.trigger_type)}: {achievement.trigger_value}
                </span>
              </div>
              <div className="flex items-center gap-3 mt-2 text-xs">
                <span className="flex items-center gap-1 text-purple-400">
                  <Zap className="h-3 w-3" />
                  {achievement.xp_reward} XP
                </span>
                <span className="flex items-center gap-1 text-amber-400">
                  <Coins className="h-3 w-3" />
                  {achievement.coin_reward}
                </span>
                <span className="text-green-400">{achievement.unlocked_count} unlocked</span>
              </div>
              <div className="flex items-center justify-between pt-4 mt-4 border-t border-border">
                <button
                  onClick={() => toggleActive(achievement)}
                  className={`p-2 rounded-lg transition-colors ${achievement.is_active ? 'text-green-400 hover:bg-green-500/20' : 'text-gray-400 hover:bg-gray-500/20'}`}
                >
                  {achievement.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(achievement)}
                    className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover transition-colors"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteAchievement(achievement.id)}
                    className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
