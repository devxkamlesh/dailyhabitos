'use client'

import { useEffect, useState } from 'react'
import { X, Info, AlertTriangle, CheckCircle, Sparkles } from 'lucide-react'

interface Announcement {
  id: string
  title: string
  content: string
  type: 'info' | 'warning' | 'success' | 'promo'
  priority: number
}

const typeConfig = {
  info: { icon: Info, bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400' },
  warning: { icon: AlertTriangle, bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400' },
  success: { icon: CheckCircle, bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-400' },
  promo: { icon: Sparkles, bg: 'bg-purple-500/10', border: 'border-purple-500/30', text: 'text-purple-400' },
}

export function AnnouncementBanner() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAnnouncements()
  }, [])

  async function fetchAnnouncements() {
    try {
      const res = await fetch('/api/announcements')
      if (res.ok) {
        const data = await res.json()
        if (data.success) setAnnouncements(data.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch announcements:', error)
    } finally {
      setLoading(false)
    }
  }

  async function dismissAnnouncement(id: string) {
    setAnnouncements(prev => prev.filter(a => a.id !== id))
    try {
      await fetch(`/api/announcements/${id}/dismiss`, { method: 'POST' })
    } catch (error) {
      console.error('Failed to dismiss announcement:', error)
    }
  }

  if (loading || announcements.length === 0) return null

  return (
    <div className="space-y-3">
      {announcements.map(announcement => {
        const config = typeConfig[announcement.type] || typeConfig.info
        const Icon = config.icon

        return (
          <div
            key={announcement.id}
            className={`relative p-4 rounded-xl border ${config.bg} ${config.border}`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-1.5 rounded-lg ${config.bg}`}>
                <Icon className={`h-4 w-4 ${config.text}`} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className={`font-semibold ${config.text}`}>{announcement.title}</h3>
                <p className="text-sm text-foreground-muted mt-0.5">{announcement.content}</p>
              </div>
              <button
                onClick={() => dismissAnnouncement(announcement.id)}
                className="p-1 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
