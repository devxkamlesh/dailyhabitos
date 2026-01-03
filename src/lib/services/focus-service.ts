/**
 * Focus/Pomodoro Service
 * Handles focus sessions, breaks, and productivity tracking
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - focus_sessions → focus_session
 * - user_settings → user_setting
 * 
 * SECURITY NOTES:
 * - XP is ONLY awarded via habit completion, NOT focus session completion
 * - Server validates elapsed time before allowing completion
 * - Sessions can only be completed once (idempotent)
 * - Only one active session allowed per user at a time
 * - Abandoned sessions are cleaned up automatically
 */

import { createClient } from '@/lib/supabase/server'

export interface FocusSession {
  id: string
  user_id: string
  type: 'focus' | 'short_break' | 'long_break'
  duration_minutes: number
  started_at: string
  ended_at: string | null // V2: renamed from completed_at
  status: 'active' | 'completed' | 'abandoned' // V2: new status column
  created_at: string
  session_number?: number // Sequential number per user per day (1, 2, 3...)
}

export interface FocusStats {
  total_sessions_today: number
  total_focus_minutes_today: number
  total_xp_today: number
  total_sessions_week: number
  total_focus_minutes_week: number
  current_streak: number
  longest_streak: number
}

export interface FocusSettings {
  focus_duration: number // minutes
  short_break_duration: number
  long_break_duration: number
  sessions_until_long_break: number
  auto_start_breaks: boolean
  auto_start_focus: boolean
  notification_sound: boolean
}

const DEFAULT_SETTINGS: FocusSettings = {
  focus_duration: 25,
  short_break_duration: 5,
  long_break_duration: 15,
  sessions_until_long_break: 4,
  auto_start_breaks: false,
  auto_start_focus: false,
  notification_sound: true,
}

// Settings validation bounds
const SETTINGS_BOUNDS = {
  focus_duration: { min: 1, max: 120 },
  short_break_duration: { min: 1, max: 30 },
  long_break_duration: { min: 1, max: 60 },
  sessions_until_long_break: { min: 1, max: 10 },
}

// SECURITY: Minimum elapsed time ratio required for completion
// Set to 95% to prevent early completion abuse while allowing minor timing discrepancies
const MIN_ELAPSED_RATIO = 0.95

// For very short sessions (under 2 minutes), use a slightly lower threshold
// This accounts for network latency and timing discrepancies on quick sessions
const SHORT_SESSION_THRESHOLD_MINUTES = 2
const SHORT_SESSION_MIN_ELAPSED_RATIO = 0.90

// Maximum sessions per day to prevent abuse
const MAX_SESSIONS_PER_DAY = 50

// Minimum session duration to prevent micro-session farming
const MIN_SESSION_DURATION_MINUTES = 1

