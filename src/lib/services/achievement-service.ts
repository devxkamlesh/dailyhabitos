/**
 * Achievement Service
 * Handles badges, achievements, and milestone tracking
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - badges → achievement_definition
 * - user_badges → user_achievement
 * - user_rewards → reward_balance + habit_streak
 * - habit_logs → habit_completion
 * - friends → friendship
 * - notifications → notification
 * 
 * SECURITY FIX: Added recursion protection to prevent infinite loops
 * RELIABILITY FIX: Added safe async utilities to handle promise rejections
 */

import { createClient } from '@/lib/supabase/server'
import { safeAsync, safePromiseAll } from '@/lib/utils/safe-async'

// SECURITY FIX: Track active achievement checks to prevent infinite loops
const activeAchievementChecks = new Set<string>()
const MAX_RECURSION_DEPTH = 3
const achievementCheckDepth = new Map<string, number>()

export interface Badge {
  id: string
  name: string
  description: string
  icon: string
  category: 'streak' | 'completion' | 'social' | 'special'
  requirement: number
  xp_reward: number
  created_at: string
}

export interface UserBadge {
  id: string
  user_id: string
  badge_id: string
  earned_at: string
  badge: Badge
}

export interface AchievementProgress {
  badge_id: string
  current: number
  required: number
  percentage: number
}

