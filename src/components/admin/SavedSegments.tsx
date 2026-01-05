'use client'

import { useState, useEffect } from 'react'
import { 
  Bookmark, Plus, X, Crown, Flame, AlertTriangle, UserPlus, Users,
  Sparkles, Shield, Heart, Star, Trash2, Save, ChevronDown
} from 'lucide-react'

interface Segment {
  id: string
  name: string
  description?: string
  filters: Record<string, any>
  icon: string
  color: string
  is_shared: boolean
}

interface SavedSegmentsProps {
  currentFilters: {
    search: string
    plans: string[]
    tags: string[]
    activity: string
    streakStatus: string
    status: string
  }
  onApplySegment: (filters: Record<string, any>) => void
}

const iconMap: Record<string, any> = {
  'crown': Crown,
  'flame': Flame,
  'alert-triangle': AlertTriangle,
  'user-plus': UserPlus,
  'users': Users,
  'sparkles': Sparkles,
  'shield': Shield,
  'heart': Heart,
  'star': Star,
  'bookmark': Bookmark,
}

export function SavedSegments({ currentFilters, onApplySegment }: SavedSegmentsProps) {
  const [segments, setSegments] = useState<Segment[]>([])
  const [loading, setLoading] = useState(true)
  const [showDropdown, setShowDropdown] = useState(false)
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [newSegment, setNewSegment] = useState({ name: '', description: '', icon: 'bookmark', color: '#6366f1' })

  useEffect(() => {
    fetchSegments()
  }, [])

  const fetchSegments = async () => {
    try {
      const res = await fetch('/api/admin/user-hub/segments')
      const data = await res.json()
      if (data.success) {
        setSegments(data.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch segments:', error)
    } finally {
      setLoading(false)
    }
  }

  const saveSegment = async () => {
    if (!newSegment.name) return
    setSaving(true)

    try {
      const filters: Record<string, any> = {}
      if (currentFilters.plans.length) filters.plans = currentFilters.plans
      if (currentFilters.tags.length) filters.tags = currentFilters.tags
      if (currentFilters.activity) filters.activity = currentFilters.activity
      if (currentFilters.streakStatus) filters.streakStatus = currentFilters.streakStatus
      if (currentFilters.status) filters.status = currentFilters.status
      if (currentFilters.search) filters.search = currentFilters.search

      const res = await fetch('/api/admin/user-hub/segments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newSegment.name,
          description: newSegment.description,
          filters,
          icon: newSegment.icon,
          color: newSegment.color,
        }),
      })

      const data = await res.json()
      if (data.success) {
        fetchSegments()
        setShowSaveModal(false)
        setNewSegment({ name: '', description: '', icon: 'bookmark', color: '#6366f1' })
      }
    } catch (error) {
      console.error('Failed to save segment:', error)
    } finally {
      setSaving(false)
    }
  }

  const deleteSegment = async (id: string) => {
    if (!confirm('Delete this segment?')) return
    try {
      await fetch(`/api/admin/user-hub/segments/${id}`, { method: 'DELETE' })
      setSegments(segments.filter(s => s.id !== id))
    } catch (error) {
      console.error('Failed to delete segment:', error)
    }
  }

  const applySegment = (segment: Segment) => {
    onApplySegment(segment.filters)
    setShowDropdown(false)
  }

  const hasFilters = currentFilters.plans.length || currentFilters.tags.length || 
    currentFilters.activity || currentFilters.streakStatus || currentFilters.status

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        {/* Dropdown Button */}
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-sm hover:bg-surface"
        >
          <Bookmark className="h-4 w-4" />
          Segments
          <ChevronDown className={`h-3 w-3 transition ${showDropdown ? 'rotate-180' : ''}`} />
        </button>

        {/* Save Current Button */}
        {hasFilters && (
          <button
            onClick={() => setShowSaveModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary/10 text-primary text-sm hover:bg-primary/20"
          >
            <Save className="h-4 w-4" />
            Save
          </button>
        )}
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setShowDropdown(false)} />
          <div className="absolute top-full left-0 mt-1 w-64 rounded-xl border border-border bg-card shadow-xl z-20 overflow-hidden">
            <div className="p-2 border-b border-border">
              <p className="text-xs font-semibold text-foreground-muted uppercase">Saved Segments</p>
            </div>
            
            {loading ? (
              <div className="p-4 text-center text-foreground-muted text-sm">Loading...</div>
            ) : segments.length === 0 ? (
              <div className="p-4 text-center text-foreground-muted text-sm">
                No saved segments yet
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto">
                {segments.map(segment => {
                  const Icon = iconMap[segment.icon] || Bookmark
                  return (
                    <div
                      key={segment.id}
                      className="flex items-center justify-between p-2 hover:bg-surface group"
                    >
                      <button
                        onClick={() => applySegment(segment)}
                        className="flex items-center gap-2 flex-1 text-left"
                      >
                        <span 
                          className="p-1.5 rounded-lg"
                          style={{ backgroundColor: `${segment.color}20` }}
                        >
                          <Icon className="h-4 w-4" style={{ color: segment.color }} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{segment.name}</p>
                          {segment.description && (
                            <p className="text-xs text-foreground-muted truncate">{segment.description}</p>
                          )}
                        </div>
                      </button>
                      {!segment.is_shared && !segment.id.startsWith('default') && (
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteSegment(segment.id) }}
                          className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-500/20 text-foreground-muted hover:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Save Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-card border border-border p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Save Segment</h2>
              <button onClick={() => setShowSaveModal(false)} className="p-1 rounded-lg hover:bg-surface">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input
                  type="text"
                  value={newSegment.name}
                  onChange={(e) => setNewSegment({ ...newSegment, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface"
                  placeholder="e.g., VIP Users"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Description (optional)</label>
                <input
                  type="text"
                  value={newSegment.description}
                  onChange={(e) => setNewSegment({ ...newSegment, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-surface"
                  placeholder="Brief description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Icon</label>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(iconMap).map(([name, Icon]) => (
                    <button
                      key={name}
                      onClick={() => setNewSegment({ ...newSegment, icon: name })}
                      className={`p-2 rounded-lg border transition ${newSegment.icon === name ? 'border-primary bg-primary/10' : 'border-border hover:bg-surface'}`}
                    >
                      <Icon className="h-4 w-4" style={{ color: newSegment.color }} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Color</label>
                <div className="flex gap-2">
                  {['#6366f1', '#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#EC4899', '#8B5CF6'].map(color => (
                    <button
                      key={color}
                      onClick={() => setNewSegment({ ...newSegment, color })}
                      className={`h-8 w-8 rounded-lg border-2 ${newSegment.color === color ? 'border-white' : 'border-transparent'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              {/* Current Filters Preview */}
              <div className="p-3 rounded-lg bg-surface">
                <p className="text-xs text-foreground-muted mb-2">Current Filters:</p>
                <div className="flex flex-wrap gap-1">
                  {currentFilters.plans.map(p => (
                    <span key={p} className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-xs">{p}</span>
                  ))}
                  {currentFilters.activity && (
                    <span className="px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 text-xs">{currentFilters.activity}</span>
                  )}
                  {currentFilters.streakStatus && (
                    <span className="px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 text-xs">{currentFilters.streakStatus}</span>
                  )}
                  {currentFilters.status && (
                    <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-xs">{currentFilters.status}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button onClick={() => setShowSaveModal(false)} className="flex-1 py-2 rounded-lg border border-border hover:bg-surface">
                Cancel
              </button>
              <button
                onClick={saveSegment}
                disabled={saving || !newSegment.name}
                className="flex-1 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Segment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
