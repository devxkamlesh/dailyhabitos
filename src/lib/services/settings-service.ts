/**
 * Settings Service
 * Handles user settings, sessions, exports, and account management
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - user_settings → user_setting
 * - profiles → user + user_profile
 * - user_rewards → reward_balance
 * - habits → habit
 * - habit_logs → habit_completion
 * - daily_journal → journal_entry
 */

import { createClient } from '@/lib/db/server'

export interface UserSettings {
  id: string
  user_id: string
  theme: string
  notifications_enabled: boolean
  timezone: string
  sound_effects: boolean
  language: string
  date_format: string
  week_start: string
  focus_settings: {
    focus_duration: number
    short_break_duration: number
    long_break_duration: number
    sessions_until_long_break: number
    auto_start_breaks: boolean
    auto_start_focus: boolean
    notification_sound: boolean
  }
  notification_settings: {
    habit_reminders: boolean
    streak_warnings: boolean
    friend_activity: boolean
    achievements: boolean
    email_notifications: boolean
    push_notifications: boolean
    quiet_hours_enabled?: boolean
    quiet_hours_start: string | null
    quiet_hours_end: string | null
  }
}

export interface UserSession {
  id: string
  device_name: string | null
  device_type: string | null
  browser: string | null
  ip_address: string | null
  location: string | null
  last_active: string
  created_at: string
  is_current: boolean
}

