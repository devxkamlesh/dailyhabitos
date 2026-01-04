/**
 * Profile Service
 * Following HABITOS_MASTER_ARCHITECTURE.md
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - profiles → user + user_profile
 * - user_rewards → reward_balance
 * - habits → habit
 * - habit_logs → habit_completion
 * - user_badges → user_achievement
 */

import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import type { ProfileStats, ActivityHeatmapEntry } from '@/types/database'

// Helper: Local date formatting (not UTC)
function getLocalDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// ============================================
// TYPES
// ============================================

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
// PROFILE SERVICE
// ============================================

export const profileService = {
  /**
   * Get profile stats
   * V2: Uses reward_balance, user_profile, habit, habit_completion tables
   */
  async getStats(userId: string): Promise<ServiceResult<ProfileStats>> {
    try {
      const supabase = getServiceClient()

      // V2: Get user rewards from reward_balance
      const { data: rewards } = await supabase
        .from('reward_balance')
        .select('total_xp, coins, xp, level')
        .eq('user_id', userId)
        .single()

      // V2: Get profile from user_profile
      const { data: profile } = await supabase
        .from('user_profile')
        .select('display_name, avatar_url, created_at')
        .eq('user_id', userId)
        .single()

      // V2: Get user email from user table
      const { data: user } = await supabase
        .from('user')
        .select('email, created_at')
        .eq('id', userId)
        .single()

      // V2: Get habit counts from habit table
      const { count: totalHabits } = await supabase
        .from('habit')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_active', true)
        .eq('is_deleted', false)

      // V2: Get total completions from habit_completion
      const { count: totalCompletions } = await supabase
        .from('habit_completion')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)

      // V2: Get achievements count from user_achievement
      const { count: achievementsEarned } = await supabase
        .from('user_achievement')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)

      // V2: Get streak info from habit_streak (aggregate)
      const { data: streaks } = await supabase
        .from('habit_streak')
        .select('current_streak, longest_streak')
        .eq('user_id', userId)

      // Handle empty array case - Math.max(...[]) returns -Infinity
      const currentStreak = streaks && streaks.length > 0 
        ? Math.max(...streaks.map(s => s.current_streak || 0))
        : 0
      const longestStreak = streaks && streaks.length > 0
        ? Math.max(...streaks.map(s => s.longest_streak || 0))
        : 0

      return {
        success: true,
        data: {
          user_id: userId,
          display_name: profile?.display_name,
          username: user?.email?.split('@')[0],
          avatar_url: profile?.avatar_url,
          member_since: user?.created_at || profile?.created_at || '',
          total_xp: rewards?.total_xp || 0,
          coins: rewards?.coins || 0,
          current_streak: currentStreak,
          longest_streak: longestStreak,
          perfect_days: 0, // V2: Calculate from habit_completion if needed
          total_habits: totalHabits || 0,
          total_completions: totalCompletions || 0,
          badges_earned: achievementsEarned || 0,
        },
      }
    } catch (error) {
      console.error('Error getting profile stats:', error)
      return { success: false, error: 'Failed to get profile stats' }
    }
  },

  /**
   * Get activity heatmap (last 365 days)
   */
  async getActivityHeatmap(
    userId: string,
    days: number = 365
  ): Promise<ServiceResult<{ data: ActivityHeatmapEntry[]; summary: { total_days: number; perfect_days: number } }>> {
    try {
      const supabase = getServiceClient()
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - days)

      const { data, error } = await supabase
        .from('activity_heatmap')
        .select('date, habits_completed, total_habits, xp_earned, perfect_day')
        .eq('user_id', userId)
        .gte('date', getLocalDateString(startDate))
        .order('date', { ascending: true })

      if (error) throw error

      // Calculate summary
      const totalDays = data?.length || 0
      const perfectDays = data?.filter(d => d.perfect_day).length || 0

      return {
        success: true,
        data: {
          data: data || [],
          summary: { total_days: totalDays, perfect_days: perfectDays },
        },
      }
    } catch (error) {
      console.error('Error getting activity heatmap:', error)
      return { success: false, error: 'Failed to get activity heatmap' }
    }
  },

  /**
   * Get public profile by user ID
   * V2: Uses user + user_profile tables
   */
  async getPublicProfile(
    userId: string,
    viewerId?: string
  ): Promise<ServiceResult<{
    profile: Record<string, unknown>
    stats: ProfileStats
    canView: boolean
  }>> {
    try {
      const supabase = getServiceClient()

      // V2: Get profile from user_profile
      const { data: profile, error } = await supabase
        .from('user_profile')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (error || !profile) {
        return { success: false, error: 'Profile not found' }
      }

      // Check privacy (is_public field)
      let canView = true
      if (!profile.is_public && viewerId !== userId) {
        // V2: Check friendship table
        const { data: friendship } = await supabase
          .from('friendship')
          .select('id')
          .or(`and(user_id.eq.${userId},friend_id.eq.${viewerId}),and(user_id.eq.${viewerId},friend_id.eq.${userId})`)
          .eq('status', 'accepted')
          .single()

        canView = !!friendship
      }

      if (!canView) {
        return {
          success: true,
          data: {
            profile: {
              user_id: profile.user_id,
              display_name: profile.display_name,
              avatar_url: profile.avatar_url,
              is_public: profile.is_public,
            },
            stats: {} as ProfileStats,
            canView: false,
          },
        }
      }

      // Get stats
      const statsResult = await this.getStats(userId)

      return {
        success: true,
        data: {
          profile: {
            user_id: profile.user_id,
            display_name: profile.display_name,
            bio: profile.bio,
            avatar_url: profile.avatar_url,
            avatar_config: profile.avatar_config,
            timezone: profile.timezone,
            is_public: profile.is_public,
            created_at: profile.created_at,
          },
          stats: statsResult.data!,
          canView: true,
        },
      }
    } catch (error) {
      console.error('Error getting public profile:', error)
      return { success: false, error: 'Failed to get profile' }
    }
  },

  /**
   * Update privacy settings
   * V2: Uses user_profile table with privacy_level and show_on_leaderboard
   */
  async updatePrivacy(
    userId: string,
    settings: { privacy_level?: string; show_on_leaderboard?: boolean }
  ): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      const updateData: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      }

      if (settings.privacy_level !== undefined) {
        updateData.privacy_level = settings.privacy_level
        updateData.is_public = settings.privacy_level === 'public'
      }
      if (settings.show_on_leaderboard !== undefined) {
        updateData.show_on_leaderboard = settings.show_on_leaderboard
      }

      const { error } = await supabase
        .from('user_profile')
        .update(updateData)
        .eq('user_id', userId)

      if (error) throw error

      return { success: true }
    } catch (error) {
      console.error('Error updating privacy:', error)
      return { success: false, error: 'Failed to update privacy settings' }
    }
  },

  /**
   * Generate shareable profile card
   */
  async generateShareCard(
    userId: string,
    shareType: 'stats' | 'achievement' | 'streak' = 'stats'
  ): Promise<ServiceResult<{ share_code: string; share_url: string; expires_at: string }>> {
    try {
      const supabase = getServiceClient()

      // Generate unique share code
      const { data: codeData } = await supabase.rpc('generate_share_code')
      const shareCode = codeData || Math.random().toString(36).substring(2, 12)

      // Set expiry (7 days)
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 7)

      // Get stats for metadata
      const statsResult = await this.getStats(userId)

      const { error } = await supabase.from('profile_shares').insert({
        user_id: userId,
        share_code: shareCode,
        share_type: shareType,
        metadata: statsResult.data || {},
        expires_at: expiresAt.toISOString(),
      })

      if (error) throw error

      return {
        success: true,
        data: {
          share_code: shareCode,
          share_url: `/share/${shareCode}`,
          expires_at: expiresAt.toISOString(),
        },
      }
    } catch (error) {
      console.error('Error generating share card:', error)
      return { success: false, error: 'Failed to generate share card' }
    }
  },

  /**
   * Get share card by code
   */
  async getShareCard(
    shareCode: string
  ): Promise<ServiceResult<{ profile: Record<string, unknown>; stats: Record<string, unknown>; share_type: string }>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase
        .from('profile_shares')
        .select('*, profiles(display_name, username, avatar_url)')
        .eq('share_code', shareCode)
        .single()

      if (error || !data) {
        return { success: false, error: 'Share not found' }
      }

      // Check expiry
      if (data.expires_at && new Date(data.expires_at) < new Date()) {
        return { success: false, error: 'Share link has expired' }
      }

      // Increment views
      await supabase
        .from('profile_shares')
        .update({ views: (data.views || 0) + 1 })
        .eq('id', data.id)

      return {
        success: true,
        data: {
          profile: data.profiles,
          stats: data.metadata,
          share_type: data.share_type,
        },
      }
    } catch (error) {
      console.error('Error getting share card:', error)
      return { success: false, error: 'Failed to get share card' }
    }
  },

  /**
   * Get featured badges for profile
   * V2: Uses user_achievement table
   */
  async getFeaturedBadges(userId: string): Promise<ServiceResult<Array<{
    id: string
    achievement_key: string
    achievement: { name: string; icon: string; category: string }
  }>>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase
        .from('user_achievement')
        .select('id, achievement_key, achievement:achievement_definition(name, icon, category)')
        .eq('user_id', userId)
        .order('earned_at', { ascending: false })
        .limit(3)

      if (error) throw error

      // Transform data to match expected type
      const transformedData = (data || []).map(item => ({
        id: item.id,
        achievement_key: item.achievement_key,
        achievement: Array.isArray(item.achievement) && item.achievement[0] 
          ? { name: item.achievement[0].name, icon: item.achievement[0].icon || '', category: item.achievement[0].category }
          : { name: '', icon: '', category: '' }
      }))

      return { success: true, data: transformedData }
    } catch (error) {
      console.error('Error getting featured achievements:', error)
      return { success: false, error: 'Failed to get featured achievements' }
    }
  },

  /**
   * Get tenure badge based on account age
   */
  getTenureBadge(createdAt: string): { years: number; badge: string; color: string } {
    const created = new Date(createdAt)
    const now = new Date()
    const years = Math.floor((now.getTime() - created.getTime()) / (365.25 * 24 * 60 * 60 * 1000))

    if (years >= 5) return { years, badge: 'Veteran', color: 'text-purple-500' }
    if (years >= 3) return { years, badge: 'Dedicated', color: 'text-yellow-500' }
    if (years >= 2) return { years, badge: 'Committed', color: 'text-blue-500' }
    if (years >= 1) return { years, badge: 'Established', color: 'text-green-500' }
    return { years: 0, badge: 'Newcomer', color: 'text-gray-500' }
  },
}
