/**
 * Streak Service
 * Streak totals for one person
 * Updated for Database v2 Schema
 * 
 * PERFORMANCE FIX: Added in-memory caching for streak data
 */

import { getServiceClient } from '@/lib/db/server'

// Helper: Local date formatting (not UTC)
function getLocalDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// ============================================
// PERFORMANCE FIX: Streak Cache
// ============================================

interface CachedStreak {
  data: StreakProgress
  timestamp: number
}

const streakCache = new Map<string, CachedStreak>()
const CACHE_TTL_MS = 60 * 1000 // 1 minute cache TTL
const MAX_CACHE_SIZE = 1000

function getCachedStreak(userId: string): StreakProgress | null {
  const cached = streakCache.get(userId)
  if (!cached) return null
  
  // Check if cache is still valid
  if (Date.now() - cached.timestamp > CACHE_TTL_MS) {
    streakCache.delete(userId)
    return null
  }
  
  return cached.data
}

function setCachedStreak(userId: string, data: StreakProgress): void {
  // Enforce max cache size
  if (streakCache.size >= MAX_CACHE_SIZE) {
    // Remove oldest entries (first 100)
    const keys = Array.from(streakCache.keys()).slice(0, 100)
    keys.forEach(k => streakCache.delete(k))
  }
  
  streakCache.set(userId, { data, timestamp: Date.now() })
}

export function invalidateStreakCache(userId: string): void {
  streakCache.delete(userId)
}

// ============================================
// TYPES
// ============================================

export interface StreakProgress {
  globalStreak: number
  perfectDayStreak: number
  longestStreak: number
  lastActivityDate: string | null
  perfectDays: number
}

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
}

// ============================================
// STREAK SERVICE
// ============================================

export const streakService = {
  /**
   * Get streak progress for a user
   * V2: Uses the habit_streak table
   * PERFORMANCE FIX: Uses in-memory cache with 1 minute TTL
   */
  async getStreakProgress(userId: string, skipCache = false): Promise<ServiceResult<StreakProgress>> {
    try {
      // Check cache first (unless skipCache is true)
      if (!skipCache) {
        const cached = getCachedStreak(userId)
        if (cached) {
          return { success: true, data: cached }
        }
      }
      
      const supabase = getServiceClient()
      
      // V2: Get streak data from habit_streak table (aggregate across all habits)
      const { data: streaks, error } = await supabase
        .from('habit_streak')
        .select('current_streak, longest_streak, last_completion_date')
        .eq('user_id', userId)

      if (error) throw error

      // Calculate global streak as max of all habit streaks
      let globalStreak = Math.max(...(streaks?.map(s => s.current_streak) || [0]), 0)
      let longestStreak = Math.max(...(streaks?.map(s => s.longest_streak) || [0]), 0)
      const lastActivityDate = streaks?.length 
        ? streaks.reduce((latest, s) => {
            if (!s.last_completion_date) return latest
            if (!latest) return s.last_completion_date
            return s.last_completion_date > latest ? s.last_completion_date : latest
          }, null as string | null)
        : null

      // Fallback: Calculate streak from habit_completion if habit_streak is empty or shows 0
      if (globalStreak === 0) {
        const { data: completions } = await supabase
          .from('habit_completion')
          .select('completion_date')
          .eq('user_id', userId)
          .order('completion_date', { ascending: false })

        if (completions && completions.length > 0) {
          // Get unique dates
          const uniqueDates = Array.from(new Set(completions.map(c => c.completion_date))).sort().reverse()
          
          // Calculate current streak
          const today = new Date()
          const todayStr = getLocalDateString(today)
          const yesterday = new Date(today)
          yesterday.setDate(yesterday.getDate() - 1)
          const yesterdayStr = getLocalDateString(yesterday)
          
          let streak = 0
          let checkDate = uniqueDates[0] === todayStr || uniqueDates[0] === yesterdayStr ? new Date(uniqueDates[0]) : null
          
          if (checkDate) {
            for (const dateStr of uniqueDates) {
              const expectedDate = getLocalDateString(checkDate)
              if (dateStr === expectedDate) {
                streak++
                checkDate.setDate(checkDate.getDate() - 1)
              } else {
                break
              }
            }
          }
          
          globalStreak = streak
          longestStreak = Math.max(streak, longestStreak)
        }
      }

      // PERFORMANCE FIX: Get pre-calculated perfect days from user_profile
      // This replaces the expensive O(n*m) calculation
      const { data: profileData } = await supabase
        .from('user_profile')
        .select('perfect_days_count')
        .eq('user_id', userId)
        .single()

      const perfectDays = profileData?.perfect_days_count || 0

      const progressData: StreakProgress = {
        globalStreak,
        perfectDayStreak: 0,
        longestStreak,
        lastActivityDate,
        perfectDays,
      }
      
      // PERFORMANCE FIX: Cache the result
      setCachedStreak(userId, progressData)

      return {
        success: true,
        data: progressData,
      }
    } catch (error) {
      console.error('Error getting streak progress:', error)
      return { success: false, error: 'Failed to get streak progress' }
    }
  },
}
