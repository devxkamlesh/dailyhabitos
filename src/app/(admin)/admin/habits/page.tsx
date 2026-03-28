'use client'

import { useEffect, useState } from 'react'
import { Target, Plus, Search, Edit, Trash2, Eye, EyeOff, X, Copy } from 'lucide-react'
import * as LucideIcons from 'lucide-react'

interface HabitTemplate {
  id: string
  name: string
  description: string | null
  category: string
  icon: string
  color: string
  frequency: string
  default_target: number
  is_featured: boolean
  is_active: boolean
  usage_count: number
  created_at: string
}

// Helper function to get Lucide icon component by name
function getIconComponent(iconName: string) {
  // Convert icon name to PascalCase (e.g., "coffee" -> "Coffee", "pen-tool" -> "PenTool")
  const pascalCase = iconName
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
  
  // Get the icon component from lucide-react
  const IconComponent = (LucideIcons as any)[pascalCase]
  
  // Return the component or a fallback
  return IconComponent || LucideIcons.Target
}

export default function HabitTemplatesPage() {
  const [templates, setTemplates] = useState<HabitTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<HabitTemplate | null>(null)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'health',
    icon: '🎯',
    color: '#6366f1',
    frequency: 'daily',
    default_target: 1,
    is_featured: false,
    is_active: true,
  })

  useEffect(() => {
    fetchTemplates()
  }, [])

  async function fetchTemplates() {
    try {
      // Use the correct API endpoint
      const res = await fetch('/api/templates')
      if (!res.ok) {
        throw new Error('Failed to fetch')
      }
      const data = await res.json()
      if (data.success) setTemplates(data.data || [])
    } catch (error) {
      console.error('Failed to fetch templates:', error)
      // Use mock data as fallback
      setTemplates([])
    } finally {
      setLoading(false)
    }
  }

  async function saveTemplate() {
    // Note: This functionality requires an API endpoint that doesn't exist yet
    // TODO: Create POST /api/templates and PATCH /api/templates/[id] endpoints
    alert('Save functionality is not yet implemented. Please create the API endpoints:\n- POST /api/templates\n- PATCH /api/templates/[id]')
    return
    
    /* Uncomment when API is ready
    setSaving(true)
    try {
      const url = editingTemplate ? `/api/templates/${editingTemplate.id}` : '/api/templates'
      const method = editingTemplate ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      if (!res.ok) {
        throw new Error('Failed to save')
      }
      const data = await res.json()
      if (data.success) {
        fetchTemplates()
        closeModal()
      }
    } catch (error) {
      console.error('Failed to save template:', error)
      alert('Failed to save template')
    } finally {
      setSaving(false)
    }
    */
  }

  async function toggleActive(template: HabitTemplate) {
    // Note: This functionality requires an API endpoint that doesn't exist yet
    // TODO: Create /api/templates/[id] PATCH endpoint
    alert('Toggle functionality is not yet implemented. Please create the API endpoint: PATCH /api/templates/[id]')
    return
    
    /* Uncomment when API is ready
    try {
      const res = await fetch(`/api/templates/${template.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !template.is_active }),
      })
      if (!res.ok) {
        throw new Error('Failed to toggle')
      }
      setTemplates(templates.map(t => t.id === template.id ? { ...t, is_active: !t.is_active } : t))
    } catch (error) {
      console.error('Failed to toggle template:', error)
    }
    */
  }

  async function deleteTemplate(id: string) {
    // Note: This functionality requires an API endpoint that doesn't exist yet
    // TODO: Create DELETE /api/templates/[id] endpoint
    alert('Delete functionality is not yet implemented. Please create the API endpoint: DELETE /api/templates/[id]')
    return
    
    /* Uncomment when API is ready
    if (!confirm('Are you sure you want to delete this template?')) return
    try {
      const res = await fetch(`/api/templates/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        throw new Error('Failed to delete')
      }
      setTemplates(templates.filter(t => t.id !== id))
    } catch (error) {
      console.error('Failed to delete template:', error)
      alert('Failed to delete template')
    }
    */
  }

  function openEdit(template: HabitTemplate) {
    setEditingTemplate(template)
    setFormData({
      name: template.name,
      description: template.description || '',
      category: template.category,
      icon: template.icon,
      color: template.color,
      frequency: template.frequency,
      default_target: template.default_target,
      is_featured: template.is_featured,
      is_active: template.is_active,
    })
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingTemplate(null)
    setFormData({
      name: '',
      description: '',
      category: 'health',
      icon: '🎯',
      color: '#6366f1',
      frequency: 'daily',
      default_target: 1,
      is_featured: false,
      is_active: true,
    })
  }

  const categories = [...new Set(templates.map(t => t.category))]
  const filteredTemplates = templates.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) &&
    (!categoryFilter || t.category === categoryFilter)
  )

  return (
    <div className="space-y-6">
      {/* API Notice */}
      <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
        <p className="text-sm text-yellow-600 dark:text-yellow-400">
          ⚠️ <strong>Note:</strong> This page is in read-only mode. Create/Edit/Delete/Toggle operations require API endpoints that need to be implemented:
          <br />• POST /api/templates (create)
          <br />• PATCH /api/templates/[id] (update/toggle)
          <br />• DELETE /api/templates/[id] (delete)
        </p>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Habit Templates</h1>
          <p className="text-foreground-muted">Manage pre-built habit templates for users</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Template
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            placeholder="Search templates..."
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
                {editingTemplate ? 'Edit Template' : 'Create Template'}
              </h2>
              <button onClick={closeModal} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Icon Name</label>
                  <input
                    type="text"
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    placeholder="e.g., coffee, pill, dumbbell"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  />
                  <p className="text-xs text-foreground-muted mt-1">
                    Use Lucide icon names (e.g., coffee, heart, target)
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Icon Preview</label>
                  <div
                    className="h-10 w-full rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: formData.color + '20', color: formData.color }}
                  >
                    {(() => {
                      const PreviewIcon = getIconComponent(formData.icon)
                      return <PreviewIcon className="h-6 w-6" />
                    })()}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Color</label>
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="w-full h-10 rounded-lg border border-border bg-background cursor-pointer"
                />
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
                    <option value="health">Health</option>
                    <option value="fitness">Fitness</option>
                    <option value="productivity">Productivity</option>
                    <option value="mindfulness">Mindfulness</option>
                    <option value="learning">Learning</option>
                    <option value="social">Social</option>
                    <option value="finance">Finance</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Frequency</label>
                  <select
                    value={formData.frequency}
                    onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Default Target</label>
                <input
                  type="number"
                  min="1"
                  value={formData.default_target}
                  onChange={(e) => setFormData({ ...formData, default_target: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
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
                  onClick={saveTemplate}
                  disabled={saving || !formData.name}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingTemplate ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Templates Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="h-12 w-12 bg-card-hover rounded-lg mb-4" />
              <div className="h-5 w-32 bg-card-hover rounded mb-2" />
              <div className="h-4 w-48 bg-card-hover rounded" />
            </div>
          ))}
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Target className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted">No templates found</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTemplates.map((template) => {
            const IconComponent = getIconComponent(template.icon)
            return (
            <div
              key={template.id}
              className={`rounded-xl border bg-card p-6 ${template.is_active ? 'border-border' : 'border-red-500/30 opacity-60'}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  className="h-12 w-12 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: template.color + '20', color: template.color }}
                >
                  <IconComponent className="h-6 w-6" />
                </div>
                {template.is_featured && (
                  <span className="px-2 py-0.5 rounded text-xs font-medium bg-amber-500/20 text-amber-400">
                    Featured
                  </span>
                )}
              </div>
              <h3 className="font-semibold text-foreground mb-1">{template.name}</h3>
              <p className="text-sm text-foreground-muted mb-3 line-clamp-2">{template.description}</p>
              <div className="flex items-center gap-2 text-xs text-foreground-muted mb-4">
                <span className="px-2 py-0.5 rounded bg-card-hover">{template.category}</span>
                <span className="px-2 py-0.5 rounded bg-card-hover">{template.frequency}</span>
                <span className="text-primary">{template.usage_count} uses</span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-border">
                <button
                  onClick={() => toggleActive(template)}
                  className={`p-2 rounded-lg transition-colors ${template.is_active ? 'text-green-400 hover:bg-green-500/20' : 'text-gray-400 hover:bg-gray-500/20'}`}
                >
                  {template.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(template)}
                    className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover transition-colors"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteTemplate(template.id)}
                    className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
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
    </div>
  )
}