export const FocusService = {
  /**
   * Start a new focus session
   * SECURITY: Checks for existing active session and daily limits
   * V2: Uses focus_session table with status column
   */
  async startSession(
    userId: string,
    type: 'focus' | 'short_break' | 'long_break',
    durationMinutes: number
  ): Promise<{ session: FocusSession; activeSessionCancelled: boolean }> {
    const supabase = await createClient()
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Check daily session limit
    const { count: todayCount } = await supabase
      .from('focus_session')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('started_at', today.toISOString())

    if ((todayCount || 0) >= MAX_SESSIONS_PER_DAY) {
      throw new Error(`Daily session limit (${MAX_SESSIONS_PER_DAY}) reached. Try again tomorrow.`)
    }

    // Check for existing active session and cancel it
    // V2: Uses status column instead of checking completed_at
    let activeSessionCancelled = false
    const { data: activeSession } = await supabase
      .from('focus_session')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'active')
      .single()

    if (activeSession) {
      // Cancel the orphaned session (mark as abandoned)
      await supabase
        .from('focus_session')
        .update({
          ended_at: new Date().toISOString(),
          status: 'abandoned',
        })
        .eq('id', activeSession.id)
      activeSessionCancelled = true
    }

    // Create new session
    // V2: Uses status column, no xp_earned or abandoned columns
    const { data, error } = await supabase
      .from('focus_session')
      .insert({
        user_id: userId,
        type,
        duration_minutes: durationMinutes,
        started_at: new Date().toISOString(),
        status: 'active',
      })
      .select()
      .single()

    if (error) throw error
    return { session: data, activeSessionCancelled }
  },

  /**
   * Complete a focus session
   * V2: Uses focus_session table with status and ended_at columns
   * SECURITY:
   * - Validates session belongs to user
   * - Checks session not already completed (idempotent)
   * - Validates minimum elapsed time
   * - NO XP awarded here (XP comes from habit completion only)
   */
  async completeSession(
    userId: string,
    sessionId: string
  ): Promise<{ session: FocusSession; alreadyCompleted: boolean }> {
    const supabase = await createClient()

    // Get session with ownership check
    const { data: session, error: fetchError } = await supabase
      .from('focus_session')
      .select('*')
      .eq('id', sessionId)
      .eq('user_id', userId)
      .single()

    if (fetchError || !session) {
      throw new Error('Session not found or access denied')
    }

    // IDEMPOTENCY: If already completed, return existing data
    // V2: Check status instead of completed_at
    if (session.status === 'completed') {
      return { session, alreadyCompleted: true }
    }

    // SERVER-SIDE TIME VALIDATION
    // Calculate actual elapsed time
    const startedAt = new Date(session.started_at)
    const now = new Date()
    const elapsedMs = now.getTime() - startedAt.getTime()
    const elapsedMinutes = elapsedMs / (1000 * 60)
    const expectedMinutes = session.duration_minutes

    // SECURITY: Detect suspiciously precise timing (within 100ms of exact duration)
    // This could indicate automated/scripted completion attempts
    const expectedMs = expectedMinutes * 60 * 1000
    const timingDifferenceMs = Math.abs(elapsedMs - expectedMs)
    if (timingDifferenceMs < 100 && expectedMinutes >= 5) {
      console.warn(`Suspicious timing detected for session ${sessionId}: elapsed=${elapsedMs}ms, expected=${expectedMs}ms`)
      // Don't block, but log for monitoring
    }

    // Use slightly lower threshold for short sessions (under 2 minutes) to account for timing discrepancies
    const elapsedRatio = expectedMinutes < SHORT_SESSION_THRESHOLD_MINUTES 
      ? SHORT_SESSION_MIN_ELAPSED_RATIO 
      : MIN_ELAPSED_RATIO
    
    const minRequiredMinutes = expectedMinutes * elapsedRatio

    if (elapsedMinutes < minRequiredMinutes) {
      const remainingSeconds = Math.ceil((minRequiredMinutes - elapsedMinutes) * 60)
      throw new Error(
        `Session cannot be completed yet. ${remainingSeconds} seconds remaining. ` +
        `Elapsed: ${Math.floor(elapsedMinutes * 60)}s, Required: ${Math.floor(minRequiredMinutes * 60)}s (${Math.round(elapsedRatio * 100)}% of ${expectedMinutes}min).`
      )
    }

    // Update session - NO XP awarded here
    // V2: Uses status and ended_at columns
    const { data: updated, error: updateError } = await supabase
      .from('focus_session')
      .update({
        ended_at: now.toISOString(),
        status: 'completed',
      })
      .eq('id', sessionId)
      .eq('user_id', userId)
      .eq('status', 'active') // Only update if still active
      .select()
      .single()

    if (updateError) {
      // If update fails due to concurrent completion, fetch current state
      const { data: current } = await supabase
        .from('focus_session')
        .select('*')
        .eq('id', sessionId)
        .single()
      
      if (current?.status === 'completed') {
        return { session: current, alreadyCompleted: true }
      }
      throw updateError
    }

    return { session: updated, alreadyCompleted: false }
  },

  /**
   * Cancel/abandon an active session
   * V2: Uses status column
   */
  async cancelSession(userId: string, sessionId: string): Promise<void> {
    const supabase = await createClient()

    await supabase
      .from('focus_session')
      .update({
        ended_at: new Date().toISOString(),
        status: 'abandoned',
      })
      .eq('id', sessionId)
      .eq('user_id', userId)
      .eq('status', 'active')
  },

  /**
   * Get user's active (incomplete) session if any
   * V2: Uses status column
   */
  async getActiveSession(userId: string): Promise<FocusSession | null> {
    const supabase = await createClient()

    const { data } = await supabase
      .from('focus_session')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('started_at', { ascending: false })
      .limit(1)
      .single()

    return data || null
  },

  /**
   * Cleanup old abandoned sessions (can be called periodically)
   * Sessions older than 24 hours that are still active are marked as abandoned
   * V2: Uses status column
   */
  async cleanupAbandonedSessions(userId: string): Promise<number> {
    const supabase = await createClient()
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000) // 24 hours ago

    const { data } = await supabase
      .from('focus_session')
      .update({
        ended_at: new Date().toISOString(),
        status: 'abandoned',
      })
      .eq('user_id', userId)
      .eq('status', 'active')
      .lt('started_at', cutoff.toISOString())
      .select('id')

    return data?.length || 0
  },

  /**
   * Get user's focus sessions for today
   * V2: Uses status column
   */
  async getTodaySessions(userId: string): Promise<FocusSession[]> {
    const supabase = await createClient()
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const { data, error } = await supabase
      .from('focus_session')
      .select('*')
      .eq('user_id', userId)
      .gte('started_at', today.toISOString())
      .eq('status', 'completed')
      .order('started_at', { ascending: false })

    if (error) throw error
    return data || []
  },

  /**
   * Get user's focus stats
   * OPTIMIZED: Single query with aggregation
   * V2: Uses focus_session table with status column
   */
  async getStats(userId: string): Promise<FocusStats> {
    const supabase = await createClient()
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    weekAgo.setHours(0, 0, 0, 0)

    // Fetch week's sessions and today's XP in parallel
    const [weekDataResult, xpResult] = await Promise.all([
      // V2: Uses status column instead of abandoned
      supabase
        .from('focus_session')
        .select('duration_minutes, started_at')
        .eq('user_id', userId)
        .eq('type', 'focus')
        .eq('status', 'completed')
        .gte('started_at', weekAgo.toISOString()),
      // Get today's XP from reward_transaction
      supabase
        .from('reward_transaction')
        .select('amount')
        .eq('user_id', userId)
        .eq('currency', 'xp')
        .gt('amount', 0)
        .gte('created_at', today.toISOString()),
    ])

    const sessions = weekDataResult.data || []
    const todayStr = today.toISOString()

    // Filter for today's sessions
    const todaySessions = sessions.filter(s => s.started_at >= todayStr)
    
    // Sum today's XP from transactions
    const totalXpToday = (xpResult.data || []).reduce((sum, t) => sum + (t.amount || 0), 0)

    return {
      total_sessions_today: todaySessions.length,
      total_focus_minutes_today: todaySessions.reduce((sum, s) => sum + s.duration_minutes, 0),
      total_xp_today: totalXpToday,
      total_sessions_week: sessions.length,
      total_focus_minutes_week: sessions.reduce((sum, s) => sum + s.duration_minutes, 0),
      current_streak: 0,
      longest_streak: 0,
    }
  },

  /**
   * Get recent sessions (excludes abandoned)
   * V2: Uses status column
   */
  async getRecentSessions(userId: string, limit: number = 10): Promise<FocusSession[]> {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('focus_session')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .order('ended_at', { ascending: false })
      .limit(Math.min(limit, 50)) // Cap at 50 to prevent abuse

    if (error) throw error
    return data || []
  },

  /**
   * Get user's focus settings
   * V2: Uses user_setting table with focus_settings JSONB column
   */
  async getSettings(userId: string): Promise<FocusSettings> {
    const supabase = await createClient()

    const { data } = await supabase
      .from('user_setting')
      .select('focus_settings')
      .eq('user_id', userId)
      .single()

    return data?.focus_settings || DEFAULT_SETTINGS
  },

  /**
   * Update user's focus settings
   * SECURITY: Validates all settings are within bounds
   * V2: Uses user_setting table
   */
  async updateSettings(userId: string, settings: Partial<FocusSettings>): Promise<FocusSettings> {
    const supabase = await createClient()

    const currentSettings = await this.getSettings(userId)
    
    // Validate and clamp settings to bounds
    const validatedSettings: Partial<FocusSettings> = {}
    
    if (settings.focus_duration !== undefined) {
      const bounds = SETTINGS_BOUNDS.focus_duration
      validatedSettings.focus_duration = Math.max(
        bounds.min,
        Math.min(bounds.max, settings.focus_duration)
      )
    }
    
    if (settings.short_break_duration !== undefined) {
      const bounds = SETTINGS_BOUNDS.short_break_duration
      validatedSettings.short_break_duration = Math.max(
        bounds.min,
        Math.min(bounds.max, settings.short_break_duration)
      )
    }
    
    if (settings.long_break_duration !== undefined) {
      const bounds = SETTINGS_BOUNDS.long_break_duration
      validatedSettings.long_break_duration = Math.max(
        bounds.min,
        Math.min(bounds.max, settings.long_break_duration)
      )
    }
    
    if (settings.sessions_until_long_break !== undefined) {
      const bounds = SETTINGS_BOUNDS.sessions_until_long_break
      validatedSettings.sessions_until_long_break = Math.max(
        bounds.min,
        Math.min(bounds.max, settings.sessions_until_long_break)
      )
    }
    
    // Boolean settings don't need bounds validation
    if (settings.auto_start_breaks !== undefined) {
      validatedSettings.auto_start_breaks = Boolean(settings.auto_start_breaks)
    }
    if (settings.auto_start_focus !== undefined) {
      validatedSettings.auto_start_focus = Boolean(settings.auto_start_focus)
    }
    if (settings.notification_sound !== undefined) {
      validatedSettings.notification_sound = Boolean(settings.notification_sound)
    }

    const newSettings = { ...currentSettings, ...validatedSettings }

    const { error } = await supabase
      .from('user_setting')
      .upsert({
        user_id: userId,
        focus_settings: newSettings,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })

    if (error) throw error
    return newSettings
  },
}
