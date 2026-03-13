/**
 * Streak Service
 * Following LEVEL_ACHIEVEMENTS_SPECIFICATION.md
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - user_rewards → reward_balance (no streak fields)
 * - streak_milestones → user_achievement (uses achievement_definition streak badges)
 * - Streak data now in habit_streak table
 * 
 * PERFORMANCE FIX: Added in-memory caching for streak data
 */

import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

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

function invalidateStreakCache(userId: string): void {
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

export interface StreakMilestoneReward {
  milestone: number
  xp: number
  coins: number
  claimed: boolean
  achievementKey: string
  name: string
}

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
}

// ============================================
// STREAK MILESTONES CONFIG (now loaded from database)
// ============================================

// Cache for milestone definitions loaded from database
let milestoneCacheTimestamp = 0
let cachedMilestones: Array<{
  key: string
  name: string
  xp: number
  coins: number
  days: number
}> = []

const MILESTONE_CACHE_TTL = 5 * 60 * 1000 // 5 minutes

async function loadMilestonesFromDatabase() {
  const now = Date.now()
  
  // Return cached if still valid
  if (cachedMilestones.length > 0 && now - milestoneCacheTimestamp < MILESTONE_CACHE_TTL) {
    return cachedMilestones
  }
  
  try {
    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from('achievement_definition')
      .select('key, name, xp_reward, coin_reward, requirement_value')
      .eq('category', 'streak')
      .eq('requirement_type', 'streak_days')
      .order('requirement_value', { ascending: true })
    
    if (error) throw error
    
    cachedMilestones = (data || []).map(d => ({
      key: d.key,
      name: d.name,
      xp: d.xp_reward,
      coins: d.coin_reward,
      days: d.requirement_value,
    }))
    
    milestoneCacheTimestamp = now
    return cachedMilestones
  } catch (error) {
    console.error('Error loading milestones from database:', error)
    // Fallback to hardcoded values if database fails
    return [
      { key: 'streak_7', name: 'Week Warrior', xp: 50, coins: 25, days: 7 },
      { key: 'streak_14', name: 'Fortnight Fighter', xp: 100, coins: 50, days: 14 },
      { key: 'streak_30', name: 'Monthly Master', xp: 200, coins: 100, days: 30 },
      { key: 'streak_60', name: 'Discipline Warrior', xp: 400, coins: 200, days: 60 },
      { key: 'streak_100', name: 'Century Champion', xp: 750, coins: 400, days: 100 },
      { key: 'streak_365', name: 'Year Legend', xp: 2000, coins: 1000, days: 365 },
    ]
  }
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
// STREAK SERVICE
// ============================================

export const streakService = {
  /**
   * Get streak progress for a user
   * V2: Uses habit_streak table instead of user_rewards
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

  /**
   * Get streak milestones with claim status
   * V2: Uses user_achievement table to track claimed milestones
   * IMPROVEMENT: Loads milestones from database instead of hardcoded
   */
  async getStreakMilestones(userId: string): Promise<ServiceResult<StreakMilestoneReward[]>> {
    try {
      const supabase = getServiceClient()

      // Load milestones from database
      const milestoneDefinitions = await loadMilestonesFromDatabase()

      // Get user's earned streak achievements from user_achievement
      const { data: earnedAchievements, error } = await supabase
        .from('user_achievement')
        .select('achievement_key')
        .eq('user_id', userId)

      if (error) {
        console.error('Error fetching user achievements:', error)
      }

      const earnedKeys = new Set(earnedAchievements?.map(a => a.achievement_key) || [])

      const milestones: StreakMilestoneReward[] = milestoneDefinitions.map((def) => ({
        milestone: def.days,
        xp: def.xp,
        coins: def.coins,
        claimed: earnedKeys.has(def.key),
        achievementKey: def.key,
        name: def.name,
      }))

      return { success: true, data: milestones }
    } catch (error) {
      console.error('Error getting streak milestones:', error)
      return { success: false, error: 'Failed to get milestones' }
    }
  },

  /**
   * Claim a streak milestone reward
   * V2: Uses user_achievement table and award_achievement RPC
   * IMPROVEMENT: Validates against database milestones
   */
  async claimMilestone(
    userId: string,
    milestoneDays: number,
    _type: string = 'global'
  ): Promise<ServiceResult<{ xp: number; coins: number }>> {
    // Load milestones from database
    const milestoneDefinitions = await loadMilestonesFromDatabase()
    const achievement = milestoneDefinitions.find(m => m.days === milestoneDays)
    
    if (!achievement) {
      return { success: false, error: 'Invalid milestone' }
    }

    try {
      const supabase = getServiceClient()

      // Check if already claimed via user_achievement
      const { data: existing } = await supabase
        .from('user_achievement')
        .select('id')
        .eq('user_id', userId)
        .eq('achievement_key', achievement.key)
        .single()

      if (existing) {
        return { success: false, error: 'Milestone already claimed' }
      }

      // Check if user has reached the milestone using habit_streak
      const { data: streaks } = await supabase
        .from('habit_streak')
        .select('current_streak')
        .eq('user_id', userId)

      const currentStreak = Math.max(...(streaks?.map(s => s.current_streak) || [0]), 0)
      
      if (currentStreak < milestoneDays) {
        return { success: false, error: 'Milestone not reached yet' }
      }

      // Try to use award_achievement RPC first
      const { error: rpcError } = await supabase.rpc('award_achievement', {
        p_user_id: userId,
        p_achievement_key: achievement.key
      })

      if (rpcError) {
        console.error('RPC award_achievement error:', rpcError)
        
        // Fallback: Insert directly into user_achievement
        const { error: insertError } = await supabase
          .from('user_achievement')
          .insert({
            user_id: userId,
            achievement_key: achievement.key,
            earned_at: new Date().toISOString()
          })

        if (insertError) {
          if (insertError.code === '23505') {
            return { success: false, error: 'Milestone already claimed' }
          }
          throw insertError
        }

        // Manually add rewards
        const { data: currentBalance } = await supabase
          .from('reward_balance')
          .select('xp, total_xp, coins')
          .eq('user_id', userId)
          .single()

        if (currentBalance) {
          await supabase
            .from('reward_balance')
            .update({
              xp: (currentBalance.xp || 0) + achievement.xp,
              total_xp: (currentBalance.total_xp || 0) + achievement.xp,
              coins: (currentBalance.coins || 0) + achievement.coins,
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', userId)
        }
      }

      return { success: true, data: { xp: achievement.xp, coins: achievement.coins } }
    } catch (error) {
      console.error('Error claiming milestone:', error)
      return { success: false, error: 'Failed to claim milestone' }
    }
  },

  /**
   * Check and update streak (called after habit completion)
   * V2: Uses habit_streak table and user_achievement for milestones
   * IMPROVEMENT: Checks milestones from database
   */
  async updateStreak(userId: string, isPerfectDay: boolean): Promise<ServiceResult<{
    globalStreak: number
    perfectDayStreak: number
    newMilestones: number[]
  }>> {
    try {
      // PERFORMANCE FIX: Invalidate cache when streak is updated
      invalidateStreakCache(userId)
      
      const supabase = getServiceClient()

      // V2: Get current streaks from habit_streak
      const { data: streaks } = await supabase
        .from('habit_streak')
        .select('current_streak, longest_streak')
        .eq('user_id', userId)

      const globalStreak = Math.max(...(streaks?.map(s => s.current_streak) || [0]), 0)

      // Load milestones from database
      const milestoneDefinitions = await loadMilestonesFromDatabase()

      // Check for new milestones using user_achievement
      const { data: earnedAchievements } = await supabase
        .from('user_achievement')
        .select('achievement_key')
        .eq('user_id', userId)

      const earnedKeys = new Set(earnedAchievements?.map(a => a.achievement_key) || [])

      const newMilestones = milestoneDefinitions
        .filter(m => m.days <= globalStreak && !earnedKeys.has(m.key))
        .map(m => m.days)

      return {
        success: true,
        data: {
          globalStreak,
          perfectDayStreak: isPerfectDay ? 1 : 0,
          newMilestones,
        },
      }
    } catch (error) {
      console.error('Error updating streak:', error)
      return { success: false, error: 'Failed to update streak' }
    }
  },
}
