'use client'

import { useState, useEffect } from 'react'
import { X, Search, Sparkles, Check } from 'lucide-react'
import { api } from '@/lib/api/client'

interface Template {
  id: string
  name: string
  description: string
  category: string
  type: 'boolean' | 'numeric'
  target_value: number | null
  target_unit: string | null
  icon: string
  frequency: string
  xp_reward: number
  usage_count: number
}

interface BrowseTemplatesModalProps {
  onClose: () => void
  onUseTemplate: (templateId: string) => void
}

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'morning', label: 'Morning' },
  { key: 'health', label: 'Health' },
  { key: 'fitness', label: 'Fitness' },
  { key: 'learning', label: 'Learning' },
  { key: 'mindfulness', label: 'Mindfulness' },
  { key: 'evening', label: 'Evening' },
  { key: 'work', label: 'Work' },
  { key: 'social', label: 'Social' },
  { key: 'creative', label: 'Creative' },
  { key: 'finance', label: 'Finance' },
]

export function BrowseTemplatesModal({ onClose, onUseTemplate }: BrowseTemplatesModalProps) {
  const [templates, setTemplates] = useState<Template[]>([])
  const [filteredTemplates, setFilteredTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchTemplates()
  }, [])

  useEffect(() => {
    filterTemplates()
  }, [templates, selectedCategory, searchQuery])

  const fetchTemplates = async () => {
    setLoading(true)
    try {
      const response = await api.templates.getAll()
      if (response.success && response.data) {
        setTemplates(response.data)
      }
    } catch (error) {
      console.error('Failed to fetch templates:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterTemplates = () => {
    let filtered = templates

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(t => t.category === selectedCategory)
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(t =>
        t.name.toLowerCase().includes(query) ||
        t.description.toLowerCase().includes(query)
      )
    }

    setFilteredTemplates(filtered)
  }

  const handleUseTemplate = (templateId: string) => {
    onUseTemplate(templateId)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-4xl bg-card rounded-2xl border border-border shadow-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 rounded-lg p-2 text-foreground-muted hover:bg-surface hover:text-foreground transition"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-3 mb-4">
            <div className="rounded-xl bg-primary/10 p-2">
              <Sparkles size={24} className="text-primary" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-foreground">Browse Templates</h2>
              <p className="text-foreground-muted">Quick-start your habit journey</p>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
            <input
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {/* Categories */}
        <div className="px-6 py-4 border-b border-border overflow-x-auto">
          <div className="flex gap-2">
            {CATEGORIES.map(cat => (
              <button
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition ${
                  selectedCategory === cat.key
                    ? 'bg-primary text-white'
                    : 'bg-surface text-foreground-muted hover:bg-surface-hover hover:text-foreground'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Templates Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p className="text-foreground-muted mt-4">Loading templates...</p>
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-foreground-muted">No templates found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTemplates.map(template => (
                <button
                  key={template.id}
                  onClick={() => handleUseTemplate(template.id)}
                  className="text-left p-4 rounded-xl border-2 border-border bg-background hover:border-primary hover:bg-primary/5 transition-all group"
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className="rounded-lg bg-surface p-2 text-2xl group-hover:bg-primary/10 transition">
                      {template.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground mb-1 truncate">{template.name}</h3>
                      <p className="text-xs text-foreground-muted line-clamp-2">{template.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex flex-col gap-1">
                      {template.type === 'numeric' && template.target_value && (
                        <span className="text-xs text-primary font-medium">
                          {template.target_value} {template.target_unit}
                        </span>
                      )}
                      <span className="text-xs text-foreground-muted capitalize">
                        {template.category}
                      </span>
                    </div>
                    <div className="rounded-full bg-primary p-1.5 opacity-0 group-hover:opacity-100 transition">
                      <Check size={14} className="text-white" />
                    </div>
                  </div>

                  {template.usage_count > 0 && (
                    <div className="mt-2 pt-2 border-t border-border">
                      <span className="text-xs text-foreground-muted">
                        Used by {template.usage_count} {template.usage_count === 1 ? 'person' : 'people'}
                      </span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
