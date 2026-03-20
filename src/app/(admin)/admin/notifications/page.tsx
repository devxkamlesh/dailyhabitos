'use client'

import { useEffect, useState, useCallback } from 'react'
import { 
  Bell, Plus, Send, X, RefreshCw, Mail, Smartphone, BarChart3, Clock, 
  CheckCircle, XCircle, Loader2, Eye, Calendar, Flame, User, TestTube
} from 'lucide-react'

interface NotificationStats {
  totalSubscriptions: number
  activeSubscriptions: number
  totalSent: number
  totalClicked: number
  totalFailed: number
  clickRate: string | number
  queuePending: number
  queueProcessing: number
}

interface NotificationLog {
  id: string
  user_id: string
  channel: string
  title: string
  body: string
  status: string
  error_message: string | null
  created_at: string
}

interface QueueItem {
  id: string
  user_id: string
  title: string
  body: string
  channel: string
  status: string
  priority: string
  scheduled_at: string
  error_message: string | null
  retry_count: number
}

interface UpcomingHabit {
  id: string
  name: string
  icon: string | null
  reminder_time: string
  user_id: string
  user_email: string
  user_name: string
  current_streak: number
  is_completed_today: boolean
  has_push_enabled: boolean
}

interface UpcomingStats {
  total: number
  upcoming: number
  completed: number
  pushEnabled: number
}


