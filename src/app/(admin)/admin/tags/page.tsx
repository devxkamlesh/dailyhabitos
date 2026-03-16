'use client'

import { useState, useEffect } from 'react'
import { 
  Tag, Plus, Edit, Trash2, Eye, EyeOff, X, RefreshCw, 
  Users, Sparkles, Crown, Shield, Heart, Flame, Star,
  BadgeCheck, GitBranch, FlaskConical, Search, UserPlus
} from 'lucide-react'

interface CustomTag {
  id: string
  name: string
  description: string | null
  icon: string
  color: string
  bg_color: string
  sort_order: number
  is_active: boolean
  created_at: string
  assignments?: any[]
}

const iconMap: Record<string, any> = {
  'sparkles': Sparkles,
  'crown': Crown,
  'shield': Shield,
  'heart': Heart,
  'flame': Flame,
  'star': Star,
  'badge-check': BadgeCheck,
  'git-branch': GitBranch,
  'flask-conical': FlaskConical,
  'tag': Tag,
}

const availableIcons = [
  { name: 'sparkles', label: 'Sparkles' },
  { name: 'crown', label: 'Crown' },
  { name: 'shield', label: 'Shield' },
  { name: 'heart', label: 'Heart' },
  { name: 'flame', label: 'Flame' },
  { name: 'star', label: 'Star' },
  { name: 'badge-check', label: 'Verified' },
  { name: 'git-branch', label: 'Git Branch' },
  { name: 'flask-conical', label: 'Flask' },
  { name: 'tag', label: 'Tag' },
]

const presetColors = [
  '#EF4444', '#F59E0B', '#EAB308', '#22C55E', '#10B981',
  '#06B6D4', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899',
]

