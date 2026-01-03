'use client'

import { useState } from 'react'
import { useNotifications } from '@/lib/hooks/use-notifications'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import {
  Bell,
  Flame,
  Users,
  Trophy,
  ArrowUp,
  Sparkles,
  Inbox,
  Settings,
  Check,
  X,
  Trash2,
} from 'lucide-react'

type NotificationFilter = 'all' | 'habits' | 'social' | 'achievements' | 'system'

const getNotificationIcon = (type: string) => {
  const icons: Record<string, React.ReactNode> = {
    habit_reminder: <Bell className="h-5 w-5 text-primary" />,
    streak_warning: <Flame className="h-5 w-5 text-accent-warning" />,
    friend_request: <Users className="h-5 w-5 text-primary" />,
    achievement: <Trophy className="h-5 w-5 text-accent-warning" />,
    level_up: <ArrowUp className="h-5 w-5 text-accent-success" />,
    system: <Sparkles className="h-5 w-5 text-accent-purple" />,
  }
  return icons[type] || <Bell className="h-5 w-5 text-foreground-muted" />
}

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
  } = useNotifications()

  const [filter, setFilter] = useState<NotificationFilter>('all')

  const filteredNotifications = notifications.filter((n) => {
    if (filter === 'all') return true
    if (filter === 'habits') return n.type === 'habit_reminder' || n.type === 'streak_warning'
    if (filter === 'social') return n.type === 'friend_request'
    if (filter === 'achievements') return n.type === 'achievement' || n.type === 'level_up'
    if (filter === 'system') return n.type === 'system'
    return true
  })

  const getTimeAgo = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  const filters: { id: NotificationFilter; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All', icon: <Inbox className="h-4 w-4" /> },
    { id: 'habits', label: 'Habits', icon: <Bell className="h-4 w-4" /> },
    { id: 'social', label: 'Social', icon: <Users className="h-4 w-4" /> },
    { id: 'achievements', label: 'Achievements', icon: <Trophy className="h-4 w-4" /> },
    { id: 'system', label: 'System', icon: <Settings className="h-4 w-4" /> },
  ]

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Notifications</h1>
          <p className="text-foreground-muted">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
          </p>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground-muted transition hover:bg-surface hover:text-foreground"
            >
              <Check className="h-4 w-4" /> Mark all read
            </button>
          )}
          {notifications.length > 0 && (
            <button
              onClick={clearAll}
              className="flex items-center gap-1.5 rounded-lg border border-accent-error/30 bg-accent-error/10 px-4 py-2 text-sm font-medium text-accent-error transition hover:bg-accent-error/20"
            >
              <Trash2 className="h-4 w-4" /> Clear all
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition ${
              filter === f.id
                ? 'bg-primary text-white'
                : 'border border-border bg-card text-foreground-muted hover:bg-surface hover:text-foreground'
            }`}
          >
            {f.icon}
            {f.label}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      {filteredNotifications.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface">
            <Inbox className="h-8 w-8 text-foreground-muted" />
          </div>
          <h3 className="font-medium text-foreground">No notifications</h3>
          <p className="mt-1 text-sm text-foreground-muted">You are all caught up!</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card">
          <div className="divide-y divide-border">
            {filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                className={`flex items-start gap-4 p-4 transition ${
                  !notification.read ? 'bg-primary/5' : 'hover:bg-surface'
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    !notification.read ? 'bg-primary/10' : 'bg-surface'
                  }`}
                >
                  {getNotificationIcon(notification.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3
                      className={`font-medium ${
                        !notification.read ? 'text-foreground' : 'text-foreground-muted'
                      }`}
                    >
                      {notification.title}
                    </h3>
                    {!notification.read && (
                      <span className="h-2 w-2 rounded-full bg-primary" />
                    )}
                  </div>
                  <p className="text-sm text-foreground-muted line-clamp-2">{notification.message}</p>
                  <p className="mt-1 text-xs text-foreground-muted">
                    {getTimeAgo(notification.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {notification.action_url && (
                    <a
                      href={notification.action_url}
                      className="rounded-lg bg-surface px-3 py-1.5 text-xs font-medium text-foreground-muted transition hover:bg-card hover:text-foreground"
                    >
                      View
                    </a>
                  )}
                  {!notification.read && (
                    <button
                      onClick={() => markAsRead(notification.id)}
                      className="rounded-lg p-2 text-foreground-muted transition hover:bg-surface hover:text-foreground"
                      title="Mark as read"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => deleteNotification(notification.id)}
                    className="rounded-lg p-2 text-foreground-muted transition hover:bg-accent-error/10 hover:text-accent-error"
                    title="Delete"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