export const AchievementService = {
  /**
   * Get all available badges
   * V2: Uses achievement_definition table
   */
  async getAllBadges(): Promise<Badge[]> {
    const supabase = await createClient()
    
    // V2: Try achievement_definition first
    try {
      const { data, error } = await supabase
        .from('achievement_definition')
        .select('*')
        .eq('is_active', true)
        .order('category', { ascending: true })
        .order('sort_order', { ascending: true })

      if (!error && data) {
        // Transform to Badge format
        return data.map(a => ({
          id: a.id,
          name: a.name,
          description: a.description || '',
          icon: a.icon || '',
          category: a.category as 'streak' | 'completion' | 'social' | 'special',
          requirement: (a.criteria as any)?.value || 0,
          xp_reward: a.xp_reward || 0,
          created_at: a.created_at,
        }))
      }
    } catch {
      // Fallback to badges table
    }

    const { data, error } = await supabase
      .from('badges')
      .select('*')
      .order('category', { ascending: true })
      .order('requirement', { ascending: true })

    if (error) throw error
    return data || []
  },

  /**
   * Get user's earned badges
   * V2: Uses user_achievement table
   */
  async getUserBadges(userId: string): Promise<UserBadge[]> {
    const supabase = await createClient()
    
    // V2: Try user_achievement first
    try {
      const { data, error } = await supabase
        .from('user_achievement')
        .select('*, achievement:achievement_definition(*)')
        .eq('user_id', userId)
        .order('earned_at', { ascending: false })

      if (!error && data) {
        return data.map(ua => ({
          id: ua.id,
          user_id: ua.user_id,
          badge_id: ua.achievement_key,
          earned_at: ua.earned_at,
          badge: {
            id: (ua.achievement as any)?.id || ua.achievement_key,
            name: (ua.achievement as any)?.name || '',
            description: (ua.achievement as any)?.description || '',
            icon: (ua.achievement as any)?.icon || '',
            category: (ua.achievement as any)?.category || 'special',
            requirement: 0,
            xp_reward: (ua.achievement as any)?.xp_reward || 0,
            created_at: (ua.achievement as any)?.created_at || '',
          },
        }))
      }
    } catch {
      // Fallback to user_badges table
    }

    const { data, error } = await supabase
      .from('user_badges')
      .select('*, badge:badges(*)')
      .eq('user_id', userId)
      .order('earned_at', { ascending: false })

    if (error) throw error
    return data || []
  },

  /**
   * Check and award badges based on user progress
   * V2: Uses reward_balance, habit_streak, habit_completion, friendship tables
   * 
   * SECURITY FIX: Added recursion protection to prevent infinite loops
   * - Tracks active checks per user
   * - Limits recursion depth to MAX_RECURSION_DEPTH
   * - Cleans up tracking state after completion
   */
  async checkAndAwardBadges(userId: string): Promise<{ newBadges: Badge[], xpAwarded: number }> {
    // SECURITY FIX: Prevent concurrent/recursive checks for same user
    if (activeAchievementChecks.has(userId)) {
      console.warn(`Achievement check already in progress for user ${userId}, skipping`)
      return { newBadges: [], xpAwarded: 0 }
    }

    // SECURITY FIX: Check recursion depth
    const currentDepth = achievementCheckDepth.get(userId) || 0
    if (currentDepth >= MAX_RECURSION_DEPTH) {
      console.warn(`Max recursion depth reached for user ${userId}, skipping`)
      return { newBadges: [], xpAwarded: 0 }
    }

    // Mark as active and increment depth
    activeAchievementChecks.add(userId)
    achievementCheckDepth.set(userId, currentDepth + 1)

    try {
      const supabase = await createClient()
      const newBadges: Badge[] = []
      let xpAwarded = 0

      // V2: Get user stats from v2 tables
      const { data: streaks } = await supabase
        .from('habit_streak')
        .select('current_streak, longest_streak')
        .eq('user_id', userId)

      const currentStreak = Math.max(...(streaks?.map(s => s.current_streak) || [0]), 0)
      const longestStreak = Math.max(...(streaks?.map(s => s.longest_streak) || [0]), 0)

      // V2: Get completions from habit_completion
      const { count: completionCount } = await supabase
        .from('habit_completion')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)

      // V2: Get friends from friendship
      const { count: friendCount } = await supabase
        .from('friendship')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'accepted')

      const totalCompletions = completionCount || 0
      const friendsCount = friendCount || 0

      // Get all badges and user's earned badges - RELIABILITY FIX: Use safe async
      const allBadgesResult = await safeAsync(() => this.getAllBadges(), 'Failed to fetch all badges')
      const earnedBadgesResult = await safeAsync(() => this.getUserBadges(userId), 'Failed to fetch earned badges')

      // Handle failures gracefully
      if (!allBadgesResult.success) {
        console.error('Failed to fetch all badges:', allBadgesResult.error)
        return { newBadges: [], xpAwarded: 0 }
      }
      if (!earnedBadgesResult.success) {
        console.error('Failed to fetch earned badges:', earnedBadgesResult.error)
        return { newBadges: [], xpAwarded: 0 }
      }

      const allBadges = allBadgesResult.data
      const earnedBadges = earnedBadgesResult.data

      const earnedBadgeIds = new Set(earnedBadges.map(ub => ub.badge_id))

      // Check each badge
      for (const badge of allBadges) {
        if (earnedBadgeIds.has(badge.id)) continue

        let earned = false

        switch (badge.category) {
          case 'streak':
            earned = currentStreak >= badge.requirement || longestStreak >= badge.requirement
            break
          case 'completion':
            earned = totalCompletions >= badge.requirement
            break
          case 'social':
            earned = friendsCount >= badge.requirement
            break
        }

        if (earned) {
          // V2: Try user_achievement first
          let insertError
          try {
            const { error } = await supabase.from('user_achievement').insert({
              user_id: userId,
              achievement_key: badge.id,
            })
            insertError = error
          } catch {
            // Fallback to user_badges
            const { error } = await supabase.from('user_badges').insert({
              user_id: userId,
              badge_id: badge.id,
            })
            insertError = error
          }

          if (!insertError) {
            newBadges.push(badge)
            xpAwarded += badge.xp_reward

            // V2: Add XP using add_reward RPC (with fallback)
            const { error: xpError } = await supabase.rpc('add_reward', { 
              p_user_id: userId, 
              p_currency: 'xp',
              p_amount: badge.xp_reward,
              p_source_type: 'achievement',
              p_description: `Earned badge: ${badge.name}`
            })
            
            if (xpError) {
              console.error('Error awarding XP via RPC:', xpError)
              // Fallback: Update reward_balance directly
              const { data: currentBalance } = await supabase
                .from('reward_balance')
                .select('xp, total_xp')
                .eq('user_id', userId)
                .single()
              
              if (currentBalance) {
                await supabase
                  .from('reward_balance')
                  .update({
                    xp: (currentBalance.xp || 0) + badge.xp_reward,
                    total_xp: (currentBalance.total_xp || 0) + badge.xp_reward,
                    updated_at: new Date().toISOString(),
                  })
                  .eq('user_id', userId)
              }
            }

            // V2: Create notification
            await supabase.from('notification').insert({
              user_id: userId,
              type: 'achievement',
              title: 'Badge Unlocked!',
              body: `You earned the '${badge.name}' badge!`,
              data: { icon: badge.icon, action_url: '/achievements' },
            })
          }
        }
      }

      return { newBadges, xpAwarded }
    } finally {
      // SECURITY FIX: Always clean up tracking state
      activeAchievementChecks.delete(userId)
      const depth = achievementCheckDepth.get(userId) || 1
      if (depth <= 1) {
        achievementCheckDepth.delete(userId)
      } else {
        achievementCheckDepth.set(userId, depth - 1)
      }
    }
  },

  /**
   * Get achievement progress for a user
   * V2: Uses habit_streak, habit_completion, friendship tables
   */
  async getProgress(userId: string): Promise<AchievementProgress[]> {
    const supabase = await createClient()
    const progress: AchievementProgress[] = []

    // V2: Get user stats
    const { data: streaks } = await supabase
      .from('habit_streak')
      .select('current_streak')
      .eq('user_id', userId)

    const currentStreak = Math.max(...(streaks?.map(s => s.current_streak) || [0]), 0)

    const { count: completionCount } = await supabase
      .from('habit_completion')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)

    const { count: friendCount } = await supabase
      .from('friendship')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'accepted')

    const totalCompletions = completionCount || 0
    const friendsCount = friendCount || 0

    // Get all badges
    const badges = await this.getAllBadges()

    for (const badge of badges) {
      let current = 0

      switch (badge.category) {
        case 'streak':
          current = currentStreak
          break
        case 'completion':
          current = totalCompletions
          break
        case 'social':
          current = friendsCount
          break
      }

      progress.push({
        badge_id: badge.id,
        current,
        required: badge.requirement,
        percentage: Math.min(100, Math.round((current / badge.requirement) * 100)),
      })
    }

    return progress
  },

  /**
   * Award a special badge manually
   * V2: Uses user_achievement and notification tables
   */
  async awardSpecialBadge(userId: string, badgeId: string): Promise<{ success: boolean, badge?: Badge }> {
    const supabase = await createClient()

    // Check if already earned
    let existing
    try {
      const { data } = await supabase
        .from('user_achievement')
        .select('id')
        .eq('user_id', userId)
        .eq('achievement_key', badgeId)
        .single()
      existing = data
    } catch {
      const { data } = await supabase
        .from('user_badges')
        .select('id')
        .eq('user_id', userId)
        .eq('badge_id', badgeId)
        .single()
      existing = data
    }

    if (existing) {
      return { success: false }
    }

    // Get badge info
    let badge: Badge | null = null
    try {
      const { data } = await supabase
        .from('achievement_definition')
        .select('*')
        .eq('id', badgeId)
        .single()
      
      if (data) {
        badge = {
          id: data.id,
          name: data.name,
          description: data.description || '',
          icon: data.icon || '',
          category: data.category as 'streak' | 'completion' | 'social' | 'special',
          requirement: 0,
          xp_reward: data.xp_reward || 0,
          created_at: data.created_at,
        }
      }
    } catch {
      const { data } = await supabase
        .from('badges')
        .select('*')
        .eq('id', badgeId)
        .single()
      badge = data
    }

    if (!badge) {
      return { success: false }
    }

    // Award badge
    let insertError
    try {
      const { error } = await supabase.from('user_achievement').insert({
        user_id: userId,
        achievement_key: badgeId,
      })
      insertError = error
    } catch {
      const { error } = await supabase.from('user_badges').insert({
        user_id: userId,
        badge_id: badgeId,
      })
      insertError = error
    }

    if (insertError) {
      return { success: false }
    }

    // Add XP (with fallback)
    const { error: xpError } = await supabase.rpc('add_reward', { 
      p_user_id: userId, 
      p_currency: 'xp',
      p_amount: badge.xp_reward,
      p_source_type: 'achievement',
      p_description: `Earned badge: ${badge.name}`
    })
    
    if (xpError) {
      console.error('Error awarding XP via RPC:', xpError)
      // Fallback: Update reward_balance directly
      const { data: currentBalance } = await supabase
        .from('reward_balance')
        .select('xp, total_xp')
        .eq('user_id', userId)
        .single()
      
      if (currentBalance) {
        await supabase
          .from('reward_balance')
          .update({
            xp: (currentBalance.xp || 0) + badge.xp_reward,
            total_xp: (currentBalance.total_xp || 0) + badge.xp_reward,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', userId)
      }
    }

    // Create notification
    await supabase.from('notification').insert({
      user_id: userId,
      type: 'achievement',
      title: 'Badge Unlocked!',
      body: `You earned the '${badge.name}' badge!`,
      data: { icon: badge.icon, action_url: '/achievements' },
    })

    return { success: true, badge }
  },
}
