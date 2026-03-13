'use client'

import { useState, useEffect } from 'react'
import { X, Search, Sparkles } from 'lucide-react'
import { api } from '@/lib/api/client'
import * as LucideIcons from 'lucide-react'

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

// Helper function to get Lucide icon component from string name
const getIconComponent = (iconName: string) => {
  // Convert kebab-case to PascalCase (e.g., 'pen-tool' -> 'PenTool')
  const pascalCase = iconName
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
  
  const IconComponent = (LucideIcons as any)[pascalCase]
  return IconComponent || LucideIcons.Circle
}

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-5xl bg-card rounded-2xl border border-border shadow-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-foreground-muted hover:bg-surface hover:text-foreground transition"
        >
          <X size={20} />
        </button>

        {/* Compact Header */}
        <div className="p-5 border-b border-border">
          <div className="flex items-center gap-3 mb-4">
            <div className="rounded-xl bg-primary/10 p-2">
              <Sparkles size={20} className="text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">Browse Templates</h2>
              <p className="text-xs text-foreground-muted">Quick-start your habit journey</p>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
            <input
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {/* Compact Categories */}
        <div className="px-5 py-3 border-b border-border">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
            {CATEGORIES.map(cat => (
              <button
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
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
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm text-foreground-muted">No templates found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredTemplates.map(template => {
                const IconComponent = getIconComponent(template.icon)
                return (
                  <button
                    key={template.id}
                    onClick={() => handleUseTemplate(template.id)}
                    className="text-left p-4 rounded-xl border border-border bg-background hover:border-primary hover:bg-primary/5 transition-all group"
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <div className="flex-shrink-0 rounded-lg bg-surface p-2 group-hover:bg-primary/10 transition">
                        <IconComponent size={24} className="text-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground text-sm mb-1 truncate">{template.name}</h3>
                        <p className="text-xs text-foreground-muted line-clamp-2 leading-relaxed">{template.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <div className="flex flex-col gap-0.5">
                        {template.type === 'numeric' && template.target_value && (
                          <span className="text-primary font-medium">
                            {template.target_value} {template.target_unit}
                          </span>
                        )}
                        <span className="text-foreground-muted capitalize">
                          {template.category}
                        </span>
                      </div>
                      {template.usage_count > 0 && (
                        <span className="text-foreground-muted">
                          {template.usage_count} {template.usage_count === 1 ? 'use' : 'uses'}
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
