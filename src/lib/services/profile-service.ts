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

import { getServiceClient } from '@/lib/db/server'
import { query } from '@/lib/db/pg'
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
        // V2: Check friendship table.
        //
        // Was an `or(and(...),and(...))` filter. The adapter refuses nested groups
        // rather than risk mis-parsing an OR — a wrong OR here would show a private
        // profile to a stranger — so the pair check is explicit SQL. Both ids are bound,
        // which the interpolated filter string was not.
        const friendship = await query<{ id: string }>(
          `SELECT id
             FROM friendship
            WHERE status = 'accepted'
              AND ((user_id = $1 AND friend_id = $2) OR (user_id = $2 AND friend_id = $1))
            LIMIT 1`,
          [userId, viewerId]
        )

        canView = friendship.length > 0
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

      // Was `select('*, profiles(display_name, username, avatar_url)')`. `profiles` is not
      // a table in this schema — the display name and avatar live on `user_profile` — so
      // the embed could never have resolved. Joined explicitly here and aliased to
      // `profile`, which is the key this method already returns it under.
      //
      // NOTE: `profile_shares` itself does not exist in the v4 schema either, so this
      // query still fails at runtime and the catch below still answers 'Share not found'.
      // That is unchanged behaviour; creating the table is the database's call.
      const rows = await query<Record<string, any>>(
        `SELECT ps.*,
                CASE WHEN p.user_id IS NULL THEN NULL
                     ELSE jsonb_build_object(
                       'display_name', p.display_name,
                       'username', p.username,
                       'avatar_url', p.avatar_url
                     )
                END AS profile
           FROM profile_shares ps
           LEFT JOIN user_profile p ON p.user_id = ps.user_id
          WHERE ps.share_code = $1
          LIMIT 1`,
        [shareCode]
      )

      const data = rows[0]
      if (!data) {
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
          profile: data.profile,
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
      // Was `select('id, achievement_key, achievement:achievement_definition(name, icon, category)')`.
      // Explicit join, columns returned flat and re-nested below under `achievement`, so
      // the declared return type is unchanged.
      const rows = await query<{
        id: string
        achievement_key: string
        name: string | null
        icon: string | null
        category: string | null
      }>(
        `SELECT ua.id, ua.achievement_key, ad.name, ad.icon, ad.category
           FROM user_achievement ua
           LEFT JOIN achievement_definition ad ON ad.key = ua.achievement_key
          WHERE ua.user_id = $1
          ORDER BY ua.earned_at DESC
          LIMIT 3`,
        [userId]
      )

      // Transform data to match expected type.
      //
      // The old code guarded with `Array.isArray(item.achievement)`, but a to-one embed
      // came back as an object, so that branch never matched and every badge was
      // returned with an empty name, icon and category. Reading the joined columns
      // directly fixes that: same shape, now actually populated.
      const transformedData = rows.map(row => ({
        id: row.id,
        achievement_key: row.achievement_key,
        achievement: {
          name: row.name ?? '',
          icon: row.icon ?? '',
          category: row.category ?? '',
        },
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
