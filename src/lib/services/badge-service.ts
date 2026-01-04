/**
 * Badge Service
 * Following LEVEL_ACHIEVEMENTS_SPECIFICATION.md
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - badges → achievement_definition
 * - user_badges → user_achievement
 * - user_rewards → reward_balance + habit_streak
 * - habit_logs → habit_completion
 * - focus_sessions → focus_session
 */

import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import type { Badge, UserBadge, BadgeRarity, BadgeCategory } from '@/types/database'

// ============================================
// TYPES
// ============================================

export interface BadgeWithProgress extends Badge {
  is_earned: boolean
  is_featured: boolean
  display_order: number
  earned_at?: string
  current_progress?: number
}

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
}

// ============================================
// SUPABASE CLIENT
// ============================================

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

// ============================================
// BADGE SERVICE (V2 Schema)
// ============================================

export const badgeService = {
  /**
   * Get all badges (V2: achievement_definition table)
   */
  async getAllBadges(): Promise<ServiceResult<Badge[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('achievement_definition')
        .select('*')
        .order('sort_order', { ascending: true })

      if (error) throw error

      // Map V2 fields to V1 Badge type for compatibility
      const badges = (data || []).map(d => ({
        id: d.id,
        name: d.name,
        description: d.description,
        icon: d.icon,
        category: d.category,
        rarity: d.rarity || 'common',
        requirement_type: d.requirement_type,
        requirement_value: d.requirement_value,
        requirement_category: d.requirement_category,
        xp_reward: d.xp_reward || 0,
        coin_reward: d.coin_reward || 0,
        ap_reward: d.ap_reward || 0,
        sort_order: d.sort_order || 0,
        is_time_limited: d.is_time_limited || false,
        available_from: d.available_from,
        available_until: d.available_until,
        created_at: d.created_at,
      }))

      return { success: true, data: badges }
    } catch (error) {
      console.error('Error getting badges:', error)
      return { success: false, error: 'Failed to get badges' }
    }
  },

  /**
   * Get badges by category (V2: achievement_definition table)
   */
  async getBadgesByCategory(category: BadgeCategory): Promise<ServiceResult<Badge[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('achievement_definition')
        .select('*')
        .eq('category', category)
        .order('sort_order', { ascending: true })

      if (error) throw error

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error getting badges by category:', error)
      return { success: false, error: 'Failed to get badges' }
    }
  },

  /**
   * Get badges by rarity (V2: achievement_definition table)
   */
  async getBadgesByRarity(rarity: BadgeRarity): Promise<ServiceResult<Badge[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('achievement_definition')
        .select('*')
        .eq('rarity', rarity)
        .order('sort_order', { ascending: true })

      if (error) throw error

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error getting badges by rarity:', error)
      return { success: false, error: 'Failed to get badges' }
    }
  },

  /**
   * Get user's earned badges (V2: user_achievement table)
   */
  async getUserBadges(userId: string): Promise<ServiceResult<UserBadge[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('user_achievement')
        .select('*, badge:achievement_definition(*)')
        .eq('user_id', userId)
        .order('earned_at', { ascending: false })

      if (error) {
        console.error('Error fetching user badges:', error)
        return { success: true, data: [] }
      }

      // Map to UserBadge type (V2 doesn't have is_featured/display_order)
      const userBadges = (data || []).map(d => ({
        id: d.id,
        user_id: d.user_id,
        badge_id: d.achievement_key,
        is_featured: false,
        display_order: 0,
        earned_at: d.earned_at,
        badge: d.badge,
      }))

      return { success: true, data: userBadges }
    } catch (error) {
      console.error('Error getting user badges:', error)
      return { success: true, data: [] }
    }
  },

  /**
   * Get user's featured badges (max 3) (V2: user_achievement table)
   */
  async getFeaturedBadges(userId: string): Promise<ServiceResult<UserBadge[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('user_achievement')
        .select('*, badge:achievement_definition(*)')
        .eq('user_id', userId)
        .eq('is_featured', true)
        .order('display_order', { ascending: true })
        .limit(3)

      if (error) {
        console.error('Error fetching featured badges:', error)
        // Fallback: return first 3 earned badges if is_featured column doesn't exist
        const { data: fallbackData } = await supabase
          .from('user_achievement')
          .select('*, badge:achievement_definition(*)')
          .eq('user_id', userId)
          .order('earned_at', { ascending: false })
          .limit(3)
        
        const userBadges = (fallbackData || []).map((d, index) => ({
          id: d.id,
          user_id: d.user_id,
          badge_id: d.achievement_key,
          is_featured: true,
          display_order: index + 1,
          earned_at: d.earned_at,
          badge: d.badge,
        }))
        return { success: true, data: userBadges }
      }

      const userBadges = (data || []).map(d => ({
        id: d.id,
        user_id: d.user_id,
        badge_id: d.achievement_key,
        is_featured: true,
        display_order: d.display_order || 0,
        earned_at: d.earned_at,
        badge: d.badge,
      }))

      return { success: true, data: userBadges }
    } catch (error) {
      console.error('Error getting featured badges:', error)
      return { success: true, data: [] }
    }
  },

  /**
   * Get all badges with user progress (V2 schema)
   */
  async getBadgesWithProgress(userId: string): Promise<ServiceResult<BadgeWithProgress[]>> {
    try {
      const supabase = getServiceClient()

      // V2: Get all badges from achievement_definition
      const { data: badges, error: badgesError } = await supabase
        .from('achievement_definition')
        .select('*')
        .order('sort_order', { ascending: true })

      // If table doesn't exist or error, return empty array
      if (badgesError) {
        console.error('Error fetching badges:', badgesError)
        // Return empty array instead of failing
        return { success: true, data: [] }
      }

      if (!badges || badges.length === 0) {
        return { success: true, data: [] }
      }

      // V2: Get user's earned badges from user_achievement
      const { data: userBadges, error: userError } = await supabase
        .from('user_achievement')
        .select('achievement_key, earned_at, is_featured, display_order')
        .eq('user_id', userId)

      if (userError) {
        console.error('Error fetching user achievements:', userError)
        // Continue without user badges
      }

      // Get user stats for progress calculation
      const stats = await this.getUserStats(userId)

      // Map badges with progress (V2: achievement_key instead of badge_id)
      const userBadgeMap = new Map(userBadges?.map((ub) => [ub.achievement_key, ub]) || [])

      const badgesWithProgress: BadgeWithProgress[] = (badges || []).map((badge) => {
        const userBadge = userBadgeMap.get(badge.key || badge.id)
        const progress = this.calculateProgress(badge, stats)

        return {
          id: badge.id,
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
          category: badge.category,
          rarity: badge.rarity || 'common',
          requirement_type: badge.requirement_type,
          requirement_value: badge.requirement_value,
          requirement_category: badge.requirement_category,
          xp_reward: badge.xp_reward || 0,
          coin_reward: badge.coin_reward || 0,
          ap_reward: badge.ap_reward || 0,
          sort_order: badge.sort_order || 0,
          is_time_limited: badge.is_time_limited || false,
          available_from: badge.available_from,
          available_until: badge.available_until,
          created_at: badge.created_at,
          is_earned: !!userBadge,
          is_featured: userBadge?.is_featured || false,
          display_order: userBadge?.display_order || 0,
          earned_at: userBadge?.earned_at,
          current_progress: progress,
        }
      })

      return { success: true, data: badgesWithProgress }
    } catch (error) {
      console.error('Error getting badges with progress:', error)
      // Return empty array on error instead of failing
      return { success: true, data: [] }
    }
  },

  /**
   * Award a badge to user (V2: user_achievement table)
   */
  async awardBadge(userId: string, badgeId: string): Promise<ServiceResult<UserBadge>> {
    try {
      const supabase = getServiceClient()

      // V2: Get badge info from achievement_definition
      const { data: badge } = await supabase
        .from('achievement_definition')
        .select('*')
        .eq('id', badgeId)
        .single()

      if (!badge) {
        return { success: false, error: 'Badge not found' }
      }

      // V2: Check if already earned using achievement_key
      const { data: existing } = await supabase
        .from('user_achievement')
        .select('id')
        .eq('user_id', userId)
        .eq('achievement_key', badge.key || badgeId)
        .single()

      if (existing) {
        return { success: false, error: 'Badge already earned' }
      }

      // Check if time-limited badge is available
      if (badge.is_time_limited) {
        const now = new Date()
        if (badge.available_from && new Date(badge.available_from) > now) {
          return { success: false, error: 'Badge not yet available' }
        }
        if (badge.available_until && new Date(badge.available_until) < now) {
          return { success: false, error: 'Badge no longer available' }
        }
      }

      // V2: Award badge to user_achievement
      const { data: userBadge, error } = await supabase
        .from('user_achievement')
        .insert({
          user_id: userId,
          achievement_key: badge.key || badgeId,
          is_featured: false,
          display_order: 0,
        })
        .select('*, badge:achievement_definition(*)')
        .single()

      if (error) throw error

      // Award XP and coins using add_reward RPC with fallback
      if (badge.xp_reward > 0) {
        const { error: xpError } = await supabase.rpc('add_reward', {
          p_user_id: userId,
          p_currency: 'xp',
          p_amount: badge.xp_reward,
          p_source_type: 'badge_earned',
          p_source_id: userBadge.id,
          p_description: `Earned badge: ${badge.name}`,
        })
        if (xpError) {
          const { data: balance } = await supabase
            .from('reward_balance')
            .select('xp, total_xp')
            .eq('user_id', userId)
            .single()
          if (balance) {
            await supabase.from('reward_balance').update({
              xp: (balance.xp || 0) + badge.xp_reward,
              total_xp: (balance.total_xp || 0) + badge.xp_reward,
            }).eq('user_id', userId)
          }
        }
      }

      if (badge.coin_reward > 0) {
        const { error: coinError } = await supabase.rpc('add_reward', {
          p_user_id: userId,
          p_currency: 'coins',
          p_amount: badge.coin_reward,
          p_source_type: 'badge_earned',
          p_source_id: userBadge.id,
          p_description: `Earned badge: ${badge.name}`,
        })
        if (coinError) {
          const { data: balance } = await supabase
            .from('reward_balance')
            .select('coins')
            .eq('user_id', userId)
            .single()
          if (balance) {
            await supabase.from('reward_balance').update({
              coins: (balance.coins || 0) + badge.coin_reward,
            }).eq('user_id', userId)
          }
        }
      }

      return { 
        success: true, 
        data: {
          id: userBadge.id,
          user_id: userBadge.user_id,
          badge_id: userBadge.achievement_key,
          is_featured: userBadge.is_featured,
          display_order: userBadge.display_order,
          earned_at: userBadge.earned_at,
          badge: userBadge.badge,
        }
      }
    } catch (error) {
      console.error('Error awarding badge:', error)
      return { success: false, error: 'Failed to award badge' }
    }
  },

  /**
   * Set featured badges (max 3) (V2: user_achievement table)
   * Uses RPC function for atomic operation, with fallback to direct updates
   */
  async setFeaturedBadges(userId: string, badgeIds: string[]): Promise<ServiceResult<UserBadge[]>> {
    if (badgeIds.length > 3) {
      return { success: false, error: 'Maximum 3 featured badges allowed' }
    }

    try {
      const supabase = getServiceClient()

      // Try using the RPC function first (atomic operation)
      const { data: rpcData, error: rpcError } = await supabase.rpc('set_featured_badges', {
        p_user_id: userId,
        p_badge_keys: badgeIds,
      })

      if (!rpcError && rpcData) {
        // RPC succeeded, fetch the full badge data
        const result = await this.getFeaturedBadges(userId)
        return result
      }

      // Fallback: Direct updates if RPC doesn't exist
      console.log('RPC not available, using direct updates for featured badges')

      // First, unfeature all current featured badges
      await supabase
        .from('user_achievement')
        .update({ is_featured: false, display_order: 0 })
        .eq('user_id', userId)
        .eq('is_featured', true)

      // Then, set the new featured badges with display order
      for (let i = 0; i < badgeIds.length; i++) {
        const { error: updateError } = await supabase
          .from('user_achievement')
          .update({ is_featured: true, display_order: i + 1 })
          .eq('user_id', userId)
          .eq('achievement_key', badgeIds[i])

        if (updateError) {
          console.error(`Error setting featured badge ${badgeIds[i]}:`, updateError)
        }
      }

      // Return updated featured badges
      return await this.getFeaturedBadges(userId)
    } catch (error) {
      console.error('Error setting featured badges:', error)
      return { success: false, error: 'Failed to set featured badges' }
    }
  },

  /**
   * Check and award badges based on user progress (V2 schema)
   */
  async checkAndAwardBadges(userId: string): Promise<ServiceResult<Badge[]>> {
    try {
      const supabase = getServiceClient()
      const newBadges: Badge[] = []

      const stats = await this.getUserStats(userId)

      const { data: allBadges } = await supabase.from('achievement_definition').select('*')
      
      const { data: userBadges } = await supabase
        .from('user_achievement')
        .select('achievement_key')
        .eq('user_id', userId)

      const earnedKeys = new Set(userBadges?.map((ub) => ub.achievement_key) || [])

      for (const badge of allBadges || []) {
        const badgeKey = badge.key || badge.id
        if (earnedKeys.has(badgeKey)) continue

        const progress = this.calculateProgress(badge, stats)
        if (progress >= badge.requirement_value) {
          const result = await this.awardBadge(userId, badge.id)
          if (result.success) {
            newBadges.push(badge)
          }
        }
      }

      return { success: true, data: newBadges }
    } catch (error) {
      console.error('Error checking badges:', error)
      return { success: false, error: 'Failed to check badges' }
    }
  },

  /**
   * Get user stats for badge progress calculation (V2 schema)
   */
  async getUserStats(userId: string): Promise<Record<string, number>> {
    try {
      const supabase = getServiceClient()

      const [rewardsData, completionsData, focusData, categoryData, streakData] = await Promise.all([
        supabase.from('reward_balance').select('*').eq('user_id', userId).single(),
        supabase.from('habit_completion').select('id', { count: 'exact' }).eq('user_id', userId),
        supabase.from('focus_session').select('duration_minutes').eq('user_id', userId).eq('status', 'completed'),
        supabase.from('habit_completion').select('habit(category)').eq('user_id', userId),
        supabase.from('habit_streak').select('current_streak, longest_streak').eq('user_id', userId),
      ])

      const rewards = rewardsData.data || {}
      const focusSessions = focusData.data || []
      const focusHours = focusSessions.reduce((sum, s) => sum + (s.duration_minutes || 0), 0) / 60

      const streaks = streakData.data || []
      const globalStreak = streaks.length > 0 
        ? Math.max(...streaks.map(s => s.current_streak || 0))
        : 0

      const categoryCounts: Record<string, number> = {}
      for (const log of categoryData.data || []) {
        const category = (log as { habit?: { category?: string } }).habit?.category
        if (category) {
          categoryCounts[category] = (categoryCounts[category] || 0) + 1
        }
      }

      return {
        global_streak: globalStreak,
        perfect_days: rewards.perfect_days || 0,
        level_reached: rewards.level || 1,
        total_completions: completionsData.count || 0,
        focus_sessions: focusSessions.length,
        focus_hours: focusHours,
        morning_completions: categoryCounts['morning'] || 0,
        work_completions: categoryCounts['work'] || 0,
        night_completions: categoryCounts['night'] || 0,
        health_completions: categoryCounts['health'] || 0,
        focus_completions: categoryCounts['focus'] || 0,
      }
    } catch (error) {
      console.error('Error getting user stats:', error)
      return {}
    }
  },

  /**
   * Calculate progress for a badge
   */
  calculateProgress(badge: Badge, stats: Record<string, number>): number {
    const type = badge.requirement_type

    switch (type) {
      case 'global_streak':
        return stats.global_streak || 0
      case 'perfect_days':
        return stats.perfect_days || 0
      case 'level_reached':
        return stats.level_reached || 1
      case 'total_completions':
        return stats.total_completions || 0
      case 'focus_sessions':
        return stats.focus_sessions || 0
      case 'focus_hours':
        return stats.focus_hours || 0
      case 'category_completions':
        const category = badge.requirement_category
        if (category) {
          return stats[`${category}_completions`] || 0
        }
        return 0
      default:
        return 0
    }
  },
}
