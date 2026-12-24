/**
 * Profile Service
 * Following HABITOS_MASTER_ARCHITECTURE.md
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - profiles → user + user_profile
 * - habits → habit
 * - habit_logs → habit_completion
 */

import { getServiceClient } from '@/lib/db/server'
import { badgesFor } from '@/lib/badges'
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
   * V2: Uses user_profile, habit, habit_completion tables
   */
  async getStats(userId: string): Promise<ServiceResult<ProfileStats>> {
    try {
      const supabase = getServiceClient()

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
          current_streak: currentStreak,
          longest_streak: longestStreak,
          perfect_days: 0, // V2: Calculate from habit_completion if needed
          total_habits: totalHabits || 0,
          total_completions: totalCompletions || 0,
          badges_earned: badgesFor(longestStreak).filter((b) => b.earned).length,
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
        .select('date, habits_completed, total_habits, perfect_day')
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
}
