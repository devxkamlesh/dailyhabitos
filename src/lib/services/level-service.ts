/**
 * Level Service
 * Following LEVEL_ACHIEVEMENTS_SPECIFICATION.md
 * Handles XP, levels, titles, and level rewards
 */

import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'
import type { LevelTitle, LevelReward, UserLevelClaim } from '@/types/database'

// ============================================
// TYPES
// ============================================

export interface LevelProgress {
  level: number
  title: LevelTitle
  currentXp: number
  nextLevelXp: number
  progress: number
  totalXp: number
}

export interface LevelUpResult {
  leveledUp: boolean
  newLevel: number
  newTitle: LevelTitle
  rewards?: {
    coins: number
    streakFreezes: number
    unlocks: { type: string; value: string }[]
  }
}

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
}

// ============================================
// XP CURVE FORMULA
// XP_required(level) = 500 * level * (1 + level * 0.1)
// 5x harder than original formula
// ============================================

const XP_BASE = 500
const XP_MULTIPLIER = 0.1

function getXpForLevel(level: number): number {
  return Math.floor(XP_BASE * level * (1 + level * XP_MULTIPLIER))
}

function getTotalXpForLevel(level: number): number {
  let total = 0
  for (let i = 1; i < level; i++) {
    total += getXpForLevel(i)
  }
  return total
}

function calculateLevelFromXp(totalXp: number): { level: number; xpInLevel: number; xpForNext: number } {
  let level = 1
  let xpRemaining = totalXp

  while (xpRemaining >= getXpForLevel(level) && level < 100) {
    xpRemaining -= getXpForLevel(level)
    level++
  }

  return {
    level,
    xpInLevel: xpRemaining,
    xpForNext: getXpForLevel(level),
  }
}

// ============================================
// TITLE MAPPING
// ============================================