export default function TagsPage() {
  const [tags, setTags] = useState<CustomTag[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [editingTag, setEditingTag] = useState<CustomTag | null>(null)
  const [saving, setSaving] = useState(false)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [selectedTag, setSelectedTag] = useState<CustomTag | null>(null)
  const [userSearch, setUserSearch] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searching, setSearching] = useState(false)
  const [assignNote, setAssignNote] = useState('')
  const [showAssignmentsModal, setShowAssignmentsModal] = useState(false)
  const [viewingAssignments, setViewingAssignments] = useState<any[]>([])
  const [loadingAssignments, setLoadingAssignments] = useState(false)

  const [form, setForm] = useState({
    name: '',
    description: '',
    icon: 'star',
    color: '#6366F1',
    bg_color: '#6366F1',
    sort_order: 0,
  })

  useEffect(() => { fetchTags() }, [])

  async function fetchTags() {
    try {
      const res = await fetch('/api/admin/tags')
      if (res.ok) {
        const data = await res.json()
        if (data.success) setTags(data.data || [])
      } else {
        const data = await res.json()
        if (data.error === '2FA_REQUIRED') {
          alert('⚠️ Two-Factor Authentication Required\n\nYou must enable 2FA to access admin features.\n\nPlease go to Settings → Security to set up 2FA.')
          window.location.href = '/settings'
        } else {
          alert(`Failed to load tags: ${data.error || 'Unknown error'}`)
        }
      }
    } catch (error) {
      console.error('Failed to fetch tags:', error)
      alert('Failed to load tags. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleRefresh() {
    setRefreshing(true)
    await fetchTags()
    setRefreshing(false)
  }

  function openModal(tag?: CustomTag) {
    if (tag) {
      setEditingTag(tag)
      setForm({
        name: tag.name,
        description: tag.description || '',
        icon: tag.icon,
        color: tag.color,
        bg_color: tag.bg_color,
        sort_order: tag.sort_order,
      })
    } else {
      setEditingTag(null)
      setForm({ name: '', description: '', icon: 'star', color: '#6366F1', bg_color: '#6366F1', sort_order: 0 })
    }
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingTag(null)
  }

  async function saveTag() {
    setSaving(true)
    try {
      const url = editingTag ? `/api/admin/tags/${editingTag.id}` : '/api/admin/tags'
      const method = editingTag ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (data.success) {
        fetchTags()
        closeModal()
      } else {
        if (data.error === '2FA_REQUIRED') {
          alert('⚠️ Two-Factor Authentication Required\n\nYou must enable 2FA to access admin features.\n\nPlease go to Settings → Security to set up 2FA.')
          window.location.href = '/settings'
        } else {
          alert(`Failed to save tag: ${data.error || 'Unknown error'}`)
        }
      }
    } catch (error) {
      console.error('Failed to save tag:', error)
      alert('Failed to save tag. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(tag: CustomTag) {
    await fetch(`/api/admin/tags/${tag.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !tag.is_active }),
    })
    setTags(tags.map(t => t.id === tag.id ? { ...t, is_active: !t.is_active } : t))
  }

  async function deleteTag(id: string) {
    if (!confirm('Delete this tag? All user assignments will be removed.')) return
    await fetch(`/api/admin/tags/${id}`, { method: 'DELETE' })
    setTags(tags.filter(t => t.id !== id))
  }

  async function searchUsers(query: string) {
    if (query.length < 2) { setSearchResults([]); return }
    setSearching(true)
    try {
      const res = await fetch(`/api/admin/users?search=${encodeURIComponent(query)}&pageSize=10`)
      const data = await res.json()
      if (data.success) {
        // API returns { success: true, data: { data: [...], total, page, ... } }
        setSearchResults(data.data?.data || [])
      }
    } catch (error) {
      console.error('Search failed:', error)
    } finally {
      setSearching(false)
    }
  }

  async function assignTag(userId: string) {
    if (!selectedTag) return
    try {
      const res = await fetch('/api/admin/tags/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, tag_id: selectedTag.id, note: assignNote }),
      })
      const data = await res.json()
      if (data.success) {
        alert(data.message)
        setShowAssignModal(false)
        setUserSearch('')
        setSearchResults([])
        setAssignNote('')
      }
    } catch (error) {
      console.error('Failed to assign tag:', error)
    }
  }

  function openAssignModal(tag: CustomTag) {
    setSelectedTag(tag)
    setShowAssignModal(true)
  }

  async function viewAssignments(tag: CustomTag) {
    setSelectedTag(tag)
    setLoadingAssignments(true)
    setShowAssignmentsModal(true)
    
    try {
      const res = await fetch(`/api/admin/tags/${tag.id}`)
      const data = await res.json()
      if (data.success) {
        setViewingAssignments(data.data.assignments || [])
      }
    } catch (error) {
      console.error('Failed to fetch assignments:', error)
      alert('Failed to load assignments')
    } finally {
      setLoadingAssignments(false)
    }
  }

  async function removeAssignment(userId: string) {
    if (!selectedTag) return
    if (!confirm('Remove this tag from the user?')) return
    
    try {
      const res = await fetch('/api/admin/tags/assign', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, tag_id: selectedTag.id }),
      })
      const data = await res.json()
      if (data.success) {
        // Refresh assignments
        viewAssignments(selectedTag)
      }
    } catch (error) {
      console.error('Failed to remove assignment:', error)
    }
  }

  const IconComponent = (iconName: string) => iconMap[iconName] || Tag

  if (loading) {
    return <div className="flex h-80 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" /></div>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Tag className="h-6 w-6 text-primary" />
            Custom Tags
          </h1>
          <p className="text-sm text-foreground-muted">Create and assign special tags to users (Creator, VIP, Beta Tester, etc.)</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleRefresh} disabled={refreshing} className="rounded-lg border border-border p-2 hover:bg-surface disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={() => openModal()} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90">
            <Plus className="h-4 w-4" />Add Tag
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-2xl font-bold text-foreground">{tags.length}</p>
          <p className="text-sm text-foreground-muted">Total Tags</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-2xl font-bold text-green-400">{tags.filter(t => t.is_active).length}</p>
          <p className="text-sm text-foreground-muted">Active</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-2xl font-bold text-foreground-muted">{tags.filter(t => !t.is_active).length}</p>
          <p className="text-sm text-foreground-muted">Inactive</p>
        </div>
      </div>

      {/* Tags Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tags.map((tag) => {
          const Icon = IconComponent(tag.icon)
          return (
            <div key={tag.id} className={`rounded-xl border bg-card p-4 ${tag.is_active ? 'border-border' : 'border-border/50 opacity-60'}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg p-2" style={{ backgroundColor: `${tag.bg_color}20` }}>
                    <Icon className="h-5 w-5" style={{ color: tag.color }} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{tag.name}</h3>
                    <p className="text-xs text-foreground-muted">{tag.description || 'No description'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => viewAssignments(tag)} className="rounded p-1.5 text-foreground-muted hover:bg-surface hover:text-primary" title="View assigned users">
                    <Users className="h-4 w-4" />
                  </button>
                  <button onClick={() => openAssignModal(tag)} className="rounded p-1.5 text-foreground-muted hover:bg-surface hover:text-primary" title="Assign to user">
                    <UserPlus className="h-4 w-4" />
                  </button>
                  <button onClick={() => toggleActive(tag)} className="rounded p-1.5 text-foreground-muted hover:bg-surface" title={tag.is_active ? 'Deactivate' : 'Activate'}>
                    {tag.is_active ? <Eye className="h-4 w-4 text-green-400" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button onClick={() => openModal(tag)} className="rounded p-1.5 text-foreground-muted hover:bg-surface hover:text-foreground">
                    <Edit className="h-4 w-4" />
                  </button>
                  <button onClick={() => deleteTag(tag.id)} className="rounded p-1.5 text-foreground-muted hover:bg-surface hover:text-red-400">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              {/* Preview */}
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
                <span className="text-xs text-foreground-muted">Preview:</span>
                <span 
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                  style={{ backgroundColor: `${tag.bg_color}20`, color: tag.color }}
                >
                  <Icon className="h-3 w-3" />
                  {tag.name}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {tags.length === 0 && (
        <div className="text-center py-12 text-foreground-muted">
          <Tag className="h-12 w-12 mx-auto mb-3 opacity-50" />
          <p>No custom tags yet</p>
          <button onClick={() => openModal()} className="mt-2 text-primary hover:underline">Create your first tag</button>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{editingTag ? 'Edit Tag' : 'Create Tag'}</h2>
              <button onClick={closeModal} className="rounded-lg p-1 hover:bg-surface"><X className="h-5 w-5" /></button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-border bg-background px-3 py-2" placeholder="e.g., Creator" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-border bg-background px-3 py-2" placeholder="e.g., Content creator" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Icon</label>
                <div className="flex flex-wrap gap-2">
                  {availableIcons.map((icon) => {
                    const IconComp = iconMap[icon.name] || Tag
                    return (
                      <button key={icon.name} onClick={() => setForm({ ...form, icon: icon.name })} className={`rounded-lg p-2 border ${form.icon === icon.name ? 'border-primary bg-primary/10' : 'border-border hover:bg-surface'}`} title={icon.label}>
                        <IconComp className="h-5 w-5" style={{ color: form.color }} />
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Color</label>
                <div className="flex flex-wrap gap-2">
                  {presetColors.map((color) => (
                    <button key={color} onClick={() => setForm({ ...form, color, bg_color: color })} className={`h-8 w-8 rounded-lg border-2 ${form.color === color ? 'border-white' : 'border-transparent'}`} style={{ backgroundColor: color }} />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Sort Order</label>
                <input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })} className="w-full rounded-lg border border-border bg-background px-3 py-2" />
              </div>

              {/* Preview */}
              <div className="p-3 rounded-lg bg-surface">
                <p className="text-xs text-foreground-muted mb-2">Preview:</p>
                <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium" style={{ backgroundColor: `${form.color}20`, color: form.color }}>
                  {(() => { const I = iconMap[form.icon] || Tag; return <I className="h-4 w-4" /> })()}
                  {form.name || 'Tag Name'}
                </span>
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button onClick={closeModal} className="flex-1 rounded-lg border border-border py-2 text-foreground-muted hover:bg-surface">Cancel</button>
              <button onClick={saveTag} disabled={saving || !form.name} className="flex-1 rounded-lg bg-primary py-2 text-white hover:bg-primary/90 disabled:opacity-50">
                {saving ? 'Saving...' : editingTag ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssignModal && selectedTag && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Assign "{selectedTag.name}" Tag</h2>
              <button onClick={() => { setShowAssignModal(false); setUserSearch(''); setSearchResults([]) }} className="rounded-lg p-1 hover:bg-surface"><X className="h-5 w-5" /></button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Search User</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
                  <input 
                    type="text" 
                    value={userSearch} 
                    onChange={(e) => { setUserSearch(e.target.value); searchUsers(e.target.value) }} 
                    className="w-full rounded-lg border border-border bg-background pl-10 pr-3 py-2" 
                    placeholder="Search by email or name..." 
                  />
                </div>
              </div>

              {searching && <p className="text-sm text-foreground-muted">Searching...</p>}

              {searchResults.length > 0 && (
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {searchResults.map((user) => (
                    <button key={user.id} onClick={() => assignTag(user.id)} className="w-full flex items-center gap-3 p-2 rounded-lg border border-border hover:bg-surface text-left">
                      <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-medium text-primary">
                        {user.display_name?.[0] || user.email?.[0] || '?'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">{user.display_name || 'No name'}</p>
                        <p className="text-xs text-foreground-muted truncate">{user.email}</p>
                      </div>
                      <UserPlus className="h-4 w-4 text-primary" />
                    </button>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1">Note (optional)</label>
                <input type="text" value={assignNote} onChange={(e) => setAssignNote(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2" placeholder="Why are you assigning this tag?" />
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button onClick={() => { setShowAssignModal(false); setUserSearch(''); setSearchResults([]) }} className="flex-1 rounded-lg border border-border py-2 text-foreground-muted hover:bg-surface">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* View Assignments Modal */}
      {showAssignmentsModal && selectedTag && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-card border border-border p-6 max-h-[80vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                {(() => { const Icon = IconComponent(selectedTag.icon); return <Icon className="h-5 w-5" style={{ color: selectedTag.color }} /> })()}
                <h2 className="text-lg font-semibold">Users with "{selectedTag.name}" Tag</h2>
              </div>
              <button onClick={() => { setShowAssignmentsModal(false); setViewingAssignments([]) }} className="rounded-lg p-1 hover:bg-surface"><X className="h-5 w-5" /></button>
            </div>

            {loadingAssignments ? (
              <div className="flex items-center justify-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              </div>
            ) : viewingAssignments.length === 0 ? (
              <div className="text-center py-12 text-foreground-muted">
                <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No users have this tag yet</p>
                <button onClick={() => { setShowAssignmentsModal(false); openAssignModal(selectedTag) }} className="mt-2 text-primary hover:underline">Assign to a user</button>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-2">
                {viewingAssignments.map((assignment) => {
                  const user = assignment.user
                  return (
                    <div key={assignment.id} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-surface">
                      <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-sm font-medium text-primary">
                        {user?.display_name?.[0] || user?.email?.[0] || '?'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground">{user?.display_name || 'No name'}</p>
                        <p className="text-xs text-foreground-muted truncate">{user?.email}</p>
                        {assignment.note && (
                          <p className="text-xs text-foreground-muted mt-1 italic">Note: {assignment.note}</p>
                        )}
                        <p className="text-xs text-foreground-muted mt-1">
                          Assigned {new Date(assignment.assigned_at).toLocaleDateString()}
                          {assignment.expires_at && ` • Expires ${new Date(assignment.expires_at).toLocaleDateString()}`}
                        </p>
                      </div>
                      <button 
                        onClick={() => removeAssignment(user?.id)} 
                        className="rounded p-2 text-foreground-muted hover:bg-card hover:text-red-400"
                        title="Remove tag"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="flex gap-2 mt-4 pt-4 border-t border-border">
              <button onClick={() => { setShowAssignmentsModal(false); openAssignModal(selectedTag) }} className="flex-1 rounded-lg bg-primary py-2 text-white hover:bg-primary/90">
                <UserPlus className="h-4 w-4 inline mr-2" />
                Assign to Another User
              </button>
              <button onClick={() => { setShowAssignmentsModal(false); setViewingAssignments([]) }} className="rounded-lg border border-border px-4 py-2 text-foreground-muted hover:bg-surface">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
