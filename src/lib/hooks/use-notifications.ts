'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

export interface Notification {
  id: string
  type: 'habit_reminder' | 'streak_warning' | 'friend_request' | 'achievement' | 'level_up' | 'system'
  title: string
  message: string
  icon: string
  read: boolean
  action_url: string | null
  created_at: string
}

export interface NotificationSettings {
  habit_reminders: boolean
  streak_warnings: boolean
  friend_activity: boolean
  achievements: boolean
  email_notifications: boolean
  push_notifications: boolean
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [settings, setSettings] = useState<NotificationSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true)
      const response = await api.notifications.getAll()
      if (response.success && response.data) {
        setNotifications(response.data.notifications as Notification[])
        setUnreadCount(response.data.unreadCount)
      }
    } catch {
      setError('Failed to load notifications')
    } finally {
      setLoading(false)
    }
  }, [])

  const markAsRead = useCallback(async (id: string) => {
    try {
      const response = await api.notifications.markAsRead(id)
      if (response.success) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, read: true } : n))
        )
        setUnreadCount((prev) => Math.max(0, prev - 1))
      }
    } catch {
      // Silently fail
    }
  }, [])


  const markAllAsRead = useCallback(async () => {
    try {
      const response = await api.notifications.markAllAsRead()
      if (response.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        setUnreadCount(0)
      }
    } catch {
      // Silently fail
    }
  }, [])

  const deleteNotification = useCallback(async (id: string) => {
    try {
      const response = await api.notifications.delete(id)
      if (response.success) {
        const wasUnread = notifications.find((n) => n.id === id)?.read === false
        setNotifications((prev) => prev.filter((n) => n.id !== id))
        if (wasUnread) {
          setUnreadCount((prev) => Math.max(0, prev - 1))
        }
      }
    } catch {
      // Silently fail
    }
  }, [notifications])

  const clearAll = useCallback(async () => {
    try {
      const response = await api.notifications.clearAll()
      if (response.success) {
        setNotifications([])
        setUnreadCount(0)
      }
    } catch {
      // Silently fail
    }
  }, [])

  const updateSettings = useCallback(async (newSettings: Partial<NotificationSettings>) => {
    try {
      const response = await api.notifications.updateSettings(newSettings)
      if (response.success && response.data) {
        setSettings(response.data.settings as NotificationSettings)
      }
    } catch {
      // Silently fail
    }
  }, [])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  return {
    notifications,
    unreadCount,
    settings,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    updateSettings,
    refresh: fetchNotifications,
  }
}
