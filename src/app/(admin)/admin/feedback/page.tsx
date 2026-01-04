'use client'

import { useEffect, useState } from 'react'
import { MessageSquare, Search, CheckCircle, Clock, Star, ChevronLeft, ChevronRight } from 'lucide-react'

interface Feedback {
  id: string
  user_id: string
  user_email: string
  type: 'bug' | 'feature' | 'general' | 'complaint'
  subject: string
  message: string
  rating: number | null
  status: 'new' | 'in_progress' | 'resolved' | 'closed'
  created_at: string
}

export default function FeedbackPage() {
  const [feedback, setFeedback] = useState<Feedback[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null)

  useEffect(() => {
    fetchFeedback()
  }, [statusFilter, typeFilter])

  async function fetchFeedback() {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        ...(statusFilter && { status: statusFilter }),
        ...(typeFilter && { type: typeFilter }),
      })
      const res = await fetch(`/api/admin/feedback?${params}`)
      const data = await res.json()
      if (data.success) setFeedback(data.data || [])
    } catch (error) {
      console.error('Failed to fetch feedback:', error)
    } finally {
      setLoading(false)
    }
  }

  async function updateStatus(id: string, status: string) {
    try {
      await fetch(`/api/admin/feedback/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      setFeedback(feedback.map(f => f.id === id ? { ...f, status: status as any } : f))
      if (selectedFeedback?.id === id) {
        setSelectedFeedback({ ...selectedFeedback, status: status as any })
      }
    } catch (error) {
      console.error('Failed to update status:', error)
    }
  }

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      bug: 'text-red-400 bg-red-500/20',
      feature: 'text-blue-400 bg-blue-500/20',
      general: 'text-gray-400 bg-gray-500/20',
      complaint: 'text-amber-400 bg-amber-500/20',
    }
    return colors[type] || colors.general
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      new: 'text-blue-400 bg-blue-500/20',
      in_progress: 'text-amber-400 bg-amber-500/20',
      resolved: 'text-green-400 bg-green-500/20',
      closed: 'text-gray-400 bg-gray-500/20',
    }
    return colors[status] || colors.new
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Feedback</h1>
          <p className="text-foreground-muted">Review and respond to user feedback</p>
        </div>
        <div className="text-sm text-foreground-muted">
          {feedback.filter(f => f.status === 'new').length} new
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Total Feedback</p>
          <p className="text-2xl font-bold text-foreground">{feedback.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">New</p>
          <p className="text-2xl font-bold text-blue-400">{feedback.filter(f => f.status === 'new').length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">In Progress</p>
          <p className="text-2xl font-bold text-amber-400">{feedback.filter(f => f.status === 'in_progress').length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Resolved</p>
          <p className="text-2xl font-bold text-green-400">{feedback.filter(f => f.status === 'resolved').length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 rounded-lg border border-border bg-card text-foreground"
        >
          <option value="">All Status</option>
          <option value="new">New</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-4 py-2 rounded-lg border border-border bg-card text-foreground"
        >
          <option value="">All Types</option>
          <option value="bug">Bug Report</option>
          <option value="feature">Feature Request</option>
          <option value="general">General</option>
          <option value="complaint">Complaint</option>
        </select>
      </div>

      {/* Feedback List */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          {loading ? (
            [...Array(5)].map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-4 animate-pulse">
                <div className="h-5 w-48 bg-card-hover rounded mb-2" />
                <div className="h-4 w-full bg-card-hover rounded" />
              </div>
            ))
          ) : feedback.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <MessageSquare className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
              <p className="text-foreground-muted">No feedback found</p>
            </div>
          ) : (
            feedback.map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedFeedback(item)}
                className={`w-full text-left rounded-xl border bg-card p-4 transition-colors ${
                  selectedFeedback?.id === item.id ? 'border-primary' : 'border-border hover:border-primary/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-medium text-foreground line-clamp-1">{item.subject}</h3>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium shrink-0 ${getTypeColor(item.type)}`}>
                    {item.type}
                  </span>
                </div>
                <p className="text-sm text-foreground-muted line-clamp-2 mb-2">{item.message}</p>
                <div className="flex items-center justify-between text-xs text-foreground-muted">
                  <span>{item.user_email}</span>
                  <span className={`px-2 py-0.5 rounded ${getStatusColor(item.status)}`}>
                    {item.status.replace('_', ' ')}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Detail Panel */}
        {selectedFeedback && (
          <div className="rounded-xl border border-border bg-card p-6 h-fit sticky top-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${getTypeColor(selectedFeedback.type)}`}>
                  {selectedFeedback.type}
                </span>
                <h2 className="text-lg font-semibold text-foreground mt-2">{selectedFeedback.subject}</h2>
              </div>
              {selectedFeedback.rating && (
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${i < selectedFeedback.rating! ? 'text-amber-400 fill-amber-400' : 'text-gray-600'}`}
                    />
                  ))}
                </div>
              )}
            </div>
            <p className="text-foreground-muted mb-4">{selectedFeedback.message}</p>
            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between">
                <span className="text-foreground-muted">From</span>
                <span className="text-foreground">{selectedFeedback.user_email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-foreground-muted">Date</span>
                <span className="text-foreground">{new Date(selectedFeedback.created_at).toLocaleString()}</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Update Status</label>
              <select
                value={selectedFeedback.status}
                onChange={(e) => updateStatus(selectedFeedback.id, e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
              >
                <option value="new">New</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
