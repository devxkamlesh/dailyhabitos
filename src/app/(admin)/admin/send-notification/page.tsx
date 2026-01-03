'use client'

import { useState, useEffect } from 'react'
import { 
  Bell, Send, Search, User, Users, X, CheckCircle, 
  AlertCircle, Loader2, Smartphone, Mail, ArrowLeft
} from 'lucide-react'
import Link from 'next/link'

interface UserResult {
  id: string
  email: string
  full_name: string | null
  username: string | null
  avatar_url: string | null
  has_push: boolean
}

export default function SendNotificationPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<UserResult[]>([])
  const [selectedUsers, setSelectedUsers] = useState<UserResult[]>([])
  const [searching, setSearching] = useState(false)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null)
  
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    url: '',
    channel: 'push' as 'push' | 'email' | 'both',
    icon: '🔔',
  })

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

  const sendNotification = async () => {
    if (!formData.title || !formData.body || selectedUsers.length === 0) return
    
    setSending(true)
    setResult(null)
    
    try {
      const res = await fetch('/api/admin/send-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userIds: selectedUsers.map(u => u.id),
          title: formData.title,
          body: formData.body,
          url: formData.url || undefined,
          channel: formData.channel,
          icon: formData.icon,
        }),
      })
      
      const data = await res.json()
      
      if (data.success) {
        setResult({ 
          success: true, 
          message: `Sent to ${data.sent} user(s). Push: ${data.pushSent || 0}, Email: ${data.emailSent || 0}` 
        })
        // Reset form
        setFormData({ title: '', body: '', url: '', channel: 'push', icon: '🔔' })
        setSelectedUsers([])
      } else {
        setResult({ success: false, message: data.error || 'Failed to send notification' })
      }
    } catch (error) {
      setResult({ success: false, message: 'Network error' })
    } finally {
      setSending(false)
    }
  }

  const icons = ['🔔', '📢', '🎉', '⚡', '🔥', '💡', '📣', '🚀', '⭐', '💪', '🎯', '📌']

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/notifications" className="p-2 rounded-lg hover:bg-surface transition-colors">
          <ArrowLeft className="h-5 w-5 text-foreground-muted" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Send Notification</h1>
          <p className="text-foreground-muted">Send push notification or email to specific users</p>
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
          <div className="mb-4 rounded-lg border border-border bg-surface divide-y divide-border max-h-60 overflow-y-auto">
            {searchResults.map(user => (
              <button
                key={user.id}
                onClick={() => addUser(user)}
                className="w-full flex items-center gap-3 p-3 hover:bg-card-hover transition-colors text-left"
              >
                <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                  {user.avatar_url ? (
                    <img src={user.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <User className="h-5 w-5 text-primary" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">
                    {user.full_name || user.username || 'Unknown'}
                  </p>
                  <p className="text-sm text-foreground-muted truncate">{user.email}</p>
                </div>
                <div className="flex items-center gap-1">
                  {user.has_push && (
                    <span title="Push enabled">
                      <Smartphone className="h-4 w-4 text-green-400" />
                    </span>
                  )}
                  <span title="Email available">
                    <Mail className="h-4 w-4 text-blue-400" />
                  </span>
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
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/20 text-primary"
              >
                <span className="text-sm">{user.full_name || user.email}</span>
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

      {/* Notification Content */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          Notification Content
        </h2>

        <div className="space-y-4">
          {/* Icon Selection */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Icon</label>
            <div className="flex flex-wrap gap-2">
              {icons.map(icon => (
                <button
                  key={icon}
                  onClick={() => setFormData({ ...formData, icon })}
                  className={`h-10 w-10 rounded-lg text-xl flex items-center justify-center transition-all ${
                    formData.icon === icon 
                      ? 'bg-primary text-white scale-110' 
                      : 'bg-surface hover:bg-card-hover'
                  }`}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Title *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Notification title"
              maxLength={100}
              className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <p className="text-xs text-foreground-muted mt-1">{formData.title.length}/100</p>
          </div>

          {/* Body */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Message *</label>
            <textarea
              value={formData.body}
              onChange={(e) => setFormData({ ...formData, body: e.target.value })}
              placeholder="Notification message..."
              rows={4}
              maxLength={500}
              className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
            <p className="text-xs text-foreground-muted mt-1">{formData.body.length}/500</p>
          </div>

          {/* URL */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Action URL (optional)</label>
            <input
              type="text"
              value={formData.url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              placeholder="/dashboard or /habits"
              className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Channel */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Channel</label>
            <div className="flex gap-2">
              {[
                { value: 'push', label: 'Push Only', icon: Smartphone },
                { value: 'email', label: 'Email Only', icon: Mail },
                { value: 'both', label: 'Both', icon: Bell },
              ].map(option => (
                <button
                  key={option.value}
                  onClick={() => setFormData({ ...formData, channel: option.value as 'push' | 'email' | 'both' })}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border transition-all ${
                    formData.channel === option.value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:bg-surface text-foreground-muted'
                  }`}
                >
                  <option.icon className="h-4 w-4" />
                  <span className="text-sm font-medium">{option.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Preview */}
      {formData.title && (
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="font-semibold text-foreground mb-4">Preview</h2>
          <div className="flex items-start gap-3 p-4 rounded-lg bg-surface">
            <span className="text-2xl">{formData.icon}</span>
            <div>
              <p className="font-semibold text-foreground">{formData.title}</p>
              <p className="text-sm text-foreground-muted">{formData.body}</p>
              {formData.url && (
                <p className="text-xs text-primary mt-1">→ {formData.url}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Send Button */}
      <div className="flex justify-end gap-3">
        <Link
          href="/admin/notifications"
          className="px-6 py-3 rounded-lg border border-border text-foreground-muted hover:bg-surface transition-colors"
        >
          Cancel
        </Link>
        <button
          onClick={sendNotification}
          disabled={sending || !formData.title || !formData.body || selectedUsers.length === 0}
          className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {sending ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Send className="h-5 w-5" />
          )}
          {sending ? 'Sending...' : `Send to ${selectedUsers.length} user(s)`}
        </button>
      </div>
    </div>
  )
}
