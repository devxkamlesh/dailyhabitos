'use client'

import { useEffect, useState } from 'react'
import { Mail, Plus, Search, Edit, Trash2, Eye, X, Send, Copy } from 'lucide-react'

interface EmailTemplate {
  id: string
  key: string
  name: string
  subject: string
  body_html: string
  body_text: string
  variables: string[]
  is_active: boolean
  created_at: string
  updated_at: string
}

export default function EmailTemplatesPage() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null)
  const [previewTemplate, setPreviewTemplate] = useState<EmailTemplate | null>(null)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    key: '',
    name: '',
    subject: '',
    body_html: '',
    body_text: '',
    variables: [] as string[],
    is_active: true,
  })

  useEffect(() => {
    fetchTemplates()
  }, [])

  async function fetchTemplates() {
    try {
      const res = await fetch('/api/admin/email-templates')
      const data = await res.json()
      if (data.success) setTemplates(data.data || [])
    } catch (error) {
      console.error('Failed to fetch templates:', error)
    } finally {
      setLoading(false)
    }
  }

  async function saveTemplate() {
    setSaving(true)
    try {
      const url = editingTemplate ? `/api/admin/email-templates/${editingTemplate.id}` : '/api/admin/email-templates'
      const method = editingTemplate ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        fetchTemplates()
        closeModal()
      }
    } finally {
      setSaving(false)
    }
  }

  async function deleteTemplate(id: string) {
    if (!confirm('Are you sure you want to delete this template?')) return
    try {
      await fetch(`/api/admin/email-templates/${id}`, { method: 'DELETE' })
      setTemplates(templates.filter(t => t.id !== id))
    } catch (error) {
      console.error('Failed to delete template:', error)
    }
  }

  function openEdit(template: EmailTemplate) {
    setEditingTemplate(template)
    setFormData({
      key: template.key,
      name: template.name,
      subject: template.subject,
      body_html: template.body_html,
      body_text: template.body_text,
      variables: template.variables,
      is_active: template.is_active,
    })
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingTemplate(null)
    setFormData({
      key: '',
      name: '',
      subject: '',
      body_html: '',
      body_text: '',
      variables: [],
      is_active: true,
    })
  }

  const defaultTemplates = [
    { key: 'welcome', name: 'Welcome Email', subject: 'Welcome to Habitos!' },
    { key: 'password_reset', name: 'Password Reset', subject: 'Reset your password' },
    { key: 'streak_reminder', name: 'Streak Reminder', subject: 'Don\'t lose your streak!' },
    { key: 'weekly_summary', name: 'Weekly Summary', subject: 'Your weekly progress' },
    { key: 'achievement_unlocked', name: 'Achievement Unlocked', subject: 'You earned a new badge!' },
    { key: 'subscription_confirmed', name: 'Subscription Confirmed', subject: 'Welcome to Pro!' },
    { key: 'subscription_expiring', name: 'Subscription Expiring', subject: 'Your subscription is expiring' },
  ]

  const filteredTemplates = templates.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.key.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Email Templates</h1>
          <p className="text-foreground-muted">Manage transactional email templates</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Template
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
        <input
          type="text"
          placeholder="Search templates..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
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
                  <label className="block text-sm font-medium text-foreground mb-1">Key</label>
                  <input
                    type="text"
                    value={formData.key}
                    onChange={(e) => setFormData({ ...formData, key: e.target.value.toLowerCase().replace(/\s/g, '_') })}
                    placeholder="template_key"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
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
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Subject</label>
                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">HTML Body</label>
                <textarea
                  value={formData.body_html}
                  onChange={(e) => setFormData({ ...formData, body_html: e.target.value })}
                  rows={8}
                  placeholder="<html>...</html>"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Plain Text Body</label>
                <textarea
                  value={formData.body_text}
                  onChange={(e) => setFormData({ ...formData, body_text: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Variables (comma-separated)</label>
                <input
                  type="text"
                  value={formData.variables.join(', ')}
                  onChange={(e) => setFormData({ ...formData, variables: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })}
                  placeholder="user_name, streak_count, etc."
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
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
                  onClick={saveTemplate}
                  disabled={saving || !formData.key || !formData.name}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingTemplate ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewTemplate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Preview: {previewTemplate.name}</h2>
              <button onClick={() => setPreviewTemplate(null)} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-foreground-muted mb-1">Subject</p>
                <p className="text-foreground font-medium">{previewTemplate.subject}</p>
              </div>
              <div>
                <p className="text-sm text-foreground-muted mb-1">HTML Preview</p>
                <iframe 
                  srcDoc={previewTemplate.body_html}
                  className="w-full h-64 rounded-lg bg-white border border-border"
                  sandbox=""
                  title="Email Preview"
                />
              </div>
              <div>
                <p className="text-sm text-foreground-muted mb-1">Variables</p>
                <div className="flex flex-wrap gap-2">
                  {previewTemplate.variables.map(v => (
                    <code key={v} className="px-2 py-1 rounded bg-card-hover text-sm">{`{{${v}}}`}</code>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Templates List */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="h-5 w-48 bg-card-hover rounded mb-2" />
              <div className="h-4 w-64 bg-card-hover rounded" />
            </div>
          ))}
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Mail className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted mb-4">No email templates found</p>
          <p className="text-sm text-foreground-muted">Suggested templates:</p>
          <div className="flex flex-wrap justify-center gap-2 mt-2">
            {defaultTemplates.map(t => (
              <span key={t.key} className="px-2 py-1 rounded bg-card-hover text-xs">{t.name}</span>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTemplates.map((template) => (
            <div
              key={template.id}
              className={`rounded-xl border bg-card p-6 ${template.is_active ? 'border-border' : 'border-red-500/30 opacity-60'}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-lg bg-blue-500/20">
                    <Mail className="h-5 w-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{template.name}</h3>
                    <code className="text-xs text-foreground-muted">{template.key}</code>
                    <p className="text-sm text-foreground-muted mt-1">Subject: {template.subject}</p>
                    {template.variables.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {template.variables.map(v => (
                          <code key={v} className="px-1.5 py-0.5 rounded bg-card-hover text-xs">{v}</code>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPreviewTemplate(template)}
                    className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover transition-colors"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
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
          ))}
        </div>
      )}
    </div>
  )
}