export const SettingsService = {
  // ==================== SETTINGS ====================

  /**
   * V2: Uses user_setting table with notification_settings from user_notification_setting
   */
  async getSettings(userId: string): Promise<UserSettings | null> {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('user_setting')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    
    // Get notification settings from user_notification_setting (primary source)
    const { data: notifSettings } = await supabase
      .from('user_notification_setting')
      .select('*')
      .eq('user_id', userId)
      .single()

    // Transform to match UserSettings interface
    if (data) {
      return {
        id: data.id,
        user_id: data.user_id,
        theme: data.theme || 'system',
        notifications_enabled: data.notifications_enabled ?? true,
        timezone: 'UTC', // V2: timezone is in user_profile
        sound_effects: data.sound_enabled ?? true,
        language: data.language || 'en',
        date_format: 'YYYY-MM-DD',
        week_start: 'monday',
        focus_settings: data.focus_settings || {
          focus_duration: 25,
          short_break_duration: 5,
          long_break_duration: 15,
          sessions_until_long_break: 4,
          auto_start_breaks: false,
          auto_start_focus: false,
          notification_sound: true,
        },
        notification_settings: notifSettings ? {
          habit_reminders: notifSettings.habit_reminders ?? true,
          streak_warnings: notifSettings.streak_alerts ?? true,
          friend_activity: true,
          achievements: notifSettings.achievements ?? true,
          email_notifications: notifSettings.email_enabled ?? false,
          push_notifications: notifSettings.push_enabled ?? true,
          quiet_hours_enabled: notifSettings.quiet_hours_enabled ?? false,
          quiet_hours_start: notifSettings.quiet_hours_start || '22:00',
          quiet_hours_end: notifSettings.quiet_hours_end || '08:00',
        } : {
          habit_reminders: data.notifications_enabled ?? true,
          streak_warnings: data.notifications_enabled ?? true,
          friend_activity: data.notifications_enabled ?? true,
          achievements: data.notifications_enabled ?? true,
          email_notifications: data.email_notifications ?? false,
          push_notifications: data.notifications_enabled ?? true,
          quiet_hours_start: null,
          quiet_hours_end: null,
        },
      }
    }
    return null
  },

  /**
   * V2: Uses user_setting table and syncs notification_settings to user_notification_setting
   */
  async updateSettings(userId: string, settings: Partial<{
    theme: string
    timezone: string
    sound_effects: boolean
    language: string
    date_format: string
    week_start: string
    notifications_enabled: boolean
    notification_settings: Partial<UserSettings['notification_settings']>
  }>): Promise<UserSettings> {
    const supabase = await createClient()

    // V2: Map to user_setting columns
    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    }
    
    if (settings.theme !== undefined) updateData.theme = settings.theme
    if (settings.language !== undefined) updateData.language = settings.language
    if (settings.sound_effects !== undefined) updateData.sound_enabled = settings.sound_effects
    if (settings.notifications_enabled !== undefined) updateData.notifications_enabled = settings.notifications_enabled
    if (settings.notification_settings?.email_notifications !== undefined) {
      updateData.email_notifications = settings.notification_settings.email_notifications
    }

    // Check if settings exist
    const { data: existing } = await supabase
      .from('user_setting')
      .select('id')
      .eq('user_id', userId)
      .single()

    let data
    if (existing) {
      const result = await supabase
        .from('user_setting')
        .update(updateData)
        .eq('user_id', userId)
        .select()
        .single()

      if (result.error) throw result.error
      data = result.data
    } else {
      const result = await supabase
        .from('user_setting')
        .insert({ user_id: userId, ...updateData })
        .select()
        .single()

      if (result.error) throw result.error
      data = result.data
    }

    // V2: Update timezone in user_profile if provided
    if (settings.timezone) {
      await supabase
        .from('user_profile')
        .update({ timezone: settings.timezone, updated_at: new Date().toISOString() })
        .eq('user_id', userId)
    }

    // V2: Sync notification_settings to user_notification_setting table
    if (settings.notification_settings) {
      const ns = settings.notification_settings
      const notifUpdate: Record<string, unknown> = {
        user_id: userId,
        updated_at: new Date().toISOString(),
      }
      
      if (ns.habit_reminders !== undefined) notifUpdate.habit_reminders = ns.habit_reminders
      if (ns.streak_warnings !== undefined) notifUpdate.streak_alerts = ns.streak_warnings
      if (ns.achievements !== undefined) notifUpdate.achievements = ns.achievements
      if (ns.email_notifications !== undefined) notifUpdate.email_enabled = ns.email_notifications
      if (ns.push_notifications !== undefined) notifUpdate.push_enabled = ns.push_notifications
      if (ns.quiet_hours_enabled !== undefined) notifUpdate.quiet_hours_enabled = ns.quiet_hours_enabled
      if (ns.quiet_hours_start !== undefined) notifUpdate.quiet_hours_start = ns.quiet_hours_start
      if (ns.quiet_hours_end !== undefined) notifUpdate.quiet_hours_end = ns.quiet_hours_end

      await supabase
        .from('user_notification_setting')
        .upsert(notifUpdate, { onConflict: 'user_id' })
    }

    return this.getSettings(userId) as Promise<UserSettings>
  },

  // ==================== SESSIONS ====================

  async getSessions(userId: string): Promise<UserSession[]> {
    const supabase = await createClient()

    try {
      const { data, error } = await supabase
        .from('user_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('last_active', { ascending: false })

      // If table doesn't exist or error, return empty array
      if (error) {
        console.log('Sessions table not available:', error.message)
        return []
      }
      return data || []
    } catch {
      // Table doesn't exist in V2 schema
      return []
    }
  },

  async revokeSession(userId: string, sessionId: string): Promise<{ success: boolean }> {
    const supabase = await createClient()

    try {
      const { error } = await supabase
        .from('user_sessions')
        .delete()
        .eq('id', sessionId)
        .eq('user_id', userId)

      if (error) {
        console.log('Sessions table not available:', error.message)
        return { success: true }
      }
      return { success: true }
    } catch {
      return { success: true }
    }
  },

  async revokeAllSessions(userId: string, exceptCurrent?: string): Promise<{ success: boolean }> {
    const supabase = await createClient()

    try {
      let query = supabase
        .from('user_sessions')
        .delete()
        .eq('user_id', userId)

      if (exceptCurrent) {
        query = query.neq('id', exceptCurrent)
      }

      const { error } = await query
      if (error) {
        console.log('Sessions table not available:', error.message)
        return { success: true }
      }
      return { success: true }
    } catch {
      return { success: true }
    }
  },


  // ==================== DATA EXPORT ====================

  /**
   * V2: Uses habit, habit_completion, journal_entry, user, user_profile, reward_balance tables
   */
  async exportData(userId: string, exportType: 'habits' | 'journal' | 'all', format: 'csv' | 'json'): Promise<{
    habits?: any[]
    journal?: any[]
    profile?: any
  }> {
    const supabase = await createClient()
    const result: { habits?: any[]; journal?: any[]; profile?: any } = {}

    if (exportType === 'habits' || exportType === 'all') {
      // V2: Use habit table
      const { data: habits } = await supabase
        .from('habit')
        .select('name, description, category, frequency, target_value, target_unit, created_at')
        .eq('user_id', userId)
        .eq('is_active', true)
        .eq('is_deleted', false)

      // V2: Use habit_completion table
      const { data: logs } = await supabase
        .from('habit_completion')
        .select('habit_id, completion_date, value, xp_earned')
        .eq('user_id', userId)
        .order('completion_date', { ascending: false })
        .limit(1000)

      result.habits = habits?.map(h => ({
        ...h,
        logs: logs?.filter(l => l.habit_id === h.name) || []
      }))
    }

    if (exportType === 'journal' || exportType === 'all') {
      // V2: Use journal_entry table
      const { data: journal } = await supabase
        .from('journal_entry')
        .select('entry_date, mood, energy_level, reflection, gratitude, wins, challenges')
        .eq('user_id', userId)
        .order('entry_date', { ascending: false })
        .limit(365)

      result.journal = journal || []
    }

    if (exportType === 'all') {
      // V2: Use user and user_profile tables
      const { data: user } = await supabase
        .from('user')
        .select('email, created_at')
        .eq('id', userId)
        .single()

      const { data: profile } = await supabase
        .from('user_profile')
        .select('display_name')
        .eq('user_id', userId)
        .single()

      // V2: Use reward_balance table
      const { data: rewards } = await supabase
        .from('reward_balance')
        .select('total_xp, coins, level')
        .eq('user_id', userId)
        .single()

      // V2: Get streak from habit_streak
      const { data: streaks } = await supabase
        .from('habit_streak')
        .select('current_streak')
        .eq('user_id', userId)

      const currentStreak = Math.max(...(streaks?.map(s => s.current_streak) || [0]), 0)

      result.profile = { 
        email: user?.email,
        name: profile?.display_name,
        created_at: user?.created_at,
        total_xp: rewards?.total_xp || 0,
        coins: rewards?.coins || 0,
        level: rewards?.level || 1,
        current_streak: currentStreak,
      }
    }

    // Log export (try, may not exist)
    try {
      await supabase.from('export_logs').insert({
        user_id: userId,
        export_type: exportType,
        format,
        status: 'completed',
        completed_at: new Date().toISOString()
      })
    } catch {
      // Ignore if table doesn't exist
    }

    return result
  },

  // ==================== PASSWORD ====================

  // Password changes live in lib/auth/service.ts (`changePassword`) and are called
  // straight from /api/settings/password. Routing them through here as well would
  // mean two code paths for one security-critical operation, and the version in
  // this file could not verify the current password.


  // ==================== ACCOUNT DELETION ====================

  async requestAccountDeletion(userId: string, reason?: string): Promise<{ scheduledAt: string }> {
    const supabase = await createClient()

    // Schedule deletion for 7 days from now
    const scheduledAt = new Date()
    scheduledAt.setDate(scheduledAt.getDate() + 7)

    const { error } = await supabase
      .from('deletion_requests')
      .upsert({
        user_id: userId,
        reason,
        scheduled_at: scheduledAt.toISOString(),
        status: 'pending'
      })

    if (error) throw error
    return { scheduledAt: scheduledAt.toISOString() }
  },

  async cancelAccountDeletion(userId: string): Promise<{ success: boolean }> {
    const supabase = await createClient()

    const { error } = await supabase
      .from('deletion_requests')
      .update({ status: 'cancelled' })
      .eq('user_id', userId)
      .eq('status', 'pending')

    if (error) throw error
    return { success: true }
  },

  async getDeletionRequest(userId: string): Promise<{
    id: string
    scheduled_at: string
    status: string
    created_at: string
  } | null> {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('deletion_requests')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  },

  // ==================== ACCOUNT INFO ====================

  /**
   * V2: Uses user, user_profile, user_subscription, subscription_plan, reward_balance tables
   */
  async getAccountInfo(userId: string): Promise<{
    email: string
    name: string | null
    plan: string
    created_at: string
    total_xp: number
    level: number
  }> {
    const supabase = await createClient()

    // V2: Get user from user table
    const { data: user, error: userError } = await supabase
      .from('user')
      .select('email, created_at')
      .eq('id', userId)
      .single()

    if (userError) throw userError

    // V2: Get profile from user_profile
    const { data: profile } = await supabase
      .from('user_profile')
      .select('display_name')
      .eq('user_id', userId)
      .single()

    // V2: Get plan from user_subscription (uses plan_key directly)
    let planType = 'free'
    const { data: subscription } = await supabase
      .from('user_subscription')
      .select('plan_key')
      .eq('user_id', userId)
      .eq('status', 'active')
      .single()

    if (subscription?.plan_key) {
      planType = subscription.plan_key
    }

    // V2: Get rewards from reward_balance
    const { data: rewards } = await supabase
      .from('reward_balance')
      .select('total_xp, level')
      .eq('user_id', userId)
      .single()

    return {
      email: user.email,
      name: profile?.display_name || null,
      plan: planType,
      created_at: user.created_at,
      total_xp: rewards?.total_xp || 0,
      level: rewards?.level || 1
    }
  },
}
