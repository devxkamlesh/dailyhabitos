/**
 * API Client
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 API/Data Fetching Layer
 *
 * This is the ONLY way frontend should communicate with the backend.
 * Never call Supabase directly from components.
 */

import type {
  ApiResponse,
  HabitResponse,
  CreateHabitRequest,
  UpdateHabitRequest,
  UserRewardsResponse,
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
     * Login with email/password
     */
    async login(
      email: string,
      password: string
    ): Promise<ApiResponse<{
      user: { id: string; email: string }
      session: { accessToken: string; refreshToken: string; expiresAt: number }
    }>> {
      return fetchApi('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
    },

    /**
     * Create new account
     */
    async signup(
      email: string,
      password: string,
      fullName: string
    ): Promise<ApiResponse<{
      user: { id: string; email: string }
      message: string
    }>> {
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
     * Update password (authenticated)
     */
    async updatePassword(
      password: string,
      confirmPassword: string
    ): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/auth/update-password', {
        method: 'POST',
        body: JSON.stringify({ password, confirmPassword }),
      })
    },

    /**
     * Refresh access token
     */
    async refresh(
      refreshToken: string
    ): Promise<ApiResponse<{
      accessToken: string
      refreshToken: string
      expiresAt: number
    }>> {
      return fetchApi('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      })
    },

    /**
     * Get current user
     */
    async me(): Promise<ApiResponse<{
      id: string
      email: string
      fullName: string | null
      avatarUrl: string | null
      plan: string
      isAdmin: boolean
    }>> {
      return fetchApi('/auth/me')
    },

    /**
     * Create user profile after signup
     */
    async createProfile(
      userId: string,
      email: string,
      fullName: string
    ): Promise<ApiResponse<{ success: boolean }>> {
      return fetchApi('/auth/profile', {
        method: 'POST',
        body: JSON.stringify({ userId, email, fullName }),
      })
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
      xp_earned: number
      coins_earned: number
      streak_bonus: number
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
      xp_earned?: number
      coins_earned?: number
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
        xp_earned: number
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
     * Get habit analytics (Pro+ only)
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
  // REWARDS
  // ============================================
  rewards: {
    /**
     * Get current user's rewards (XP, coins, level)
     */
    async get(): Promise<ApiResponse<UserRewardsResponse>> {
      return fetchApi<UserRewardsResponse>('/rewards')
    },

    /**
     * Add coins
     */
    async addCoins(
      amount: number,
      reason: string
    ): Promise<ApiResponse<{ coins: number; version: number }>> {
      return fetchApi('/rewards/add-coins', {
        method: 'POST',
        body: JSON.stringify({ amount, reason }),
      })
    },

    /**
     * Spend coins (with optimistic locking)
     */
    async spendCoins(
      amount: number,
      reason: string,
      expectedVersion: number
    ): Promise<ApiResponse<{ coins: number; version: number }>> {
      return fetchApi('/rewards/spend-coins', {
        method: 'POST',
        body: JSON.stringify({ amount, reason, expectedVersion }),
      })
    },

    /**
     * Add XP
     */
    async addXP(
      amount: number,
      expectedVersion: number
    ): Promise<ApiResponse<{ xp: number; level: number; version: number; leveledUp: boolean }>> {
      return fetchApi('/rewards/add-xp', {
        method: 'POST',
        body: JSON.stringify({ amount, expectedVersion }),
      })
    },

    /**
     * Get user badges
     */
    async getBadges(): Promise<ApiResponse<Array<{
      id: string
      badge_id: string
      is_primary: boolean
      earned_at: string
      badge: {
        id: string
        name: string
        description: string | null
        icon: string | null
        rarity: string
      }
    }>>> {
      return fetchApi('/rewards/badges')
    },

    /**
     * Set primary badge
     */
    async setPrimaryBadge(userBadgeId: string): Promise<ApiResponse<void>> {
      return fetchApi('/rewards/badges/set-primary', {
        method: 'POST',
        body: JSON.stringify({ userBadgeId }),
      })
    },
  },

  // ============================================
  // BILLING
  // ============================================
  billing: {
    /**
     * Get current plan and limits
     */
    async getPlan(): Promise<ApiResponse<{
      plan: 'free' | 'pro' | 'premium'
      status: 'active' | 'cancelled' | 'expired' | 'trial'
      startedAt: string
      expiresAt: string | null
      limits: {
        habits: number | 'unlimited'
        projects: number | 'unlimited'
        analytics: 'basic' | 'advanced' | 'full'
        export: 'none' | 'csv' | 'all'
        support: 'community' | 'email' | 'priority'
        ads: boolean
        customThemes: boolean
        apiAccess: boolean
      }
    }>> {
      return fetchApi('/billing/plan')
    },

    /**
     * Create payment order
     */
    async createOrder(
      plan: 'pro' | 'premium',
      durationMonths: 1 | 3 | 6 | 12,
      paymentProvider: 'razorpay' | 'stripe' = 'razorpay',
      couponCode?: string
    ): Promise<ApiResponse<{
      orderId: string
      amount: number
      currency: string
      plan: string
      durationMonths: number
      coupon?: {
        id: string
        code: string
        discount_type: string
        discount_value: number
      }
    }>> {
      return fetchApi('/billing/create-order', {
        method: 'POST',
        body: JSON.stringify({ plan, durationMonths, paymentProvider, couponCode }),
      })
    },

    /**
     * Verify payment and activate plan
     */
    async verifyPayment(
      orderId: string,
      paymentId: string,
      signature: string
    ): Promise<ApiResponse<{
      plan: string
      status: string
      expiresAt: string
      badgeAwarded?: {
        name: string
        icon: string
        xp_reward: number
        coin_reward: number
      }
    }>> {
      return fetchApi('/billing/verify', {
        method: 'POST',
        body: JSON.stringify({ orderId, paymentId, signature }),
      })
    },

    /**
     * Cancel subscription
     */
    async cancelSubscription(): Promise<ApiResponse<{
      status: string
      cancelledAt: string
      expiresAt: string | null
    }>> {
      return fetchApi('/billing/cancel', {
        method: 'POST',
      })
    },

    /**
     * Schedule plan change (upgrade/downgrade at end of billing period)
     */
    async schedulePlanChange(targetPlan: 'free' | 'pro' | 'premium'): Promise<ApiResponse<{
      currentPlan: string
      scheduledPlan: string
      effectiveDate: string
    }>> {
      return fetchApi('/billing/schedule-change', {
        method: 'POST',
        body: JSON.stringify({ targetPlan }),
      })
    },

    /**
     * Get order history
     */
    async getOrders(): Promise<ApiResponse<Array<{
      id: string
      orderId: string
      amount: number
      currency: string
      status: string
      plan: string
      durationMonths: number
      createdAt: string
    }>>> {
      return fetchApi('/billing/orders')
    },

    /**
     * Manual upgrade (admin only)
     */
    async manualUpgrade(
      plan: 'pro' | 'premium',
      durationMonths: number = 1
    ): Promise<ApiResponse<{
      plan: string
      status: string
      expiresAt: string
      badgeAwarded?: {
        name: string
        icon: string
        xp_reward: number
        coin_reward: number
      }
    }>> {
      return fetchApi('/billing/upgrade', {
        method: 'POST',
        body: JSON.stringify({ plan, durationMonths }),
      })
    },
  },

  // ============================================
  // ADS
  // ============================================
  ads: {
    /**
     * Record ad impression
     */
    async recordImpression(
      adType: string,
      placement: string,
      options?: { adId?: string; adNetwork?: string; revenue?: number }
    ): Promise<ApiResponse<{ id: string }>> {
      return fetchApi('/ads/impression', {
        method: 'POST',
        body: JSON.stringify({ adType, placement, ...options }),
      })
    },

    /**
     * Check if user needs to view an ad
     */
    async checkRequired(
      placement: string
    ): Promise<ApiResponse<{
      required: boolean
      reason?: string
      adBlockerDetected?: boolean
      alternativeAvailable?: boolean
    }>> {
      return fetchApi(`/ads/check?placement=${encodeURIComponent(placement)}`)
    },

    /**
     * Report ad blocker detection
     */
    async reportBlocker(
      detected: boolean
    ): Promise<ApiResponse<{ action: 'warn' | 'block' | 'alternative' | 'ignore' }>> {
      return fetchApi('/ads/blocker', {
        method: 'POST',
        body: JSON.stringify({ detected }),
      })
    },

    /**
     * Complete a rewarded ad
     */
    async completeRewarded(
      impressionId: string,
      durationSeconds: number
    ): Promise<ApiResponse<{ coinsAwarded: number }>> {
      return fetchApi('/ads/complete', {
        method: 'POST',
        body: JSON.stringify({ impressionId, durationSeconds }),
      })
    },

    /**
     * Get available alternative actions (for ad blocker users)
     */
    async getAlternatives(): Promise<ApiResponse<Array<{
      action: string
      coins: number
      description: string
      available: boolean
    }>>> {
      return fetchApi('/ads/alternatives')
    },

    /**
     * Complete an alternative action
     */
    async completeAlternative(
      actionType: 'share_social' | 'invite_friend' | 'complete_survey' | 'watch_promo' | 'rate_app',
      verificationData?: Record<string, unknown>
    ): Promise<ApiResponse<{ coinsAwarded: number }>> {
      return fetchApi('/ads/alternatives', {
        method: 'POST',
        body: JSON.stringify({ actionType, verificationData }),
      })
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
     * Get public profile by user ID
     */
    async getPublic(userId: string): Promise<ApiResponse<{
      profile: Record<string, unknown>
      stats: Record<string, unknown>
      canView: boolean
      featured_badges: Array<{ id: string; badge_id: string; badge: { name: string; icon: string; rarity: string } }>
      tenure_badge: { years: number; badge: string; color: string } | null
    }>> {
      return fetchApi(`/profile/${userId}`)
    },

    /**
     * Get profile statistics
     */
    async getStats(): Promise<ApiResponse<{
      total_xp: number
      coins: number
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
        xp_earned: number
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

    /**
     * Update privacy settings
     */
    async updatePrivacy(
      privacy_level: string,
      show_on_leaderboard: boolean
    ): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/profile/privacy', {
        method: 'PUT',
        body: JSON.stringify({ privacy_level, show_on_leaderboard }),
      })
    },

    /**
     * Generate shareable profile card
     */
    async generateShare(
      share_type: 'stats' | 'achievement' | 'streak' = 'stats'
    ): Promise<ApiResponse<{
      share_code: string
      share_url: string
      expires_at: string
    }>> {
      return fetchApi('/profile/share', {
        method: 'POST',
        body: JSON.stringify({ share_type }),
      })
    },
  },

  // ============================================
  // FRIENDS
  // ============================================
  friends: {
    /**
     * Get friends list and pending requests
     */
    async getAll(): Promise<ApiResponse<{
      friends: Array<{
        id: string
        friend_id: string
        status: string
        created_at: string
        friend: { id: string; display_name: string | null; avatar_url: string | null }
      }>
      requests: Array<{
        id: string
        from_user_id: string
        status: string
        created_at: string
        from_user: { id: string; display_name: string | null; avatar_url: string | null }
      }>
      sentRequests: Array<{
        id: string
        to_user_id: string
        status: string
        created_at: string
        to_user: { id: string; display_name: string | null; avatar_url: string | null }
      }>
      count: number
      pendingCount: number
      sentCount: number
    }>> {
      return fetchApi('/friends')
    },

    /**
     * Send friend request
     */
    async sendRequest(userIdOrEmail: string): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/friends', {
        method: 'POST',
        body: JSON.stringify({ userIdOrEmail }),
      })
    },

    /**
     * Accept friend request
     */
    async acceptRequest(requestId: string): Promise<ApiResponse<{ message: string }>> {
      return fetchApi(`/friends/requests/${requestId}`, {
        method: 'POST',
      })
    },

    /**
     * Decline friend request
     */
    async declineRequest(requestId: string): Promise<ApiResponse<void>> {
      return fetchApi(`/friends/requests/${requestId}`, {
        method: 'DELETE',
      })
    },

    /**
     * Remove friend
     */
    async remove(friendId: string): Promise<ApiResponse<void>> {
      return fetchApi(`/friends/${friendId}`, {
        method: 'DELETE',
      })
    },

    /**
     * Search users by name/email
     */
    async search(query: string): Promise<ApiResponse<Array<{
      id: string
      display_name: string | null
      username: string | null
      avatar_url: string | null
      is_friend: boolean
      has_pending_request: boolean
    }>>> {
      return fetchApi(`/friends/search?q=${encodeURIComponent(query)}`)
    },

    /**
     * Get blocked users
     */
    async getBlocked(): Promise<ApiResponse<Array<{
      id: string
      blocked_user_id: string
      created_at: string
      user: { display_name: string | null; avatar_url: string | null }
    }>>> {
      return fetchApi('/friends/blocked')
    },

    /**
     * Block a user
     */
    async block(userId: string, reason?: string): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/friends/blocked', {
        method: 'POST',
        body: JSON.stringify({ user_id: userId, reason }),
      })
    },

    /**
     * Unblock a user
     */
    async unblock(userId: string): Promise<ApiResponse<{ message: string }>> {
      return fetchApi(`/friends/blocked/${userId}`, {
        method: 'DELETE',
      })
    },
  },

  // ============================================
  // LEADERBOARD
  // ============================================
  leaderboard: {
    /**
     * Get leaderboard with filters
     */
    async get(options?: {
      type?: 'global' | 'friends'
      sortBy?: 'xp' | 'streak' | 'level'
      timeFilter?: 'daily' | 'weekly' | 'monthly' | 'all_time'
      limit?: number
      offset?: number
    }): Promise<ApiResponse<{
      leaderboard: Array<{
        user_id: string
        display_name: string | null
        avatar_url: string | null
        total_xp: number
        level: number
        current_streak: number
        rank: number
        xp_gained?: number
      }>
      userRank: number
      previousRank: number | null
      type: string
      sortBy: string
      timeFilter: string
      milestone: { milestone_type: string; is_new: boolean } | null
      pagination: { limit: number; offset: number; hasMore: boolean }
    }>> {
      const params = new URLSearchParams()
      if (options?.type) params.set('type', options.type)
      if (options?.sortBy) params.set('sort_by', options.sortBy)
      if (options?.timeFilter) params.set('time_filter', options.timeFilter)
      if (options?.limit) params.set('limit', String(options.limit))
      if (options?.offset) params.set('offset', String(options.offset))
      return fetchApi(`/leaderboard?${params}`)
    },

    /**
     * Search user on leaderboard
     */
    async search(query: string, sortBy?: 'xp' | 'streak' | 'level'): Promise<ApiResponse<{
      results: Array<{
        user_id: string
        display_name: string | null
        avatar_url: string | null
        total_xp: number
        level: number
        current_streak: number
        rank: number
      }>
      query: string
      sortBy: string
    }>> {
      const params = new URLSearchParams({ q: query })
      if (sortBy) params.set('sort_by', sortBy)
      return fetchApi(`/leaderboard/search?${params}`)
    },

    /**
     * Get user's rank history
     */
    async getHistory(days?: number): Promise<ApiResponse<{
      history: Array<{
        date: string
        rank_global: number | null
        rank_streak: number | null
        rank_level: number | null
      }>
      milestones: Array<{
        id: string
        milestone_type: string
        leaderboard_type: string
        achieved_at: string
        rank_achieved: number
      }>
      days: number
    }>> {
      const params = days ? `?days=${days}` : ''
      return fetchApi(`/leaderboard/history${params}`)
    },

    /**
     * Toggle leaderboard visibility (opt-out)
     */
    async setVisibility(showOnLeaderboard: boolean): Promise<ApiResponse<{
      message: string
      show_on_leaderboard: boolean
    }>> {
      return fetchApi('/leaderboard/opt-out', {
        method: 'PUT',
        body: JSON.stringify({ show_on_leaderboard: showOnLeaderboard }),
      })
    },
  },

  // ============================================
  // SOCIAL LEADERBOARD (Friends)
  // ============================================
  socialLeaderboard: {
    /**
     * Get friends leaderboard with weekly winner & streak champion
     */
    async get(): Promise<ApiResponse<{
      leaderboard: Array<{
        user_id: string
        display_name: string | null
        avatar_url: string | null
        total_xp: number
        level: number
        current_streak: number
        rank: number
        xp_this_week: number
        last_active: string | null
        is_active_today: boolean
      }>
      weeklyWinner: {
        user_id: string
        display_name: string | null
        avatar_url: string | null
        total_xp: number
        level: number
        current_streak: number
        rank: number
      } | null
      streakChampion: {
        user_id: string
        display_name: string | null
        avatar_url: string | null
        total_xp: number
        level: number
        current_streak: number
        rank: number
      } | null
      userRank: number
      totalFriends: number
      activeToday: number
    }>> {
      return fetchApi('/social-leaderboard')
    },

    /**
     * Compare stats with a friend
     */
    async compare(friendId: string): Promise<ApiResponse<{
      user: {
        id: string
        display_name: string | null
        avatar_url: string | null
        total_xp: number
        level: number
        current_streak: number
        longest_streak: number
        total_completions: number
        perfect_days: number
      }
      friend: {
        id: string
        display_name: string | null
        avatar_url: string | null
        total_xp: number
        level: number
        current_streak: number
        longest_streak: number
        total_completions: number
        perfect_days: number
      }
      comparison: {
        xp_diff: number
        level_diff: number
        streak_diff: number
        winner: 'user' | 'friend' | 'tie'
      }
    }>> {
      return fetchApi(`/social-leaderboard/compare/${friendId}`)
    },
  },

  // ============================================
  // CALENDAR
  // ============================================
  calendar: {
    /**
     * Get calendar data for a month
     */
    async getData(year: number, month: number): Promise<ApiResponse<{
      year: number
      month: number
      data: Record<string, { completed: number; total: number }>
    }>> {
      return fetchApi(`/calendar?year=${year}&month=${month}`)
    },

    /**
     * Get detailed day data
     */
    async getDayDetails(date: string): Promise<ApiResponse<{
      date: string
      completed: number
      total: number
      completionRate: number
      isPerfectDay: boolean
      totalXp: number
      hasJournal: boolean
      habits: Array<{
        id: string
        name: string
        icon: string
        completed: boolean
        value?: number
        target?: number
      }>
    }>> {
      return fetchApi(`/calendar/day/${date}`)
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
  // ACHIEVEMENTS
  // ============================================
  achievements: {
    /**
     * Get all badges and user progress
     */
    async getAll(): Promise<ApiResponse<{
      badges: Array<{
        id: string
        name: string
        description: string
        icon: string
        category: string
        requirement: number
        xp_reward: number
        earned: boolean
        earnedAt?: string
      }>
      earnedCount: number
      totalCount: number
      totalXpFromBadges: number
    }>> {
      return fetchApi('/achievements')
    },

    /**
     * Check and award new badges
     */
    async check(): Promise<ApiResponse<{
      newBadges: Array<{ id: string; name: string; icon: string; xp_reward: number }>
      xpAwarded: number
      message: string
    }>> {
      return fetchApi('/achievements/check', { method: 'POST' })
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
        total_xp_today: number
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
     * Note: XP is NOT awarded here - XP comes from habit completion only
     */
    async completeSession(sessionId: string): Promise<ApiResponse<{
      session: { id: string; ended_at: string }
      alreadyCompleted: boolean
      xpEarned: number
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

    /**
     * Award rewards for free focus session (no habit attached)
     * Coins: 30min=1, 45min=1, 60min=2, 120min=3
     * XP: 0.5 per minute
     */
    async awardFreeSessionRewards(
      durationMinutes: number,
      xp: number,
      coins: number
    ): Promise<ApiResponse<{ xp_awarded: number; coins_awarded: number }>> {
      return fetchApi('/focus/free-rewards', {
        method: 'POST',
        body: JSON.stringify({ duration_minutes: durationMinutes, xp, coins }),
      })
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
        friend_activity: boolean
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
      friend_activity: boolean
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
  // LEVELS
  // ============================================
  levels: {
    /**
     * Get level progress
     */
    async getProgress(): Promise<ApiResponse<{
      level: number
      title: string
      currentXp: number
      nextLevelXp: number
      progress: number
      totalXp: number
    }>> {
      return fetchApi('/levels')
    },

    /**
     * Get all level rewards with claim status
     */
    async getRewards(): Promise<ApiResponse<Array<{
      id: string
      level: number
      coin_reward: number
      streak_freeze_reward: number
      unlock_type: string | null
      unlock_value: string | null
      is_claimed: boolean
    }>>> {
      return fetchApi('/levels/rewards')
    },

    /**
     * Claim a level reward
     */
    async claimReward(level: number): Promise<ApiResponse<{
      coins: number
      streakFreezes: number
      unlocks: { type: string; value: string }[]
    }>> {
      return fetchApi('/levels/rewards', {
        method: 'POST',
        body: JSON.stringify({ level }),
      })
    },
  },

  // ============================================
  // BADGES
  // ============================================
  badges: {
    /**
     * Get all badges with user progress
     */
    async getAll(filters?: {
      category?: string
      rarity?: string
      earned?: boolean
    }): Promise<ApiResponse<Array<{
      id: string
      name: string
      description: string | null
      icon: string
      rarity: string
      category: string
      requirement_type: string
      requirement_value: number
      xp_reward: number
      coin_reward: number
      ap_reward: number
      is_earned: boolean
      is_featured: boolean
      display_order: number
      earned_at?: string
      current_progress?: number
    }>>> {
      const params = new URLSearchParams()
      if (filters?.category) params.set('category', filters.category)
      if (filters?.rarity) params.set('rarity', filters.rarity)
      if (filters?.earned !== undefined) params.set('earned', String(filters.earned))
      return fetchApi(`/badges?${params}`)
    },

    /**
     * Get featured badges
     */
    async getFeatured(): Promise<ApiResponse<Array<{
      id: string
      badge_id: string
      is_featured: boolean
      display_order: number
      earned_at: string
      badge: {
        id: string
        name: string
        description: string | null
        icon: string
        rarity: string
      }
    }>>> {
      return fetchApi('/badges/featured')
    },

    /**
     * Set featured badges (max 3)
     */
    async setFeatured(badgeIds: string[]): Promise<ApiResponse<Array<{
      id: string
      badge_id: string
      is_featured: boolean
      display_order: number
      badge: object
    }>>> {
      return fetchApi('/badges/featured', {
        method: 'PUT',
        body: JSON.stringify({ badge_ids: badgeIds }),
      })
    },

    /**
     * Check and award badges based on progress
     */
    async check(): Promise<ApiResponse<{
      new_badges: Array<{
        id: string
        name: string
        icon: string
        rarity: string
        xp_reward: number
        coin_reward: number
        ap_reward: number
      }>
      xp_earned: number
      coins_earned: number
      ap_earned: number
    }>> {
      return fetchApi('/badges/check', { method: 'POST' })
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
      streakFreezeCount: number
      perfectDays: number
    }>> {
      return fetchApi('/streaks')
    },

    /**
     * Get streak milestones with claim status
     */
    async getMilestones(): Promise<ApiResponse<Array<{
      milestone: number
      xp: number
      coins: number
      claimed: boolean
    }>>> {
      return fetchApi('/streaks/milestones')
    },

    /**
     * Claim a streak milestone
     */
    async claimMilestone(milestone: number, type: 'global' | 'perfect_day' = 'global'): Promise<ApiResponse<{
      xp: number
      coins: number
    }>> {
      return fetchApi('/streaks/milestones', {
        method: 'POST',
        body: JSON.stringify({ milestone, type }),
      })
    },

    /**
     * Use a streak freeze
     */
    async useFreeze(): Promise<ApiResponse<{ remaining: number }>> {
      return fetchApi('/streaks/freeze', { method: 'POST' })
    },
  },

  // ============================================
  // SHOP
  // ============================================
  shop: {
    /**
     * Get all shop items
     */
    async getItems(filters?: {
      category?: string
      rarity?: string
      featured?: boolean
      limited?: boolean
    }): Promise<ApiResponse<Array<{
      id: string
      name: string
      description: string | null
      category: string
      type: string
      price_coins: number
      rarity: string
      preview_url: string | null
      config: Record<string, unknown>
      is_limited: boolean
      available_until: string | null
      is_featured: boolean
      is_owned?: boolean
    }>>> {
      const params = new URLSearchParams()
      if (filters?.category) params.set('category', filters.category)
      if (filters?.rarity) params.set('rarity', filters.rarity)
      if (filters?.featured) params.set('featured', 'true')
      if (filters?.limited) params.set('limited', 'true')
      return fetchApi(`/shop?${params}`)
    },

    /**
     * Get single shop item
     */
    async getItem(id: string): Promise<ApiResponse<{
      id: string
      name: string
      description: string | null
      category: string
      type: string
      price_coins: number
      rarity: string
      config: Record<string, unknown>
    }>> {
      return fetchApi(`/shop/${id}`)
    },

    /**
     * Purchase an item
     */
    async purchase(itemId: string, quantity?: number): Promise<ApiResponse<{
      inventory_id: string
      coins_spent: number
      new_balance: number
    }>> {
      return fetchApi('/shop/purchase', {
        method: 'POST',
        body: JSON.stringify({ item_id: itemId, quantity: quantity || 1 }),
      })
    },
  },

  // ============================================
  // INVENTORY
  // ============================================
  inventory: {
    /**
     * Get user's inventory
     */
    async getAll(equipped?: boolean): Promise<ApiResponse<Array<{
      id: string
      item_id: string
      quantity: number
      is_equipped: boolean
      purchased_at: string
      item: {
        id: string
        name: string
        category: string
        type: string
        rarity: string
        config: Record<string, unknown>
      }
    }>>> {
      const params = equipped ? '?equipped=true' : ''
      return fetchApi(`/inventory${params}`)
    },

    /**
     * Equip/unequip an item
     */
    async equip(inventoryId: string, equip: boolean): Promise<ApiResponse<{ message: string }>> {
      return fetchApi(`/inventory/${inventoryId}/equip`, {
        method: 'PUT',
        body: JSON.stringify({ equip }),
      })
    },

    /**
     * Use a consumable item
     */
    async use(inventoryId: string): Promise<ApiResponse<{ remaining: number }>> {
      return fetchApi(`/inventory/${inventoryId}/use`, { method: 'POST' })
    },

    /**
     * Get unlocked icons
     */
    async getIcons(): Promise<ApiResponse<{
      default: string[]
      unlocked: string[]
      all: string[]
    }>> {
      return fetchApi('/inventory/icons')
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
        total_xp: number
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
    async changePassword(newPassword: string, confirmPassword: string): Promise<ApiResponse<{ message: string }>> {
      return fetchApi('/settings/password', {
        method: 'POST',
        body: JSON.stringify({ new_password: newPassword, confirm_password: confirmPassword }),
      })
    },

    /**
     * Export data (Pro: CSV, Premium: CSV+JSON)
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
  // PLANS
  // ============================================
  plans: {
    /**
     * Get all available plans with limits and pricing
     */
    async getAll(): Promise<ApiResponse<{
      plans: Array<{
        plan_type: string
        max_habits: number
        max_focus_sessions_daily: number
        xp_multiplier: number
        coin_multiplier: number
        has_ads: boolean
        shop_discount_percent: number
      }>
      pricing: {
        free: { monthly: number; yearly: number }
        pro: { monthly: number; yearly: number; savings: string }
        premium: { monthly: number; yearly: number; savings: string }
      }
    }>> {
      return fetchApi('/plans')
    },

    /**
     * Get current user's plan with limits and usage
     */
    async getCurrent(): Promise<ApiResponse<{
      plan: 'free' | 'pro' | 'premium'
      status: 'active' | 'cancelled' | 'expired' | 'trial'
      expires_at: string | null
      is_trial: boolean
      limits: {
        max_habits: number
        max_focus_sessions_daily: number
        max_streak_freezes_monthly: number
        max_friends: number
        xp_multiplier: number
        coin_multiplier: number
        has_ads: boolean
        has_analytics_weekly: boolean
        has_custom_themes: boolean
        shop_discount_percent: number
        level_cap: number
      }
      usage: {
        focus_sessions_count: number
        streak_freezes_used: number
        journal_entries_created: number
      } | null
      pricing: { monthly: number; yearly: number }
    }>> {
      return fetchApi('/plans?user=true')
    },

    /**
     * Check if user can perform action (habit limit, focus limit, etc.)
     */
    async checkLimit(limitType: 'habits' | 'focus' | 'friends' | 'journal' | 'streak_freeze'): Promise<ApiResponse<{
      allowed: boolean
      limit: number
      current: number
      plan: string
      upgrade_required?: boolean
    }>> {
      return fetchApi(`/plans/check?type=${limitType}`)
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
