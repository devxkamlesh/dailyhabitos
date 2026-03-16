'use client'

import { useState } from 'react'
import { Send, Users, Mail, Sparkles } from 'lucide-react'

export default function BroadcastPage() {
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [recipient, setRecipient] = useState<'all' | 'active' | 'custom'>('all')
  const [customEmails, setCustomEmails] = useState('')

  async function sendBroadcast() {
    if (!subject || !message) {
      alert('Please fill in subject and message')
      return
    }

    if (recipient === 'custom' && !customEmails) {
      alert('Please enter email addresses')
      return
    }

    const confirmMsg = recipient === 'all' 
      ? 'Send to ALL users?' 
      : recipient === 'active'
      ? 'Send to all ACTIVE subscribers?'
      : `Send to ${customEmails.split(',').length} email(s)?`

    if (!confirm(confirmMsg)) return

    setSending(true)
    try {
      const res = await fetch('/api/admin/broadcast/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          message,
          recipient,
          customEmails: recipient === 'custom' ? customEmails.split(',').map(e => e.trim()) : undefined
        })
      })

      const data = await res.json()
      
      if (data.success) {
        alert(`✅ Broadcast sent to ${data.sent} user(s)!`)
        setSubject('')
        setMessage('')
        setCustomEmails('')
      } else {
        alert(`Failed: ${data.error}`)
      }
    } catch (error) {
      console.error('Broadcast error:', error)
      alert('Failed to send broadcast')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Send className="h-6 w-6 text-primary" />
          Email Broadcast
        </h1>
        <p className="text-sm text-foreground-muted">Send emails directly to users</p>
      </div>

      {/* Broadcast Form */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-6">
        {/* Recipient Selection */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Send To</label>
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => setRecipient('all')}
              className={`p-4 rounded-lg border-2 transition-all ${
                recipient === 'all'
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <Users className="h-5 w-5 mx-auto mb-2 text-primary" />
              <p className="text-sm font-medium text-foreground">All Users</p>
              <p className="text-xs text-foreground-muted">Everyone</p>
            </button>

            <button
              onClick={() => setRecipient('active')}
              className={`p-4 rounded-lg border-2 transition-all ${
                recipient === 'active'
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <Sparkles className="h-5 w-5 mx-auto mb-2 text-green-400" />
              <p className="text-sm font-medium text-foreground">Active Subscribers</p>
              <p className="text-xs text-foreground-muted">Newsletter only</p>
            </button>

            <button
              onClick={() => setRecipient('custom')}
              className={`p-4 rounded-lg border-2 transition-all ${
                recipient === 'custom'
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <Mail className="h-5 w-5 mx-auto mb-2 text-purple-400" />
              <p className="text-sm font-medium text-foreground">Custom List</p>
              <p className="text-xs text-foreground-muted">Specific emails</p>
            </button>
          </div>
        </div>

        {/* Custom Emails Input */}
        {recipient === 'custom' && (
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Email Addresses (comma-separated)
            </label>
            <textarea
              value={customEmails}
              onChange={(e) => setCustomEmails(e.target.value)}
              placeholder="user1@example.com, user2@example.com, user3@example.com"
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground resize-none"
              rows={3}
            />
          </div>
        )}

        {/* Subject */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Subject</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g., Important Update from Daily Habit OS"
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
          />
        </div>

        {/* Message */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Message</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your message here... (HTML supported)"
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground resize-none"
            rows={10}
          />
          <p className="text-xs text-foreground-muted mt-1">
            Tip: You can use HTML tags for formatting
          </p>
        </div>

        {/* Preview */}
        {message && (
          <div className="p-4 rounded-lg bg-surface border border-border">
            <p className="text-xs font-medium text-foreground-muted mb-2">Preview:</p>
            <div 
              className="text-sm text-foreground"
              dangerouslySetInnerHTML={{ __html: message }}
            />
          </div>
        )}

        {/* Send Button */}
        <button
          onClick={sendBroadcast}
          disabled={sending || !subject || !message}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          <Send className="h-4 w-4" />
          {sending ? 'Sending...' : 'Send Broadcast'}
        </button>
      </div>

      {/* Warning */}
      <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
        <p className="text-sm text-yellow-600 dark:text-yellow-400">
          ⚠️ <strong>Warning:</strong> This will send emails immediately. Make sure to review your message before sending.
        </p>
      </div>
    </div>
  )
}