export default function NotificationsPage() {
  const [stats, setStats] = useState<NotificationStats | null>(null)
  const [recentLogs, setRecentLogs] = useState<NotificationLog[]>([])
  const [queueItems, setQueueItems] = useState<QueueItem[]>([])
  const [upcomingHabits, setUpcomingHabits] = useState<UpcomingHabit[]>([])
  const [upcomingStats, setUpcomingStats] = useState<UpcomingStats | null>(null)
  const [currentTime, setCurrentTime] = useState('')
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'upcoming' | 'logs' | 'queue'>('upcoming')
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [testingEmail, setTestingEmail] = useState(false)

  const [formData, setFormData] = useState({
    title: '',
    body: '',
    url: '',
    channel: 'push' as 'push' | 'email' | 'both',
    target: 'all' as 'all' | 'premium' | 'free',
  })

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, queueRes, upcomingRes] = await Promise.all([
        fetch('/api/admin/notifications'),
        fetch('/api/admin/notifications/queue'),
        fetch('/api/admin/notifications/upcoming-habits'),
      ])
      
      const statsData = await statsRes.json()
      if (statsData.stats) setStats(statsData.stats)
      if (statsData.recentLogs) setRecentLogs(statsData.recentLogs)
      
      const queueData = await queueRes.json()
      if (queueData.items) setQueueItems(queueData.items)

      const upcomingData = await upcomingRes.json()
      if (upcomingData.upcoming) setUpcomingHabits(upcomingData.upcoming)
      if (upcomingData.stats) setUpcomingStats(upcomingData.stats)
      if (upcomingData.currentTime) setCurrentTime(upcomingData.currentTime)
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  useEffect(() => {
    if (!autoRefresh) return
    
    // Only refresh when tab is visible
    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchData()
      }
    }, 30000) // Refresh every 30 seconds (reduced from 5s)
    
    return () => clearInterval(interval)
  }, [autoRefresh, fetchData])

  // Refresh when tab becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && autoRefresh) {
        fetchData()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [autoRefresh, fetchData])


  async function sendNotification() {
    if (!formData.title || !formData.body) return
    setSaving(true)
    try {
      const res = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        fetchData()
        setShowModal(false)
        setFormData({ title: '', body: '', url: '', channel: 'push', target: 'all' })
        alert(`Queued ${data.queued} notifications`)
      } else {
        alert(data.error || 'Failed to send')
      }
    } finally {
      setSaving(false)
    }
  }

  async function sendTestEmail() {
    setTestingEmail(true)
    try {
      const res = await fetch('/api/admin/notifications/test-email', { 
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      const data = await res.json()
      
      if (res.status === 401) {
        alert('Unauthorized: Please log in again')
      } else if (res.status === 403) {
        alert('Forbidden: Admin access required')
      } else if (data.success) {
        alert(`✅ Test email sent to ${data.email}!\n\nCheck your inbox (and spam folder).`)
      } else {
        alert(`Failed: ${data.error}`)
      }
    } catch (error) {
      console.error('Test email error:', error)
      alert('Failed to send test email')
    } finally {
      setTestingEmail(false)
    }
  }

  async function retryFailed() {
    try {
      const res = await fetch('/api/admin/notifications/retry', { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        alert(`Retrying ${data.count} failed notifications`)
        fetchData()
      }
    } catch (error) {
      console.error('Retry failed:', error)
    }
  }

  async function clearQueue() {
    if (!confirm('Clear all pending notifications from queue?')) return
    try {
      await fetch('/api/admin/notifications/queue', { method: 'DELETE' })
      fetchData()
    } catch (error) {
      console.error('Clear queue failed:', error)
    }
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      delivered: 'text-green-400 bg-green-500/20',
      sent: 'text-green-400 bg-green-500/20',
      clicked: 'text-blue-400 bg-blue-500/20',
      failed: 'text-red-400 bg-red-500/20',
      pending: 'text-amber-400 bg-amber-500/20',
      processing: 'text-blue-400 bg-blue-500/20',
    }
    return colors[status] || 'text-gray-400 bg-gray-500/20'
  }

  const formatTime = (time: string) => {
    const [h, m] = time.split(':')
    const hour = parseInt(h)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const hour12 = hour % 12 || 12
    return `${hour12}:${m} ${ampm}`
  }


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Notifications</h1>
          <p className="text-foreground-muted">Monitor push, email & habit reminders</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`flex items-center gap-2 px-3 py-2 border rounded-lg transition-colors ${
              autoRefresh ? 'border-green-500 bg-green-500/10 text-green-400' : 'border-border hover:bg-surface'
            }`}
          >
            {autoRefresh ? <Loader2 className="h-4 w-4 animate-spin" /> : <Clock className="h-4 w-4" />}
            {autoRefresh ? 'Live' : 'Auto'}
          </button>
          <button onClick={fetchData} disabled={loading}
            className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-surface disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
            <Plus className="h-4 w-4" /> Send
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4 lg:grid-cols-8">
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-2 mb-1">
            <Smartphone className="h-4 w-4 text-blue-400" />
            <p className="text-xs text-foreground-muted">Subscribed</p>
          </div>
          <p className="text-xl font-bold text-foreground">{stats?.activeSubscriptions || 0}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="h-4 w-4 text-purple-400" />
            <p className="text-xs text-foreground-muted">Upcoming</p>
          </div>
          <p className="text-xl font-bold text-purple-400">{upcomingStats?.upcoming || 0}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="h-4 w-4 text-amber-400" />
            <p className="text-xs text-foreground-muted">Pending</p>
          </div>
          <p className="text-xl font-bold text-amber-400">{stats?.queuePending || 0}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-2 mb-1">
            <Loader2 className="h-4 w-4 text-blue-400" />
            <p className="text-xs text-foreground-muted">Processing</p>
          </div>
          <p className="text-xl font-bold text-blue-400">{stats?.queueProcessing || 0}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle className="h-4 w-4 text-green-400" />
            <p className="text-xs text-foreground-muted">Sent</p>
          </div>
          <p className="text-xl font-bold text-green-400">{stats?.totalSent || 0}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-2 mb-1">
            <XCircle className="h-4 w-4 text-red-400" />
            <p className="text-xs text-foreground-muted">Failed</p>
          </div>
          <p className="text-xl font-bold text-red-400">{stats?.totalFailed || 0}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-2 mb-1">
            <Eye className="h-4 w-4 text-cyan-400" />
            <p className="text-xs text-foreground-muted">Clicked</p>
          </div>
          <p className="text-xl font-bold text-cyan-400">{stats?.totalClicked || 0}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="h-4 w-4 text-foreground-muted" />
            <p className="text-xs text-foreground-muted">CTR</p>
          </div>
          <p className="text-xl font-bold text-foreground">{stats?.clickRate || 0}%</p>
        </div>
      </div>


      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        <button onClick={sendTestEmail} disabled={testingEmail}
          className="flex items-center gap-2 px-3 py-1.5 text-sm border border-purple-500/50 text-purple-400 rounded-lg hover:bg-purple-500/10 disabled:opacity-50">
          <TestTube className="h-3 w-3" />
          {testingEmail ? 'Sending...' : 'Test Email'}
        </button>
        <button onClick={retryFailed}
          className="flex items-center gap-2 px-3 py-1.5 text-sm border border-amber-500/50 text-amber-400 rounded-lg hover:bg-amber-500/10">
          <RefreshCw className="h-3 w-3" /> Retry Failed
        </button>
        <button onClick={clearQueue}
          className="flex items-center gap-2 px-3 py-1.5 text-sm border border-red-500/50 text-red-400 rounded-lg hover:bg-red-500/10">
          <X className="h-3 w-3" /> Clear Queue
        </button>
        {currentTime && (
          <span className="flex items-center gap-2 px-3 py-1.5 text-sm text-foreground-muted">
            <Clock className="h-3 w-3" /> IST: {formatTime(currentTime)}
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        <button onClick={() => setActiveTab('upcoming')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'upcoming' ? 'border-primary text-primary' : 'border-transparent text-foreground-muted hover:text-foreground'
          }`}>
          Upcoming Habits ({upcomingStats?.upcoming || 0})
        </button>
        <button onClick={() => setActiveTab('logs')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'logs' ? 'border-primary text-primary' : 'border-transparent text-foreground-muted hover:text-foreground'
          }`}>
          Logs ({recentLogs.length})
        </button>
        <button onClick={() => setActiveTab('queue')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'queue' ? 'border-primary text-primary' : 'border-transparent text-foreground-muted hover:text-foreground'
          }`}>
          Queue ({queueItems.length})
        </button>
      </div>


      {/* Content */}
      <div className="rounded-xl border border-border bg-card">
        {loading ? (
          <div className="p-6 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-4 animate-pulse">
                <div className="h-8 w-8 bg-card-hover rounded-full" />
                <div className="flex-1">
                  <div className="h-4 w-48 bg-card-hover rounded mb-1" />
                  <div className="h-3 w-24 bg-card-hover rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : activeTab === 'upcoming' ? (
          upcomingHabits.length === 0 ? (
            <div className="p-12 text-center">
              <Calendar className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
              <p className="text-foreground-muted">No habits with reminders set</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {upcomingHabits.map((habit) => {
                const isUpcoming = !habit.is_completed_today && habit.reminder_time >= currentTime
                return (
                  <div key={habit.id} className={`flex items-center gap-4 p-4 ${
                    habit.is_completed_today ? 'opacity-50' : isUpcoming ? 'bg-primary/5' : ''
                  }`}>
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full text-lg ${
                      habit.is_completed_today ? 'bg-green-500/20' : isUpcoming ? 'bg-primary/20' : 'bg-surface'
                    }`}>
                      {habit.icon || '📋'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-foreground truncate">{habit.name}</p>
                        {habit.current_streak > 0 && (
                          <span className="flex items-center gap-1 text-xs text-amber-400">
                            <Flame className="h-3 w-3" /> {habit.current_streak}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-foreground-muted">
                        <User className="h-3 w-3" />
                        <span className="truncate">{habit.user_name}</span>
                        <span className="text-foreground-muted/50">•</span>
                        <span className="truncate">{habit.user_email}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        isUpcoming ? 'bg-primary/20 text-primary' : 'bg-surface text-foreground-muted'
                      }`}>
                        {formatTime(habit.reminder_time)}
                      </span>
                      {habit.is_completed_today ? (
                        <CheckCircle className="h-4 w-4 text-green-400" />
                      ) : habit.has_push_enabled ? (
                        <Bell className="h-4 w-4 text-primary" />
                      ) : (
                        <Bell className="h-4 w-4 text-foreground-muted/30" />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )
        ) : activeTab === 'logs' ? (
          recentLogs.length === 0 ? (
            <div className="p-12 text-center">
              <Bell className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
              <p className="text-foreground-muted">No notifications sent yet</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentLogs.map((log) => (
                <div key={log.id} className="flex items-center gap-4 p-4 hover:bg-card-hover/50">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    log.channel === 'push' ? 'bg-blue-500/20' : 'bg-purple-500/20'
                  }`}>
                    {log.channel === 'push' ? <Smartphone className="h-4 w-4 text-blue-400" /> : <Mail className="h-4 w-4 text-purple-400" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{log.title}</p>
                    <p className="text-xs text-foreground-muted truncate">{log.body}</p>
                    <p className="text-xs text-foreground-muted mt-1">
                      {new Date(log.created_at).toLocaleString()}
                      {log.error_message && <span className="text-red-400 ml-2">• {log.error_message}</span>}
                    </p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(log.status)}`}>{log.status}</span>
                </div>
              ))}
            </div>
          )
        ) : (
          queueItems.length === 0 ? (
            <div className="p-12 text-center">
              <Clock className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
              <p className="text-foreground-muted">Queue is empty</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {queueItems.map((item) => (
                <div key={item.id} className="flex items-center gap-4 p-4 hover:bg-card-hover/50">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    item.status === 'pending' ? 'bg-amber-500/20' : 'bg-blue-500/20'
                  }`}>
                    {item.status === 'processing' ? <Loader2 className="h-4 w-4 text-blue-400 animate-spin" /> : <Clock className="h-4 w-4 text-amber-400" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{item.title}</p>
                    <p className="text-xs text-foreground-muted">
                      {new Date(item.scheduled_at).toLocaleString()}
                      {item.retry_count > 0 && <span className="text-amber-400 ml-2">• Retry #{item.retry_count}</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      item.priority === 'high' ? 'bg-red-500/20 text-red-400' : 'bg-gray-500/20 text-gray-400'
                    }`}>{item.priority}</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(item.status)}`}>{item.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>


      {/* Send Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Send Notification</h2>
              <button onClick={() => setShowModal(false)} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Title</label>
                <input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Notification title" maxLength={100}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Body</label>
                <textarea value={formData.body} onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                  placeholder="Notification message" rows={3} maxLength={500}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Action URL</label>
                <input type="text" value={formData.url} onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="/dashboard"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Channel</label>
                  <select value={formData.channel} onChange={(e) => setFormData({ ...formData, channel: e.target.value as 'push' | 'email' | 'both' })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground">
                    <option value="push">Push Only</option>
                    <option value="email">Email Only</option>
                    <option value="both">Push + Email</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Target</label>
                  <select value={formData.target} onChange={(e) => setFormData({ ...formData, target: e.target.value as 'all' | 'premium' | 'free' })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground">
                    <option value="all">All Users</option>
                    <option value="premium">Premium</option>
                    <option value="free">Free</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button onClick={() => setShowModal(false)} className="px-4 py-2 text-foreground-muted hover:text-foreground">Cancel</button>
                <button onClick={sendNotification} disabled={saving || !formData.title || !formData.body}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50">
                  <Send className="h-4 w-4" /> {saving ? 'Sending...' : 'Send'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Info */}
      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-medium text-foreground mb-2">Supabase Tables</h3>
        <div className="text-sm text-foreground-muted grid grid-cols-2 gap-1">
          <p>• <code className="bg-surface px-1 rounded">notification_queue</code></p>
          <p>• <code className="bg-surface px-1 rounded">notification_log</code></p>
          <p>• <code className="bg-surface px-1 rounded">push_subscription</code></p>
          <p>• <code className="bg-surface px-1 rounded">user_notification_setting</code></p>
        </div>
      </div>
    </div>
  )
}
