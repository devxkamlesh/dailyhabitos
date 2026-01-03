/**
 * Notification Service
 * Handles in-app notifications, reminders, and alerts
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - notifications → notification
 * - user_settings → user_setting
 * - notification settings → user_notification_setting (primary source)
 */

import { createClient } from '@/lib/supabase/server'

export type NotificationType = 
  | 'habit_reminder' 
  | 'streak_warning' 
  | 'friend_request' 
  | 'achievement' 
  | 'level_up' 
  | 'system'

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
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
  quiet_hours_enabled: boolean
  quiet_hours_start: string | null // HH:MM format
  quiet_hours_end: string | null
}

const DEFAULT_SETTINGS: NotificationSettings = {
  habit_reminders: true,
  streak_warnings: true,
  friend_activity: true,
  achievements: true,
  email_notifications: false,
  push_notifications: true,
  quiet_hours_enabled: false,
  quiet_hours_start: '22:00',
  quiet_hours_end: '08:00',
}

export const NotificationService = {
  /**
   * Get user's notifications
   * V2: Uses notification table
   */
  async getNotifications(userId: string, limit: number = 50): Promise<Notification[]> {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('notification')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error
    return data || []
  },

  /**
   * Get unread notification count
   * V2: Uses notification table with is_read column
   */
  async getUnreadCount(userId: string): Promise<number> {
    const supabase = await createClient()

    const { count, error } = await supabase
      .from('notification')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false)

    if (error) throw error
    return count || 0
  },

  /**
   * Create a notification
   * V2: Uses notification table
   */
  async create(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    icon: string,
    actionUrl?: string
  ): Promise<Notification> {
    const supabase = await createClient()

    // Check user's notification settings
    const settings = await this.getSettings(userId)
    
    // Check if this type of notification is enabled
    const shouldSend = this.shouldSendNotification(type, settings)
    if (!shouldSend) {
      throw new Error('Notification type disabled by user')
    }

    const { data, error } = await supabase
      .from('notification')
      .insert({
        user_id: userId,
        type,
        title,
        message,
        icon,
        action_url: actionUrl || null,
        is_read: false,
      })
      .select()
      .single()

    if (error) throw error
    
    // V2: Map is_read to read for backward compatibility
    return { ...data, read: data.is_read }
  },

  /**
   * Mark notification as read
   * V2: Uses notification table with is_read column
   */
  async markAsRead(userId: string, notificationId: string): Promise<void> {
    const supabase = await createClient()

    const { error } = await supabase
      .from('notification')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', userId)

    if (error) throw error
  },

  /**
   * Mark all notifications as read
   * V2: Uses notification table with is_read column
   */
  async markAllAsRead(userId: string): Promise<void> {
    const supabase = await createClient()

    const { error } = await supabase
      .from('notification')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false)

    if (error) throw error
  },

  /**
   * Delete a notification
   * V2: Uses notification table
   */
  async delete(userId: string, notificationId: string): Promise<void> {
    const supabase = await createClient()

    const { error } = await supabase
      .from('notification')
      .delete()
      .eq('id', notificationId)
      .eq('user_id', userId)

    if (error) throw error
  },

  /**
   * Delete all notifications
   * V2: Uses notification table
   */
  async deleteAll(userId: string): Promise<void> {
    const supabase = await createClient()

    const { error } = await supabase
      .from('notification')
      .delete()
      .eq('user_id', userId)

    if (error) throw error
  },

  /**
   * Get notification settings
   * V2: Uses user_notification_setting table (primary) with fallback to user_setting
   */
  async getSettings(userId: string): Promise<NotificationSettings> {
    const supabase = await createClient()

    // Try user_notification_setting first (primary source)
    const { data: notifSettings } = await supabase
      .from('user_notification_setting')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (notifSettings) {
      return {
        habit_reminders: notifSettings.habit_reminders ?? true,
        streak_warnings: notifSettings.streak_alerts ?? true,
        friend_activity: true, // Not in table, default true
        achievements: notifSettings.achievements ?? true,
        email_notifications: notifSettings.email_enabled ?? false,
        push_notifications: notifSettings.push_enabled ?? true,
        quiet_hours_enabled: notifSettings.quiet_hours_enabled ?? false,
        quiet_hours_start: notifSettings.quiet_hours_start || '22:00',
        quiet_hours_end: notifSettings.quiet_hours_end || '08:00',
      }
    }

    // Fallback to user_setting for backward compatibility
    const { data } = await supabase
      .from('user_setting')
      .select('notifications_enabled, email_notifications')
      .eq('user_id', userId)
      .single()

    if (data) {
      return {
        ...DEFAULT_SETTINGS,
        habit_reminders: data.notifications_enabled ?? true,
        streak_warnings: data.notifications_enabled ?? true,
        achievements: data.notifications_enabled ?? true,
        email_notifications: data.email_notifications ?? false,
        push_notifications: data.notifications_enabled ?? true,
      }
    }

    return DEFAULT_SETTINGS
  },

  /**
   * Update notification settings
   * V2: Updates user_notification_setting table (primary) and syncs to user_setting
   */
  async updateSettings(userId: string, settings: Partial<NotificationSettings>): Promise<NotificationSettings> {
    const supabase = await createClient()

    const currentSettings = await this.getSettings(userId)
    const newSettings = { ...currentSettings, ...settings }

    // V2: Upsert to user_notification_setting (primary table)
    const { error: notifError } = await supabase
      .from('user_notification_setting')
      .upsert({
        user_id: userId,
        push_enabled: newSettings.push_notifications,
        email_enabled: newSettings.email_notifications,
        habit_reminders: newSettings.habit_reminders,
        streak_alerts: newSettings.streak_warnings,
        achievements: newSettings.achievements,
        quiet_hours_enabled: newSettings.quiet_hours_enabled,
        quiet_hours_start: newSettings.quiet_hours_start,
        quiet_hours_end: newSettings.quiet_hours_end,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })

    if (notifError) {
      console.error('Error updating user_notification_setting:', notifError)
    }

    // Also sync to user_setting for backward compatibility
    const notificationsEnabled = newSettings.habit_reminders || newSettings.streak_warnings || newSettings.achievements
    const { error: settingError } = await supabase
      .from('user_setting')
      .upsert({
        user_id: userId,
        notifications_enabled: notificationsEnabled,
        email_notifications: newSettings.email_notifications,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })

    if (settingError) {
      console.error('Error syncing to user_setting:', settingError)
    }

    return newSettings
  },

  /**
   * Check if notification should be sent based on settings
   */
  shouldSendNotification(type: NotificationType, settings: NotificationSettings): boolean {
    switch (type) {
      case 'habit_reminder':
      case 'streak_warning':
        return settings.habit_reminders || settings.streak_warnings
      case 'friend_request':
        return settings.friend_activity
      case 'achievement':
      case 'level_up':
        return settings.achievements
      case 'system':
        return true // System notifications always sent
      default:
        return true
    }
  },

  /**
   * Send habit reminder notification
   */
  async sendHabitReminder(userId: string, habitName: string): Promise<Notification | null> {
    try {
      return await this.create(
        userId,
        'habit_reminder',
        'Habit Reminder',
        `Don't forget to complete '${habitName}'!`,
        '🔔',
        '/habits'
      )
    } catch {
      return null
    }
  },

  /**
   * Send streak warning notification
   */
  async sendStreakWarning(userId: string, currentStreak: number): Promise<Notification | null> {
    try {
      return await this.create(
        userId,
        'streak_warning',
        'Streak at Risk!',
        `Complete your habits today to keep your ${currentStreak}-day streak!`,
        '🔥',
        '/habits'
      )
    } catch {
      return null
    }
  },

  /**
   * Send friend request notification
   */
  async sendFriendRequestNotification(userId: string, fromUserName: string): Promise<Notification | null> {
    try {
      return await this.create(
        userId,
        'friend_request',
        'New Friend Request',
        `${fromUserName} wants to be your friend`,
        '👥',
        '/friends'
      )
    } catch {
      return null
    }
  },

  /**
   * Send level up notification
   */
  async sendLevelUpNotification(userId: string, newLevel: number): Promise<Notification | null> {
    try {
      return await this.create(
        userId,
        'level_up',
        'Level Up!',
        `Congratulations! You reached Level ${newLevel}!`,
        '⬆️',
        '/streak'
      )
    } catch {
      return null
    }
  },
}
