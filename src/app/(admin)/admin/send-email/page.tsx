'use client'

import { useState, useEffect } from 'react'
import { 
  Mail, Send, Search, User, Users, X, CheckCircle, 
  AlertCircle, Loader2, ArrowLeft, Eye, Code, FileText
} from 'lucide-react'
import Link from 'next/link'

interface UserResult {
  id: string
  email: string
  full_name: string | null
  username: string | null
  avatar_url: string | null
}

interface EmailTemplate {
  id: string
  key: string
  name: string
  subject: string
  body_html: string
}

export default function SendEmailPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<UserResult[]>([])
  const [selectedUsers, setSelectedUsers] = useState<UserResult[]>([])
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [searching, setSearching] = useState(false)
  const [sending, setSending] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null)
  const [activeTab, setActiveTab] = useState<'compose' | 'template'>('compose')
  
  const [formData, setFormData] = useState({
    subject: '',
    body: '',
    isHtml: false,
    templateId: '',
  })

  // Fetch templates
  useEffect(() => {
    async function fetchTemplates() {
      try {
        const res = await fetch('/api/admin/email-templates')
        const data = await res.json()
        if (data.success) {
          setTemplates(data.data || [])
        }
      } catch (error) {
        console.error('Failed to fetch templates:', error)
      }
    }
    fetchTemplates()
  }, [])

  // Search users
  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([])
      return
    }

    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await fetch(`/api/admin/users/search?q=${encodeURIComponent(searchQuery)}&limit=10`)
        const data = await res.json()
        if (data.success) {
          setSearchResults(data.users || [])
        }
      } catch (error) {
        console.error('Search failed:', error)
      } finally {
        setSearching(false)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  const addUser = (user: UserResult) => {
    if (!selectedUsers.find(u => u.id === user.id)) {
      setSelectedUsers([...selectedUsers, user])
    }
    setSearchQuery('')
    setSearchResults([])
  }

  const removeUser = (userId: string) => {
    setSelectedUsers(selectedUsers.filter(u => u.id !== userId))
  }

  const selectTemplate = (template: EmailTemplate) => {
    setFormData({
      ...formData,
      subject: template.subject,
      body: template.body_html,
      isHtml: true,
      templateId: template.id,
    })
    setActiveTab('compose')
  }

  const sendEmail = async () => {
    if (!formData.subject || !formData.body || selectedUsers.length === 0) return
    
    setSending(true)
    setResult(null)
    
    try {
      const res = await fetch('/api/admin/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userIds: selectedUsers.map(u => u.id),
          emails: selectedUsers.map(u => u.email),
          subject: formData.subject,
          body: formData.body,
          isHtml: formData.isHtml,
        }),
      })
      
      const data = await res.json()
      
      if (data.success) {
        setResult({ 
          success: true, 
          message: `Email sent to ${data.sent} user(s) successfully!` 
        })
        // Reset form
        setFormData({ subject: '', body: '', isHtml: false, templateId: '' })
        setSelectedUsers([])
      } else {
        setResult({ success: false, message: data.error || 'Failed to send email' })
      }
    } catch (error) {
      setResult({ success: false, message: 'Network error' })
    } finally {
      setSending(false)
    }
  }

  const getEmailPreviewHtml = () => {
    if (formData.isHtml) {
      return formData.body
    }
    // Convert plain text to simple HTML
    return `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1d1d1f; margin-bottom: 16px;">${formData.subject}</h2>
        <div style="color: #6e6e73; line-height: 1.6; white-space: pre-wrap;">${formData.body}</div>
      </div>
    `
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/emails" className="p-2 rounded-lg hover:bg-surface transition-colors">
          <ArrowLeft className="h-5 w-5 text-foreground-muted" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Send Email</h1>
          <p className="text-foreground-muted">Send email to specific users</p>
        </div>
      </div>

      {/* Result Alert */}
      {result && (
        <div className={`flex items-center gap-3 p-4 rounded-xl border ${
          result.success 
            ? 'bg-green-500/10 border-green-500/30 text-green-400' 
            : 'bg-red-500/10 border-red-500/30 text-red-400'
        }`}>
          {result.success ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          <span>{result.message}</span>
          <button onClick={() => setResult(null)} className="ml-auto">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Recipients & Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* User Selection */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Select Recipients
            </h2>

            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by email, name, or username..."
                className="w-full pl-10 pr-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
              />
              {searching && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-foreground-muted" />
              )}
            </div>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="mb-4 rounded-lg border border-border bg-surface divide-y divide-border max-h-48 overflow-y-auto">
                {searchResults.map(user => (
                  <button
                    key={user.id}
                    onClick={() => addUser(user)}
                    className="w-full flex items-center gap-3 p-3 hover:bg-card-hover transition-colors text-left"
                  >
                    <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
                      {user.avatar_url ? (
                        <img src={user.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" />
                      ) : (
                        <User className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate text-sm">
                        {user.full_name || user.username || 'Unknown'}
                      </p>
                      <p className="text-xs text-foreground-muted truncate">{user.email}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Selected Users */}
            {selectedUsers.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedUsers.map(user => (
                  <div
                    key={user.id}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/20 text-blue-400"
                  >
                    <Mail className="h-3 w-3" />
                    <span className="text-sm">{user.email}</span>
                    <button onClick={() => removeUser(user.id)} className="hover:text-red-400">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {selectedUsers.length === 0 && searchQuery.length < 2 && (
              <p className="text-sm text-foreground-muted">Type at least 2 characters to search users</p>
            )}
          </div>

          {/* Tabs */}
          <div className="flex gap-1 p-1 bg-surface rounded-lg w-fit">
            <button
              onClick={() => setActiveTab('compose')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'compose' 
                  ? 'bg-card text-foreground shadow-sm' 
                  : 'text-foreground-muted hover:text-foreground'
              }`}
            >
              <FileText className="h-4 w-4" />
              Compose
            </button>
            <button
              onClick={() => setActiveTab('template')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'template' 
                  ? 'bg-card text-foreground shadow-sm' 
                  : 'text-foreground-muted hover:text-foreground'
              }`}
            >
              <Code className="h-4 w-4" />
              Templates
            </button>
          </div>

          {/* Compose Tab */}
          {activeTab === 'compose' && (
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <Mail className="h-5 w-5 text-primary" />
                Email Content
              </h2>

              <div className="space-y-4">
                {/* Subject */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Subject *</label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="Email subject line"
                    className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                {/* HTML Toggle */}
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isHtml}
                      onChange={(e) => setFormData({ ...formData, isHtml: e.target.checked })}
                      className="rounded border-border"
                    />
                    <span className="text-sm text-foreground">HTML Email</span>
                  </label>
                  <button
                    onClick={() => setShowPreview(true)}
                    className="flex items-center gap-1 text-sm text-primary hover:underline"
                  >
                    <Eye className="h-4 w-4" />
                    Preview
                  </button>
                </div>

                {/* Body */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    {formData.isHtml ? 'HTML Body *' : 'Message *'}
                  </label>
                  <textarea
                    value={formData.body}
                    onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                    placeholder={formData.isHtml ? '<html>...</html>' : 'Your email message...'}
                    rows={12}
                    className={`w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary resize-none ${
                      formData.isHtml ? 'font-mono text-sm' : ''
                    }`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Templates Tab */}
          {activeTab === 'template' && (
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="font-semibold text-foreground mb-4">Select Template</h2>
              
              {templates.length === 0 ? (
                <div className="text-center py-8">
                  <Mail className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
                  <p className="text-foreground-muted">No templates available</p>
                  <Link href="/admin/emails" className="text-primary text-sm hover:underline">
                    Create templates →
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {templates.map(template => (
                    <button
                      key={template.id}
                      onClick={() => selectTemplate(template)}
                      className={`w-full text-left p-4 rounded-lg border transition-all ${
                        formData.templateId === template.id
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:bg-surface'
                      }`}
                    >
                      <p className="font-medium text-foreground">{template.name}</p>
                      <p className="text-sm text-foreground-muted">{template.subject}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column - Summary & Actions */}
        <div className="space-y-6">
          {/* Summary */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-semibold text-foreground mb-4">Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-foreground-muted">Recipients</span>
                <span className="font-medium text-foreground">{selectedUsers.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-foreground-muted">Subject</span>
                <span className="font-medium text-foreground truncate max-w-[150px]">
                  {formData.subject || '-'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-foreground-muted">Format</span>
                <span className="font-medium text-foreground">
                  {formData.isHtml ? 'HTML' : 'Plain Text'}
                </span>
              </div>
            </div>
          </div>

          {/* Send Button */}
          <button
            onClick={sendEmail}
            disabled={sending || !formData.subject || !formData.body || selectedUsers.length === 0}
            className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-primary text-white rounded-xl hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {sending ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
            {sending ? 'Sending...' : `Send Email`}
          </button>

          {/* Quick Info */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <p className="text-sm text-amber-400">
              <strong>Note:</strong> Emails are sent via Resend. Make sure your sender domain is verified.
            </p>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h2 className="font-semibold text-foreground">Email Preview</h2>
              <button onClick={() => setShowPreview(false)} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4">
              <div className="mb-4 p-3 rounded-lg bg-surface">
                <p className="text-sm text-foreground-muted">Subject:</p>
                <p className="font-medium text-foreground">{formData.subject || '(No subject)'}</p>
              </div>
              <div className="rounded-lg bg-white overflow-hidden">
                <iframe
                  srcDoc={getEmailPreviewHtml()}
                  className="w-full h-96"
                  sandbox=""
                  title="Email Preview"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