function getTitleForLevel(level: number): LevelTitle {
  if (level >= 96) return 'Legend'
  if (level >= 81) return 'Grandmaster'
  if (level >= 61) return 'Master'
  if (level >= 41) return 'Expert'
  if (level >= 26) return 'Practitioner'
  if (level >= 11) return 'Apprentice'
  return 'Beginner'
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
// LEVEL SERVICE
// ============================================

export const levelService = {
  /**
   * Get level progress for a user
   * V2: Uses reward_balance table
   */
  async getLevelProgress(userId: string): Promise<ServiceResult<LevelProgress>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('reward_balance')
        .select('xp, level, title')
        .eq('user_id', userId)
        .single()

      if (error) throw error

      const totalXp = data.xp || 0
      const levelInfo = calculateLevelFromXp(totalXp)

      return {
        success: true,
        data: {
          level: levelInfo.level,
          title: getTitleForLevel(levelInfo.level),
          currentXp: levelInfo.xpInLevel,
          nextLevelXp: levelInfo.xpForNext,
          progress: Math.round((levelInfo.xpInLevel / levelInfo.xpForNext) * 100),
          totalXp,
        },
      }
    } catch (error) {
      console.error('Error getting level progress:', error)
      return { success: false, error: 'Failed to get level progress' }
    }
  },

  /**
   * Add XP and check for level up
   * V2: Uses reward_balance table
   * CONCURRENCY FIX: Uses optimistic locking with retry on version conflict
   */
  async addXp(userId: string, amount: number, maxRetries: number = 3): Promise<ServiceResult<LevelUpResult>> {
    if (amount <= 0) {
      return { success: false, error: 'Amount must be positive' }
    }

    let retries = 0
    while (retries < maxRetries) {
      try {
        const supabase = getServiceClient()

        // V2: Get current rewards from reward_balance
        const { data: current, error: fetchError } = await supabase
          .from('reward_balance')
          .select('xp, level, version')
          .eq('user_id', userId)
          .single()

        if (fetchError) throw fetchError

        const oldLevel = current.level
        const newTotalXp = current.xp + amount
        const levelInfo = calculateLevelFromXp(newTotalXp)
        const newLevel = levelInfo.level
        const newTitle = getTitleForLevel(newLevel)
        const leveledUp = newLevel > oldLevel

        // V2: Update reward_balance with optimistic locking
        const { data: updateResult, error: updateError } = await supabase
          .from('reward_balance')
          .update({
            xp: newTotalXp,
            total_xp: newTotalXp,
            level: newLevel,
            title: newTitle,
            version: current.version + 1,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', userId)
          .eq('version', current.version)
          .select('version')
          .single()

        // CONCURRENCY FIX: Check if update succeeded (version conflict = no rows updated)
        if (updateError || !updateResult) {
          retries++
          if (retries < maxRetries) {
            console.warn(`[LevelService] Version conflict for user ${userId}, retry ${retries}/${maxRetries}`)
            // Small delay before retry with exponential backoff
            await new Promise(resolve => setTimeout(resolve, 50 * Math.pow(2, retries)))
            continue
          }
          throw new Error('Failed to update XP due to concurrent modification')
        }

        // If leveled up, get rewards for new levels
        let rewards
        if (leveledUp) {
          rewards = await this.getUnclaimedLevelRewards(userId, oldLevel + 1, newLevel)
        }

        return {
          success: true,
          data: {
            leveledUp,
            newLevel,
            newTitle,
            rewards,
          },
        }
      } catch (error) {
        if (retries >= maxRetries - 1) {
          console.error('Error adding XP after retries:', error)
          return { success: false, error: 'Failed to add XP' }
        }
        retries++
      }
    }

    return { success: false, error: 'Failed to add XP after maximum retries' }
  },

  /**
   * Get unclaimed level rewards
   */
  async getUnclaimedLevelRewards(
    userId: string,
    fromLevel: number,
    toLevel: number
  ): Promise<{ coins: number; streakFreezes: number; unlocks: { type: string; value: string }[] }> {
    try {
      const supabase = getServiceClient()

      // Get level rewards for the range
      const { data: rewards } = await supabase
        .from('level_rewards')
        .select('*')
        .gte('level', fromLevel)
        .lte('level', toLevel)

      // Get already claimed rewards
      const { data: claimed } = await supabase
        .from('user_level_claims')
        .select('level')
        .eq('user_id', userId)
        .gte('level', fromLevel)
        .lte('level', toLevel)

      const claimedLevels = new Set(claimed?.map((c) => c.level) || [])

      let totalCoins = 0
      let totalStreakFreezes = 0
      const unlocks: { type: string; value: string }[] = []

      for (const reward of rewards || []) {
        if (!claimedLevels.has(reward.level)) {
          totalCoins += reward.coin_reward || 0
          totalStreakFreezes += reward.streak_freeze_reward || 0
          if (reward.unlock_type && reward.unlock_value) {
            unlocks.push({ type: reward.unlock_type, value: reward.unlock_value })
          }
        }
      }

      return { coins: totalCoins, streakFreezes: totalStreakFreezes, unlocks }
    } catch (error) {
      console.error('Error getting unclaimed rewards:', error)
      return { coins: 0, streakFreezes: 0, unlocks: [] }
    }
  },

  /**
   * Claim level reward
   */
  async claimLevelReward(userId: string, level: number): Promise<ServiceResult<{
    coins: number
    streakFreezes: number
    unlocks: { type: string; value: string }[]
  }>> {
    try {
      const supabase = getServiceClient()

      // Check if already claimed
      const { data: existing } = await supabase
        .from('user_level_claims')
        .select('id')
        .eq('user_id', userId)
        .eq('level', level)
        .single()

      if (existing) {
        return { success: false, error: 'Reward already claimed' }
      }

      // V2: Get user's current level from reward_balance
      const { data: userRewards } = await supabase
        .from('reward_balance')
        .select('level, coins, streak_freeze_count, unlocked_themes, unlocked_avatars')
        .eq('user_id', userId)
        .single()

      if (!userRewards || userRewards.level < level) {
        return { success: false, error: 'Level not reached yet' }
      }

      // Get level reward
      const { data: reward } = await supabase
        .from('level_rewards')
        .select('*')
        .eq('level', level)
        .single()

      if (!reward) {
        return { success: false, error: 'No reward for this level' }
      }

      // Claim the reward
      await supabase.from('user_level_claims').insert({
        user_id: userId,
        level,
        coins_claimed: reward.coin_reward || 0,
        streak_freezes_claimed: reward.streak_freeze_reward || 0,
      })

      // V2: Update reward_balance
      const updates: Record<string, unknown> = {
        coins: userRewards.coins + (reward.coin_reward || 0),
        streak_freeze_count: userRewards.streak_freeze_count + (reward.streak_freeze_reward || 0),
        updated_at: new Date().toISOString(),
      }

      // Handle unlocks
      const unlocks: { type: string; value: string }[] = []
      if (reward.unlock_type && reward.unlock_value) {
        unlocks.push({ type: reward.unlock_type, value: reward.unlock_value })

        if (reward.unlock_type === 'theme') {
          updates.unlocked_themes = [...(userRewards.unlocked_themes || []), reward.unlock_value]
        } else if (reward.unlock_type === 'avatar') {
          updates.unlocked_avatars = [...(userRewards.unlocked_avatars || []), reward.unlock_value]
        }
      }

      await supabase.from('reward_balance').update(updates).eq('user_id', userId)

      return {
        success: true,
        data: {
          coins: reward.coin_reward || 0,
          streakFreezes: reward.streak_freeze_reward || 0,
          unlocks,
        },
      }
    } catch (error) {
      console.error('Error claiming level reward:', error)
      return { success: false, error: 'Failed to claim reward' }
    }
  },

  /**
   * Get all level rewards
   */
  async getAllLevelRewards(): Promise<ServiceResult<LevelReward[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('level_rewards')
        .select('*')
        .order('level', { ascending: true })

      if (error) throw error

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error getting level rewards:', error)
      return { success: false, error: 'Failed to get level rewards' }
    }
  },

  /**
   * Get user's claimed level rewards
   */
  async getUserLevelClaims(userId: string): Promise<ServiceResult<UserLevelClaim[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('user_level_claims')
        .select('*')
        .eq('user_id', userId)
        .order('level', { ascending: true })

      if (error) throw error

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error getting user level claims:', error)
      return { success: false, error: 'Failed to get claims' }
    }
  },

  // Utility exports
  getXpForLevel,
  getTotalXpForLevel,
  calculateLevelFromXp,
  getTitleForLevel,
}
