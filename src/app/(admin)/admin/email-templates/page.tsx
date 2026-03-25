'use client'

import { Mail, FileText, Eye, Edit, Trash2, Plus, Search } from 'lucide-react'
import { useState } from 'react'

interface EmailTemplate {
  id: string
  name: string
  subject: string
  description: string
  category: string
  last_updated: string
  usage_count: number
}

export default function EmailTemplatesPage() {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')

  // Mock data - replace with actual API call
  const templates: EmailTemplate[] = [
    {
      id: '1',
      name: 'Welcome Email',
      subject: 'Welcome to Daily Habit OS!',
      description: 'Sent to new users after signup',
      category: 'onboarding',
      last_updated: '2026-01-20',
      usage_count: 245
    },
    {
      id: '2',
      name: 'Password Reset',
      subject: 'Reset Your Password',
      description: 'Password reset request email',
      category: 'authentication',
      last_updated: '2026-01-18',
      usage_count: 89
    },
    {
      id: '3',
      name: 'Subscription Expiry',
      subject: 'Your Subscription is Expiring',
      description: 'Sent when subscription is about to expire',
      category: 'billing',
      last_updated: '2026-01-22',
      usage_count: 34
    },
    {
      id: '4',
      name: 'Weekly Summary',
      subject: 'Your Weekly Progress Report',
      description: 'Weekly habit completion summary',
      category: 'engagement',
      last_updated: '2026-01-15',
      usage_count: 567
    }
  ]

  const categories = [...new Set(templates.map(t => t.category))]
  const filteredTemplates = templates.filter(t =>
    (t.name.toLowerCase().includes(search.toLowerCase()) || 
     t.subject.toLowerCase().includes(search.toLowerCase())) &&
    (!categoryFilter || t.category === categoryFilter)
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" />
            Email Template Manager
          </h1>
          <p className="text-sm text-foreground-muted">Manage and customize email templates</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
          <Plus className="h-4 w-4" />
          New Template
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Total Templates</p>
          <p className="text-2xl font-bold text-foreground">{templates.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Categories</p>
          <p className="text-2xl font-bold text-purple-400">{categories.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Total Sent</p>
          <p className="text-2xl font-bold text-green-400">
            {templates.reduce((sum, t) => sum + t.usage_count, 0)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Most Used</p>
          <p className="text-sm font-medium text-foreground truncate">
            {templates.sort((a, b) => b.usage_count - a.usage_count)[0]?.name || 'N/A'}
          </p>
        </div>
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

      {/* Templates List */}
      <div className="space-y-3">
        {filteredTemplates.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-12 text-center">
            <Mail className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
            <p className="text-foreground-muted">No templates found</p>
          </div>
        ) : (
          filteredTemplates.map((template) => (
            <div
              key={template.id}
              className="rounded-xl border border-border bg-card p-6 hover:border-primary/50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <Mail className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-foreground">{template.name}</h3>
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-primary/20 text-primary">
                      {template.category}
                    </span>
                  </div>
                  <p className="text-sm text-foreground-muted mb-1">
                    <strong>Subject:</strong> {template.subject}
                  </p>
                  <p className="text-sm text-foreground-muted mb-3">{template.description}</p>
                  <div className="flex items-center gap-4 text-xs text-foreground-muted">
                    <span>Last updated: {new Date(template.last_updated).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>Sent {template.usage_count} times</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 ml-4">
                  <button
                    className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover transition-colors"
                    title="Preview"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover transition-colors"
                    title="Edit"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Info Box */}
      <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
        <p className="text-sm text-blue-600 dark:text-blue-400">
          💡 <strong>Note:</strong> This is the template manager for system email templates. 
          For sending manual broadcasts, use the <a href="/admin/broadcast" className="underline">Email Broadcast</a> page.
        </p>
      </div>
    </div>
  )
}
