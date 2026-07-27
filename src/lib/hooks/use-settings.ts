'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

export interface UserSettings {
  theme: string
  timezone: string
  sound_effects: boolean
  language: string
  notifications_enabled: boolean
  notification_settings: {
    habit_reminders: boolean
    streak_warnings: boolean
    friend_activity: boolean
    achievements: boolean
    email_notifications: boolean
    push_notifications: boolean
  }
}

export interface AccountInfo {
  email: string
  name: string | null
  plan: string
  created_at: string
  total_xp: number
  level: number
}

export interface UserSession {
  id: string
  device_name: string | null
  device_type: string | null
  browser: string | null
  location: string | null
  last_active: string
  is_current: boolean
}

export function useSettings() {
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [accountInfo, setAccountInfo] = useState<AccountInfo | null>(null)
  const [sessions, setSessions] = useState<UserSession[]>([])
  const [deletionRequest, setDeletionRequest] = useState<{ scheduled_at: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true)
      const response = await api.settings.get()
      if (response.success && response.data) {
        // Cast notification_settings to expected type
        const settingsData = response.data.settings
        if (settingsData) {
          setSettings({
            ...settingsData,
            notification_settings: {
              habit_reminders: settingsData.notification_settings?.habit_reminders ?? true,
              streak_warnings: settingsData.notification_settings?.streak_warnings ?? true,
              friend_activity: settingsData.notification_settings?.friend_activity ?? true,
              achievements: settingsData.notification_settings?.achievements ?? true,
              email_notifications: settingsData.notification_settings?.email_notifications ?? true,
              push_notifications: settingsData.notification_settings?.push_notifications ?? true,
            }
          })
        }
        setAccountInfo(response.data.accountInfo)
      }
    } catch {
      setError('Failed to load settings')
    } finally {
      setLoading(false)
    }
  }, [])


  const updateSettings = useCallback(async (updates: Partial<UserSettings>) => {
    try {
      setSaving(true)
      const response = await api.settings.update(updates)
      if (response.success && response.data) {
        const settingsData = response.data.settings as UserSettings | null
        if (settingsData) {
          setSettings({
            ...settingsData,
            notification_settings: {
              habit_reminders: settingsData.notification_settings?.habit_reminders ?? true,
              streak_warnings: settingsData.notification_settings?.streak_warnings ?? true,
              friend_activity: settingsData.notification_settings?.friend_activity ?? true,
              achievements: settingsData.notification_settings?.achievements ?? true,
              email_notifications: settingsData.notification_settings?.email_notifications ?? true,
              push_notifications: settingsData.notification_settings?.push_notifications ?? true,
            }
          })
        }
        return true
      }
      return false
    } catch {
      setError('Failed to save settings')
      return false
    } finally {
      setSaving(false)
    }
  }, [])

  const fetchSessions = useCallback(async () => {
    try {
      const response = await api.settings.getSessions()
      if (response.success && response.data) {
        setSessions(response.data.sessions)
      }
    } catch {
      // Silently fail
    }
  }, [])

  const revokeSession = useCallback(async (sessionId: string) => {
    try {
      const response = await api.settings.revokeSession(sessionId)
      if (response.success) {
        setSessions((prev) => prev.filter((s) => s.id !== sessionId))
        return true
      }
      return false
    } catch {
      return false
    }
  }, [])

  const revokeAllSessions = useCallback(async () => {
    try {
      const response = await api.settings.revokeAllSessions()
      if (response.success) {
        setSessions([])
        return true
      }
      return false
    } catch {
      return false
    }
  }, [])

  const changePassword = useCallback(async (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => {
    try {
      setSaving(true)
      const response = await api.settings.changePassword(currentPassword, newPassword, confirmPassword)
      return response.success
    } catch {
      return false
    } finally {
      setSaving(false)
    }
  }, [])

  const exportData = useCallback(async (exportType: 'habits' | 'journal' | 'all', format: 'csv' | 'json') => {
    try {
      const response = await api.settings.exportData(exportType, format)
      if (response.success && response.data) {
        return response.data.data
      }
      return null
    } catch {
      return null
    }
  }, [])

  const requestDeletion = useCallback(async (reason?: string) => {
    try {
      const response = await api.settings.requestDeletion(reason)
      if (response.success && response.data) {
        setDeletionRequest({ scheduled_at: response.data.scheduled_at })
        return true
      }
      return false
    } catch {
      return false
    }
  }, [])

  const cancelDeletion = useCallback(async () => {
    try {
      const response = await api.settings.cancelDeletion()
      if (response.success) {
        setDeletionRequest(null)
        return true
      }
      return false
    } catch {
      return false
    }
  }, [])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  return {
    settings,
    accountInfo,
    sessions,
    deletionRequest,
    loading,
    saving,
    error,
    updateSettings,
    fetchSessions,
    revokeSession,
    revokeAllSessions,
    changePassword,
    exportData,
    requestDeletion,
    cancelDeletion,
    refresh: fetchSettings,
  }
}
