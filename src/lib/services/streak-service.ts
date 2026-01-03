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
  streakFreezeCount: number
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
// STREAK MILESTONES CONFIG (maps to achievement_definition)
// ============================================

const STREAK_MILESTONES = [7, 14, 30, 60, 100, 365]
const MILESTONE_ACHIEVEMENT_MAP: Record<number, { key: string; name: string; xp: number; coins: number }> = {
  7: { key: 'streak_7', name: 'Week Warrior', xp: 50, coins: 25 },
  14: { key: 'streak_14', name: 'Fortnight Fighter', xp: 100, coins: 50 },
  30: { key: 'streak_30', name: 'Monthly Master', xp: 200, coins: 100 },
  60: { key: 'streak_60', name: 'Discipline Warrior', xp: 400, coins: 200 },
  100: { key: 'streak_100', name: 'Century Champion', xp: 750, coins: 400 },
  365: { key: 'streak_365', name: 'Year Legend', xp: 2000, coins: 1000 },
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

      // V2: Get streak freeze count this month from streak_freeze table
      const monthStart = new Date()
      monthStart.setDate(1)
      const monthStartStr = getLocalDateString(monthStart)
      const { count: freezeCount } = await supabase
        .from('streak_freeze')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('freeze_date', monthStartStr)

      // Calculate perfect days from habit_completion
      let perfectDays = 0
      const { data: habits } = await supabase
        .from('habit')
        .select('id')
        .eq('user_id', userId)
        .eq('is_active', true)
        .eq('is_deleted', false)

      if (habits && habits.length > 0) {
        const habitIds = habits.map(h => h.id)
        const { data: allCompletions } = await supabase
          .from('habit_completion')
          .select('completion_date, habit_id')
          .eq('user_id', userId)
          .in('habit_id', habitIds)

        if (allCompletions && allCompletions.length > 0) {
          // Group by date
          const dateMap = new Map<string, Set<string>>()
          allCompletions.forEach(c => {
            if (!dateMap.has(c.completion_date)) {
              dateMap.set(c.completion_date, new Set())
            }
            dateMap.get(c.completion_date)!.add(c.habit_id)
          })

          // Count perfect days (all habits completed)
          dateMap.forEach((completedHabits) => {
            if (completedHabits.size >= habitIds.length) {
              perfectDays++
            }
          })
        }
      }

      const progressData: StreakProgress = {
        globalStreak,
        perfectDayStreak: 0,
        longestStreak,
        lastActivityDate,
        streakFreezeCount: freezeCount || 0,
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
   */
  async getStreakMilestones(userId: string): Promise<ServiceResult<StreakMilestoneReward[]>> {
    try {
      const supabase = getServiceClient()

      // Get user's earned streak achievements from user_achievement
      const { data: earnedAchievements, error } = await supabase
        .from('user_achievement')
        .select('achievement_key')
        .eq('user_id', userId)

      if (error) {
        console.error('Error fetching user achievements:', error)
      }

      const earnedKeys = new Set(earnedAchievements?.map(a => a.achievement_key) || [])

      const milestones: StreakMilestoneReward[] = STREAK_MILESTONES.map((days) => {
        const achievement = MILESTONE_ACHIEVEMENT_MAP[days]
        return {
          milestone: days,
          xp: achievement.xp,
          coins: achievement.coins,
          claimed: earnedKeys.has(achievement.key),
          achievementKey: achievement.key,
          name: achievement.name,
        }
      })

      return { success: true, data: milestones }
    } catch (error) {
      console.error('Error getting streak milestones:', error)
      return { success: false, error: 'Failed to get milestones' }
    }
  },

  /**
   * Claim a streak milestone reward
   * V2: Uses user_achievement table and award_achievement RPC
   */
  async claimMilestone(
    userId: string,
    milestoneDays: number,
    _type: string = 'global'
  ): Promise<ServiceResult<{ xp: number; coins: number }>> {
    if (!STREAK_MILESTONES.includes(milestoneDays)) {
      return { success: false, error: 'Invalid milestone' }
    }

    const achievement = MILESTONE_ACHIEVEMENT_MAP[milestoneDays]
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
   * Use a streak freeze
   * V2: Uses streak_freeze table
   */
  async useStreakFreeze(userId: string, habitId: string): Promise<ServiceResult<{ remaining: number }>> {
    try {
      const supabase = getServiceClient()
      const today = getLocalDateString()

      // V2: Check if freeze already used today for this habit
      const { data: existingFreeze } = await supabase
        .from('streak_freeze')
        .select('id')
        .eq('user_id', userId)
        .eq('habit_id', habitId)
        .eq('freeze_date', today)
        .single()

      if (existingFreeze) {
        return { success: false, error: 'Streak freeze already used today for this habit' }
      }

      // V2: Get user's coins to check if they can afford it
      const { data: balance } = await supabase
        .from('reward_balance')
        .select('coins')
        .eq('user_id', userId)
        .single()

      const freezeCost = 50
      if (!balance || balance.coins < freezeCost) {
        return { success: false, error: 'Insufficient coins for streak freeze' }
      }

      // V2: Get current streak to protect
      const { data: streak } = await supabase
        .from('habit_streak')
        .select('current_streak')
        .eq('user_id', userId)
        .eq('habit_id', habitId)
        .single()

      // V2: Create streak freeze record
      const { error: insertError } = await supabase
        .from('streak_freeze')
        .insert({
          user_id: userId,
          habit_id: habitId,
          freeze_date: today,
          coins_spent: freezeCost,
          streak_protected: streak?.current_streak || 0,
        })

      if (insertError) throw insertError

      // V2: Deduct coins
      await supabase
        .from('reward_balance')
        .update({ 
          coins: balance.coins - freezeCost,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)

      // Get count of freezes used this month
      const monthStart = new Date()
      monthStart.setDate(1)
      const { count: usedThisMonth } = await supabase
        .from('streak_freeze')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('freeze_date', getLocalDateString(monthStart))

      return { success: true, data: { remaining: usedThisMonth || 0 } }
    } catch (error) {
      console.error('Error using streak freeze:', error)
      return { success: false, error: 'Failed to use streak freeze' }
    }
  },

  /**
   * Check and update streak (called after habit completion)
   * V2: Uses habit_streak table and user_achievement for milestones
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

      // Check for new milestones using user_achievement
      const { data: earnedAchievements } = await supabase
        .from('user_achievement')
        .select('achievement_key')
        .eq('user_id', userId)

      const earnedKeys = new Set(earnedAchievements?.map(a => a.achievement_key) || [])

      const newMilestones = STREAK_MILESTONES.filter((m) => {
        const achievement = MILESTONE_ACHIEVEMENT_MAP[m]
        return m <= globalStreak && !earnedKeys.has(achievement.key)
      })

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

  // Export milestone config
  STREAK_MILESTONES,
  MILESTONE_ACHIEVEMENT_MAP,
}
