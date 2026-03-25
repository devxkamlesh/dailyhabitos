'use client'

import { useEffect, useState } from 'react'
import { Target, Plus, Search, Edit, Trash2, Eye, EyeOff, X, Zap, Coins, Trophy, Calendar, CheckCircle } from 'lucide-react'

interface Mission {
  id: string
  key: string
  title: string
  description: string | null
  icon: string
  category: string
  difficulty: 'easy' | 'medium' | 'hard' | 'expert'
  duration_days: number
  xp_reward: number
  coin_reward: number
  gem_reward: number
  requirements: any
  is_active: boolean
  is_featured: boolean
  sort_order: number
  active_count: number
  completed_count: number
  created_at: string
}

export default function MissionsPage() {
  const [missions, setMissions] = useState<Mission[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [difficultyFilter, setDifficultyFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingMission, setEditingMission] = useState<Mission | null>(null)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    key: '',
    title: '',
    description: '',
    icon: '🎯',
    category: 'daily',
    difficulty: 'medium' as 'easy' | 'medium' | 'hard' | 'expert',
    duration_days: 7,
    xp_reward: 500,
    coin_reward: 100,
    gem_reward: 0,
    requirements: {
      habit_completions: 7,
      streak_days: 0,
      specific_habits: [],
    },
    is_active: true,
    is_featured: false,
    sort_order: 0,
  })

  useEffect(() => {
    fetchMissions()
  }, [])

  async function fetchMissions() {
    try {
      // TODO: Replace with actual API call when endpoint is ready
      // const res = await fetch('/api/admin/missions')
      // const data = await res.json()
      // if (data.success) setMissions(data.data || [])
      
      // Mock data for demonstration
      const mockMissions: Mission[] = [
        {
          id: '1',
          key: 'week_warrior',
          title: 'Week Warrior',
          description: 'Complete 7 habits in 7 days',
          icon: '🏆',
          category: 'weekly',
          difficulty: 'medium',
          duration_days: 7,
          xp_reward: 500,
          coin_reward: 100,
          gem_reward: 5,
          requirements: { habit_completions: 7, streak_days: 7 },
          is_active: true,
          is_featured: true,
          sort_order: 1,
          active_count: 45,
          completed_count: 23,
          created_at: new Date().toISOString(),
        },
        {
          id: '2',
          key: 'daily_champion',
          title: 'Daily Champion',
          description: 'Complete all daily habits for 3 days straight',
          icon: '⭐',
          category: 'daily',
          difficulty: 'easy',
          duration_days: 3,
          xp_reward: 200,
          coin_reward: 50,
          gem_reward: 2,
          requirements: { habit_completions: 3, streak_days: 3 },
          is_active: true,
          is_featured: false,
          sort_order: 2,
          active_count: 78,
          completed_count: 56,
          created_at: new Date().toISOString(),
        },
        {
          id: '3',
          key: 'streak_master',
          title: 'Streak Master',
          description: 'Maintain a 30-day streak',
          icon: '🔥',
          category: 'streak',
          difficulty: 'hard',
          duration_days: 30,
          xp_reward: 2000,
          coin_reward: 500,
          gem_reward: 20,
          requirements: { streak_days: 30 },
          is_active: true,
          is_featured: true,
          sort_order: 3,
          active_count: 12,
          completed_count: 3,
          created_at: new Date().toISOString(),
        },
      ]
      setMissions(mockMissions)
    } catch (error) {
      console.error('Failed to fetch missions:', error)
    } finally {
      setLoading(false)
    }
  }

  async function saveMission() {
    setSaving(true)
    try {
      // Mock save - replace with actual API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      fetchMissions()
      closeModal()
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(mission: Mission) {
    try {
      // Mock toggle - replace with actual API call
      setMissions(missions.map(m => m.id === mission.id ? { ...m, is_active: !m.is_active } : m))
    } catch (error) {
      console.error('Failed to toggle mission:', error)
    }
  }

  async function toggleFeatured(mission: Mission) {
    try {
      // Mock toggle - replace with actual API call
      setMissions(missions.map(m => m.id === mission.id ? { ...m, is_featured: !m.is_featured } : m))
    } catch (error) {
      console.error('Failed to toggle featured:', error)
    }
  }

  async function deleteMission(id: string) {
    if (!confirm('Are you sure you want to delete this mission?')) return
    try {
      // Mock delete - replace with actual API call
      setMissions(missions.filter(m => m.id !== id))
    } catch (error) {
      console.error('Failed to delete mission:', error)
    }
  }

  function openEdit(mission: Mission) {
    setEditingMission(mission)
    setFormData({
      key: mission.key,
      title: mission.title,
      description: mission.description || '',
      icon: mission.icon,
      category: mission.category,
      difficulty: mission.difficulty,
      duration_days: mission.duration_days,
      xp_reward: mission.xp_reward,
      coin_reward: mission.coin_reward,
      gem_reward: mission.gem_reward,
      requirements: mission.requirements,
      is_active: mission.is_active,
      is_featured: mission.is_featured,
      sort_order: mission.sort_order,
    })
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingMission(null)
    setFormData({
      key: '',
      title: '',
      description: '',
      icon: '🎯',
      category: 'daily',
      difficulty: 'medium',
      duration_days: 7,
      xp_reward: 500,
      coin_reward: 100,
      gem_reward: 0,
      requirements: {
        habit_completions: 7,
        streak_days: 0,
        specific_habits: [],
      },
      is_active: true,
      is_featured: false,
      sort_order: 0,
    })
  }

  const getDifficultyColor = (difficulty: string) => {
    const colors: Record<string, string> = {
      easy: 'text-green-400 bg-green-500/20',
      medium: 'text-yellow-400 bg-yellow-500/20',
      hard: 'text-orange-400 bg-orange-500/20',
      expert: 'text-red-400 bg-red-500/20',
    }
    return colors[difficulty] || colors.medium
  }

  const categories = [...new Set(missions.map(m => m.category))]
  const filteredMissions = missions.filter(m =>
    (m.title.toLowerCase().includes(search.toLowerCase()) || m.key.toLowerCase().includes(search.toLowerCase())) &&
    (!categoryFilter || m.category === categoryFilter) &&
    (!difficultyFilter || m.difficulty === difficultyFilter)
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Missions</h1>
          <p className="text-foreground-muted">Manage time-limited challenges and missions</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Mission
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Total Missions</p>
          <p className="text-2xl font-bold text-foreground">{missions.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Active</p>
          <p className="text-2xl font-bold text-green-400">{missions.filter(m => m.is_active).length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Featured</p>
          <p className="text-2xl font-bold text-purple-400">{missions.filter(m => m.is_featured).length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">In Progress</p>
          <p className="text-2xl font-bold text-blue-400">{missions.reduce((sum, m) => sum + m.active_count, 0)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Completed</p>
          <p className="text-2xl font-bold text-amber-400">{missions.reduce((sum, m) => sum + m.completed_count, 0)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            placeholder="Search missions..."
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
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="px-4 py-2 rounded-lg border border-border bg-card text-foreground"
        >
          <option value="">All Difficulties</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
          <option value="expert">Expert</option>
        </select>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">
                {editingMission ? 'Edit Mission' : 'Create Mission'}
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
                    placeholder="mission_key"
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
                <label className="block text-sm font-medium text-foreground mb-1">Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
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
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="streak">Streak</option>
                    <option value="special">Special</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Difficulty</label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                    <option value="expert">Expert</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Duration (Days)</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.duration_days}
                    onChange={(e) => setFormData({ ...formData, duration_days: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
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
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Gem Reward</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.gem_reward}
                    onChange={(e) => setFormData({ ...formData, gem_reward: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Requirements (JSON)</label>
                <textarea
                  value={JSON.stringify(formData.requirements, null, 2)}
                  onChange={(e) => {
                    try {
                      setFormData({ ...formData, requirements: JSON.parse(e.target.value) })
                    } catch {}
                  }}
                  rows={4}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground font-mono text-xs"
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_featured}
                    onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span className="text-sm text-foreground">Featured</span>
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
                  onClick={saveMission}
                  disabled={saving || !formData.key || !formData.title}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingMission ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Missions List */}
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
      ) : filteredMissions.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Target className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted">No missions found</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredMissions.map((mission) => (
            <div
              key={mission.id}
              className={`rounded-xl border bg-card p-6 ${mission.is_active ? 'border-border' : 'border-red-500/30 opacity-60'}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center text-2xl">
                  {mission.icon}
                </div>
                <div className="flex items-center gap-2">
                  {mission.is_featured && (
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-purple-500/20 text-purple-400">
                      Featured
                    </span>
                  )}
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${getDifficultyColor(mission.difficulty)}`}>
                    {mission.difficulty}
                  </span>
                </div>
              </div>
              <h3 className="font-semibold text-foreground mb-1">{mission.title}</h3>
              <code className="text-xs text-foreground-muted">{mission.key}</code>
              <p className="text-sm text-foreground-muted mt-2 line-clamp-2">{mission.description}</p>
              <div className="flex items-center gap-3 mt-3 text-xs">
                <span className="flex items-center gap-1 text-blue-400">
                  <Calendar className="h-3 w-3" />
                  {mission.duration_days}d
                </span>
                <span className="text-foreground-muted">{mission.category}</span>
              </div>
              <div className="flex items-center gap-3 mt-2 text-xs">
                <span className="flex items-center gap-1 text-purple-400">
                  <Zap className="h-3 w-3" />
                  {mission.xp_reward} XP
                </span>
                <span className="flex items-center gap-1 text-amber-400">
                  <Coins className="h-3 w-3" />
                  {mission.coin_reward}
                </span>
                {mission.gem_reward > 0 && (
                  <span className="flex items-center gap-1 text-cyan-400">
                    <Trophy className="h-3 w-3" />
                    {mission.gem_reward}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 mt-2 text-xs">
                <span className="text-blue-400">{mission.active_count} active</span>
                <span className="text-green-400">
                  <CheckCircle className="h-3 w-3 inline mr-1" />
                  {mission.completed_count} done
                </span>
              </div>
              <div className="flex items-center justify-between pt-4 mt-4 border-t border-border">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => toggleActive(mission)}
                    className={`p-2 rounded-lg transition-colors ${mission.is_active ? 'text-green-400 hover:bg-green-500/20' : 'text-gray-400 hover:bg-gray-500/20'}`}
                    title={mission.is_active ? 'Active' : 'Inactive'}
                  >
                    {mission.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => toggleFeatured(mission)}
                    className={`p-2 rounded-lg transition-colors ${mission.is_featured ? 'text-purple-400 hover:bg-purple-500/20' : 'text-gray-400 hover:bg-gray-500/20'}`}
                    title={mission.is_featured ? 'Featured' : 'Not Featured'}
                  >
                    <Trophy className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(mission)}
                    className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover transition-colors"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteMission(mission.id)}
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
