/**
 * API Client
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 API/Data Fetching Layer
 *
 * This is the ONLY way frontend should communicate with the backend.
 * Never call Supabase directly from components.
 */

import type {
  ApiResponse,
  AuthUser,
  HabitResponse,
  CreateHabitRequest,
  UpdateHabitRequest,
  ProfileResponse,
  UpdateProfileRequest,
  JournalResponse,
  CreateJournalRequest,
  JournalStatsResponse,
} from '@/types/api'
const API_BASE = '/api'

/**
 * Base fetch wrapper with error handling
 */
async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      // The session is an httpOnly cookie, so it is the only credential these
      // requests carry. Stated explicitly rather than relying on the default,
      // because a request that omits it reads as "signed out" instead of failing
      // loudly.
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return {
        success: false,
        error: data.error || `Request failed with status ${response.status}`,
      }
    }

    return data
  } catch (error) {
    console.error('API request failed:', error)
    return {
      success: false,
      error: 'Network error. Please try again.',
    }
  }
}

/**
 * API Client
 */
export const api = {
  // ============================================
  // AUTH
  // ============================================
  auth: {
    /**
     * Login with email/password.
     *
     * Returns only the user. The session is an httpOnly cookie set by the
     * response, so there is deliberately no token here for JavaScript to read,
     * store, or leak.
     */
    async login(
      email: string,
      password: string
    ): Promise<ApiResponse<{ user: AuthUser }>> {
      return fetchApi('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
    },

    /**
     * Create new account. Signs the user in on success.
     */
    async signup(
      email: string,
      password: string,
      fullName: string
    ): Promise<ApiResponse<{ user: AuthUser }>> {
      return fetchApi('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email, password, fullName }),
      })
    },

    /**
     * Logout
     */
    async logout(): Promise<ApiResponse<void>> {
      return fetchApi('/auth/logout', { method: 'POST' })
    },

    /**
     * Request password reset
     */
    async resetPassword(email: string): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      })
    },

    /**
     * Complete a password reset using the token from the emailed link.
     * Unauthenticated by design: the token is the credential.
     */
    async confirmPasswordReset(
      token: string,
      password: string
    ): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/auth/reset-password/confirm', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      })
    },

    /**
     * Change password while signed in.
     *
     * The current password is required even though the session already proves
     * identity: it stops someone with a borrowed logged-in browser from locking
     * the real owner out of their account.
     */
    async updatePassword(
      currentPassword: string,
      password: string
    ): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/auth/update-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, password }),
      })
    },

    /**
     * Get current user. Resolves to `data: null` when signed out.
     */
    async me(): Promise<ApiResponse<AuthUser | null>> {
      return fetchApi('/auth/me')
    },

    /**
     * Confirm an email address from the emailed link.
     */
    async verifyEmail(token: string): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/auth/verify', {
        method: 'POST',
        body: JSON.stringify({ token }),
      })
    },

    /**
     * Re-send the confirmation email for the signed-in user.
     */
    async resendVerification(): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/auth/verify/resend', { method: 'POST' })
    },
  },

  // ============================================
  // HABITS
  // ============================================
  habits: {
    /**
     * Get all habits with today's status
     */
    async getAll(): Promise<ApiResponse<HabitResponse[]>> {
      return fetchApi<HabitResponse[]>('/habits')
    },

    /**
     * Get a single habit by ID
     */
    async getById(id: string): Promise<ApiResponse<HabitResponse>> {
      return fetchApi<HabitResponse>(`/habits/${id}`)
    },

    /**
     * Create a new habit
     */
    async create(data: CreateHabitRequest): Promise<ApiResponse<HabitResponse>> {
      return fetchApi<HabitResponse>('/habits', {
        method: 'POST',
        body: JSON.stringify(data),
      })
    },

    /**
     * Update a habit
     */
    async update(id: string, data: UpdateHabitRequest): Promise<ApiResponse<HabitResponse>> {
      return fetchApi<HabitResponse>(`/habits/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      })
    },

    /**
     * Delete a habit
     */
    async delete(id: string): Promise<ApiResponse<void>> {
      return fetchApi<void>(`/habits/${id}`, {
        method: 'DELETE',
      })
    },

    /**
     * Complete a habit
     * For focus habits, source must be 'focus_timer'
     */
    async complete(id: string, data?: {
      value?: number
      notes?: string
      mood?: 'happy' | 'neutral' | 'sad' | 'stressed'
      source?: 'manual' | 'focus_timer' | 'auto' | 'api'
    }): Promise<ApiResponse<{
      success: boolean
      completed: boolean
      new_streak: number
      log_id: string
    }>> {
      return fetchApi(`/habits/${id}/complete`, {
        method: 'POST',
        body: JSON.stringify(data || {}),
      })
    },

    /**
     * Toggle habit completion (complete/uncomplete)
     */
    async toggle(id: string): Promise<ApiResponse<{
      success: boolean
      completed: boolean
      new_streak?: number
    }>> {
      return fetchApi(`/habits/${id}/toggle`, {
        method: 'POST',
      })
    },

    /**
     * Archive a habit
     */
    async archive(id: string): Promise<ApiResponse<HabitResponse>> {
      return fetchApi<HabitResponse>(`/habits/${id}/archive`, {
        method: 'POST',
      })
    },

    /**
     * Restore an archived habit
     */
    async restore(id: string): Promise<ApiResponse<HabitResponse>> {
      return fetchApi<HabitResponse>(`/habits/${id}/restore`, {
        method: 'POST',
      })
    },

    /**
     * Get habit history
     */
    async getHistory(id: string, startDate?: string, endDate?: string): Promise<ApiResponse<{
      habit: HabitResponse
      logs: Array<{
        id: string
        date: string
        completed: boolean
        value?: number
        notes?: string
      }>
      period: { start_date: string; end_date: string }
    }>> {
      const params = new URLSearchParams()
      if (startDate) params.set('start_date', startDate)
      if (endDate) params.set('end_date', endDate)
      return fetchApi(`/habits/${id}/history?${params}`)
    },

    /**
     * Reorder habits
     */
    async reorder(habitIds: string[]): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/habits/reorder', {
        method: 'PUT',
        body: JSON.stringify({ habitIds }),
      })
    },

    /**
     * Get habit analytics 
     */
    async getAnalytics(): Promise<ApiResponse<{
      total_habits: number
      active_habits: number
      total_completions: number
      completions_today: number
      completions_week: number
      completions_month: number
      current_streak: number
      longest_streak: number
      perfect_days: number
      completion_rate: number
      weekly_data: Array<{ date: string; completed: number; total: number }>
    }>> {
      return fetchApi('/habits/analytics')
    },

    /**
     * Get streak information
     */
    async getStreak(): Promise<ApiResponse<{
      current_streak: number
      longest_streak: number
      last_completed_date: string | null
    }>> {
      return fetchApi('/habits/streak')
    },
  },

  // ============================================
  // PROFILE
  // ============================================
  profile: {
    /**
     * Get current user's profile
     */
    async get(): Promise<ApiResponse<ProfileResponse>> {
      return fetchApi<ProfileResponse>('/profile')
    },

    /**
     * Update profile
     */
    async update(data: UpdateProfileRequest): Promise<ApiResponse<ProfileResponse>> {
      return fetchApi<ProfileResponse>('/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      })
    },


    /**
     * Get profile statistics
     */
    async getStats(): Promise<ApiResponse<{
      level: number
      current_streak: number
      longest_streak: number
      perfect_days: number
      total_habits: number
      total_completions: number
      badges_earned: number
      member_since: string
      completion_rate: number
    }>> {
      return fetchApi('/profile/stats')
    },

    /**
     * Get activity heatmap data
     */
    async getActivity(days?: number): Promise<ApiResponse<{
      data: Array<{
        date: string
        habits_completed: number
        total_habits: number
        perfect_day: boolean
        level: 0 | 1 | 2 | 3 | 4
      }>
      total_days: number
      perfect_days: number
      current_streak: number
    }>> {
      const params = days ? `?days=${days}` : ''
      return fetchApi(`/profile/activity${params}`)
    },


  },

  // ============================================
  // FEEDBACK
  // ============================================
  feedback: {
    /**
     * Submit feedback
     */
    async submit(
      type: 'bug' | 'feature' | 'improvement' | 'other',
      title: string,
      description: string,
      email?: string
    ): Promise<ApiResponse<{ message: string; id: string }>> {
      return fetchApi('/feedback', {
        method: 'POST',
        body: JSON.stringify({ type, title, description, email }),
      })
    },
  },

  // ============================================
  // FOCUS
  // ============================================
  focus: {
    /**
     * Get focus stats, recent sessions, and active session
     */
    async getStats(): Promise<ApiResponse<{
      stats: {
        total_sessions_today: number
        total_focus_minutes_today: number
        total_sessions_week: number
        total_focus_minutes_week: number
      }
      recentSessions: Array<{
        id: string
        type: string
        duration_minutes: number
        ended_at: string | null // V2 schema uses ended_at
      }>
      settings: {
        focus_duration: number
        short_break_duration: number
        long_break_duration: number
        sessions_until_long_break: number
      }
      activeSession: {
        id: string
        type: string
        duration_minutes: number
        started_at: string
      } | null
    }>> {
      return fetchApi('/focus')
    },

    /**
     * Start a focus session
     * Note: If there's an existing active session, it will be cancelled
     */
    async startSession(type: 'focus' | 'short_break' | 'long_break', durationMinutes: number): Promise<ApiResponse<{
      session: { id: string; type: string; duration_minutes: number; started_at: string }
      activeSessionCancelled: boolean
      message: string
    }>> {
      return fetchApi('/focus', {
        method: 'POST',
        body: JSON.stringify({ type, duration_minutes: durationMinutes }),
      })
    },

    /**
     * Complete a focus session
     */
    async completeSession(sessionId: string): Promise<ApiResponse<{
      session: { id: string; ended_at: string }
      alreadyCompleted: boolean
      message: string
    }>> {
      return fetchApi(`/focus/${sessionId}/complete`, { method: 'POST' })
    },

    /**
     * Cancel an active focus session
     */
    async cancelSession(sessionId: string): Promise<ApiResponse<{
      message: string
    }>> {
      return fetchApi(`/focus/${sessionId}/cancel`, { method: 'POST' })
    },

    /**
     * Get focus settings
     */
    async getSettings(): Promise<ApiResponse<{
      settings: {
        focus_duration: number
        short_break_duration: number
        long_break_duration: number
        sessions_until_long_break: number
        auto_start_breaks: boolean
        auto_start_focus: boolean
        notification_sound: boolean
      }
    }>> {
      return fetchApi('/focus/settings')
    },

    /**
     * Update focus settings
     * Note: Values are validated and clamped to bounds on the server
     */
    async updateSettings(settings: Partial<{
      focus_duration: number
      short_break_duration: number
      long_break_duration: number
      sessions_until_long_break: number
      auto_start_breaks: boolean
      auto_start_focus: boolean
      notification_sound: boolean
    }>): Promise<ApiResponse<{ settings: object; message: string }>> {
      return fetchApi('/focus/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      })
    },

    /**
     * Send heartbeat to keep session alive and validate status
     * Should be called every 30-60 seconds during active focus sessions
     */
    async heartbeat(sessionId: string): Promise<ApiResponse<{
      session_id: string
      type: string
      started_at: string
      duration_minutes: number
      elapsed_minutes: number
      remaining_minutes: number
      server_time: string
      can_complete: boolean
    }>> {
      return fetchApi(`/focus/${sessionId}/heartbeat`, { method: 'POST' })
    },

  },

  // ============================================
  // NOTIFICATIONS
  // ============================================
  notifications: {
    /**
     * Get notifications
     */
    async getAll(limit = 50): Promise<ApiResponse<{
      notifications: Array<{
        id: string
        type: string
        title: string
        message: string
        icon: string
        read: boolean
        action_url: string | null
        created_at: string
      }>
      unreadCount: number
    }>> {
      return fetchApi(`/notifications?limit=${limit}`)
    },

    /**
     * Mark notification as read
     */
    async markAsRead(notificationId: string): Promise<ApiResponse<{ success: boolean }>> {
      return fetchApi(`/notifications/${notificationId}`, { method: 'PUT' })
    },

    /**
     * Mark all as read
     */
    async markAllAsRead(): Promise<ApiResponse<{ success: boolean }>> {
      return fetchApi('/notifications/read-all', { method: 'POST' })
    },

    /**
     * Delete notification
     */
    async delete(notificationId: string): Promise<ApiResponse<{ success: boolean }>> {
      return fetchApi(`/notifications/${notificationId}`, { method: 'DELETE' })
    },

    /**
     * Clear all notifications
     */
    async clearAll(): Promise<ApiResponse<{ success: boolean }>> {
      return fetchApi('/notifications', { method: 'DELETE' })
    },

    /**
     * Get notification settings
     */
    async getSettings(): Promise<ApiResponse<{
      settings: {
        habit_reminders: boolean
        streak_warnings: boolean
        achievements: boolean
        email_notifications: boolean
        push_notifications: boolean
      }
    }>> {
      return fetchApi('/notifications/settings')
    },

    /**
     * Update notification settings
     */
    async updateSettings(settings: Partial<{
      habit_reminders: boolean
      streak_warnings: boolean
      achievements: boolean
      email_notifications: boolean
      push_notifications: boolean
    }>): Promise<ApiResponse<{ settings: object; message: string }>> {
      return fetchApi('/notifications/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      })
    },
  },

  // ============================================
  // JOURNAL
  // ============================================
  journal: {
    /**
     * Get journal entry by date
     */
    async getByDate(date: string): Promise<ApiResponse<JournalResponse | null>> {
      return fetchApi(`/journal?date=${date}`)
    },

    /**
     * Get journal entries for a date range
     */
    async getRange(startDate: string, endDate: string): Promise<ApiResponse<JournalResponse[]>> {
      return fetchApi(`/journal?start_date=${startDate}&end_date=${endDate}`)
    },

    /**
     * Get recent journal entries
     */
    async getRecent(limit = 10): Promise<ApiResponse<JournalResponse[]>> {
      return fetchApi(`/journal?limit=${limit}`)
    },

    /**
     * Create or update journal entry
     */
    async save(data: CreateJournalRequest): Promise<ApiResponse<JournalResponse>> {
      return fetchApi('/journal', {
        method: 'POST',
        body: JSON.stringify(data),
      })
    },

    /**
     * Get journal statistics
     */
    async getStats(date?: string): Promise<ApiResponse<JournalStatsResponse>> {
      const query = date ? `?date=${date}` : ''
      return fetchApi(`/journal/stats${query}`)
    },
  },

  // ============================================
  // STREAKS
  // ============================================
  streaks: {
    /**
     * Get streak progress
     */
    async getProgress(): Promise<ApiResponse<{
      globalStreak: number
      perfectDayStreak: number
      longestStreak: number
      lastActivityDate: string | null
      perfectDays: number
    }>> {
      return fetchApi('/streaks')
    },


  },

  // ============================================
  // SETTINGS
  // ============================================
  settings: {
    /**
     * Get user settings and account info
     */
    async get(): Promise<ApiResponse<{
      settings: {
        theme: string
        timezone: string
        sound_effects: boolean
        language: string
        notifications_enabled: boolean
        notification_settings: Record<string, boolean>
      } | null
      accountInfo: {
        email: string
        name: string | null
        plan: string
        created_at: string
        level: number
      }
    }>> {
      return fetchApi('/settings')
    },

    /**
     * Update settings
     */
    async update(settings: Partial<{
      theme: string
      timezone: string
      sound_effects: boolean
      language: string
      notifications_enabled: boolean
      notification_settings: Record<string, boolean>
    }>): Promise<ApiResponse<{ settings: object; message: string }>> {
      return fetchApi('/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      })
    },

    /**
     * Get active sessions
     */
    async getSessions(): Promise<ApiResponse<{
      sessions: Array<{
        id: string
        device_name: string | null
        device_type: string | null
        browser: string | null
        location: string | null
        last_active: string
        is_current: boolean
      }>
    }>> {
      return fetchApi('/settings/sessions')
    },

    /**
     * Revoke a session
     */
    async revokeSession(sessionId: string): Promise<ApiResponse<{ message: string }>> {
      return fetchApi(`/settings/sessions/${sessionId}`, { method: 'DELETE' })
    },

    /**
     * Revoke all sessions
     */
    async revokeAllSessions(): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/settings/sessions', { method: 'DELETE' })
    },

    /**
     * Change password
     */
    async changePassword(
      currentPassword: string,
      newPassword: string,
      confirmPassword: string
    ): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/settings/password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      })
    },

    /**
     * Export data as CSV or JSON
     */
    async exportData(exportType: 'habits' | 'journal' | 'all', format: 'csv' | 'json'): Promise<ApiResponse<{
      data: { habits?: object[]; journal?: object[]; profile?: object }
      format: string
      export_type: string
    }>> {
      return fetchApi('/settings/export', {
        method: 'POST',
        body: JSON.stringify({ export_type: exportType, format }),
      })
    },

    /**
     * Request account deletion
     */
    async requestDeletion(reason?: string): Promise<ApiResponse<{ message: string; scheduled_at: string }>> {
      return fetchApi('/settings/account', {
        method: 'POST',
        body: JSON.stringify({ reason }),
      })
    },

    /**
     * Cancel account deletion
     */
    async cancelDeletion(): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/settings/account', { method: 'DELETE' })
    },

    /**
     * Get deletion request status
     */
    async getDeletionStatus(): Promise<ApiResponse<{
      deletionRequest: { scheduled_at: string; status: string } | null
    }>> {
      return fetchApi('/settings/account')
    },
  },

  // ============================================
  // FEATURES
  // ============================================
  features: {
    /**
     * Check if a feature is accessible for the current user
     */
    async check(featureKey: string): Promise<ApiResponse<{
      accessible: boolean
      reason?: string
      required_plan?: string
    }>> {
      return fetchApi(`/features/check?key=${encodeURIComponent(featureKey)}`)
    },

    /**
     * Get all sidebar features with access status
     */
    async getSidebar(): Promise<ApiResponse<Array<{
      key: string
      name: string
      icon: string
      path: string
      accessible: boolean
      required_plan?: string
    }>>> {
      return fetchApi('/features/sidebar')
    },
  },

}
