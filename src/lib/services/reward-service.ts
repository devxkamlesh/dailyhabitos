/**
 * Reward Service
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 Business Logic Layer
 * Updated for Database v2 Schema
 *
 * V2 Table Mapping:
 * - user_rewards → reward_balance
 * - badges → achievement_definition
 * - user_badges → user_achievement
 * - coin_transactions → reward_transaction
 *
 * Responsibilities:
 * - XP, coins, level management
 * - Achievement operations
 * - Theme/avatar management (via user_inventory)
 *
 * This service is the SINGLE SOURCE OF TRUTH for all reward operations.
 * Frontend NEVER calls Supabase directly for reward data.
 */

import { getServiceClient } from '@/lib/db/server'
import { query } from '@/lib/db/pg'
import { calculateLevelFromXP, getLevelProgress } from '@/lib/utils/level-calculator'

// ============================================
// TYPES
// ============================================

export interface UserRewards {
  id: string
  user_id: string
  coins: number
  gems: number
  xp: number
  total_xp: number
  level: number
  version?: number
  created_at: string
  updated_at: string
}

export interface Achievement {
  id: string
  key: string
  name: string
  description: string | null
  icon: string | null
  category: string
  criteria: Record<string, unknown>
  xp_reward: number
  coin_reward: number
  is_hidden: boolean
  is_active: boolean
}

export interface UserAchievement {
  id: string
  user_id: string
  achievement_key: string
  earned_at: string
  achievement?: Achievement
}

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
  errorCode?: string
}

// ============================================
// JOINS
// ============================================

/**
 * `user_achievement` rows with the matching definition nested under `achievement`,
 * which is what `select('*, achievement:achievement_definition(*)')` produced.
 *
 * The adapter rejects embed syntax because it has no join planner, so the join is
 * explicit and `to_jsonb` rebuilds the nested object. `UserAchievement.achievement`
 * still resolves for every caller.
 */
async function fetchUserAchievements(
  userId: string,
  achievementKey?: string
): Promise<UserAchievement[]> {
  const params: unknown[] = [userId]
  let sql = `SELECT ua.*,
                    CASE WHEN ad.key IS NULL THEN NULL ELSE to_jsonb(ad.*) END AS achievement
               FROM user_achievement ua
               LEFT JOIN achievement_definition ad ON ad.key = ua.achievement_key
              WHERE ua.user_id = $1`

  if (achievementKey !== undefined) {
    params.push(achievementKey)
    sql += ` AND ua.achievement_key = $${params.length}`
  }

  sql += ' ORDER BY ua.earned_at DESC'

  const rows = await query<Record<string, unknown>>(sql, params)
  return rows as unknown as UserAchievement[]
}

// ============================================
// REWARD SERVICE
// ============================================

export const rewardService = {
  // ============================================
  // READ OPERATIONS
  // ============================================

  /**
   * Get user rewards
   * V2: Uses reward_balance table
   */
  async getRewards(userId: string): Promise<ServiceResult<UserRewards>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('reward_balance')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (error) {
        // If no rewards exist, create default
        if (error.code === 'PGRST116') {
          return this.initializeRewards(userId)
        }
        throw error
      }

      return { success: true, data }
    } catch (error) {
      console.error('Error fetching rewards:', error)
      return { success: false, error: 'Failed to fetch rewards' }
    }
  },

  /**
   * Initialize rewards for a new user
   * V2: Uses reward_balance table
   */
  async initializeRewards(userId: string): Promise<ServiceResult<UserRewards>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('reward_balance')
        .insert({
          user_id: userId,
          coins: 0,
          gems: 0,
          xp: 0,
          total_xp: 0,
          level: 1,
        })
        .select()
        .single()

      if (error) throw error

      return { success: true, data }
    } catch (error) {
      console.error('Error initializing rewards:', error)
      return { success: false, error: 'Failed to initialize rewards' }
    }
  },

  // ============================================
  // COIN OPERATIONS (with optimistic locking)
  // ============================================

  /**
   * Add coins safely (no version check needed for adding)
   * Max 3 retries on version mismatch to prevent infinite loops
   * V2: Uses reward_balance table
   */
  async addCoins(
    userId: string,
    amount: number,
    reason: string,
    retryCount: number = 0
  ): Promise<ServiceResult<{ coins: number; version: number }>> {
    const MAX_RETRIES = 3
    
    if (amount <= 0) {
      return { success: false, error: 'Amount must be positive' }
    }

    if (retryCount >= MAX_RETRIES) {
      return { success: false, error: 'Too many concurrent updates. Please try again.', errorCode: 'MAX_RETRIES_EXCEEDED' }
    }

    try {
      const supabase = getServiceClient()

      // V2: Get current rewards from reward_balance
      const { data: current, error: fetchError } = await supabase
        .from('reward_balance')
        .select('coins, version')
        .eq('user_id', userId)
        .single()

      if (fetchError) {
        // Initialize if not exists
        if (fetchError.code === 'PGRST116') {
          await this.initializeRewards(userId)
          return this.addCoins(userId, amount, reason, retryCount + 1)
        }
        throw fetchError
      }

      // V2: Update reward_balance with version increment
      const { data, error } = await supabase
        .from('reward_balance')
        .update({
          coins: current.coins + amount,
          version: current.version + 1,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('version', current.version)
        .select('coins, version')
        .single()

      if (error) throw error

      if (!data) {
        // Version mismatch - retry with incremented count
        return this.addCoins(userId, amount, reason, retryCount + 1)
      }

      // Log the transaction
      await this.logCoinTransaction(userId, amount, 'add', reason)

      return { success: true, data: { coins: data.coins, version: data.version } }
    } catch (error) {
      console.error('Error adding coins:', error)
      return { success: false, error: 'Failed to add coins' }
    }
  },

  /**
   * Spend coins safely with optimistic locking
   * V2: Uses reward_balance table
   */
  async spendCoins(
    userId: string,
    expectedVersion: number,
    amount: number,
    reason: string
  ): Promise<ServiceResult<{ coins: number; version: number }>> {
    if (amount <= 0) {
      return { success: false, error: 'Amount must be positive' }
    }

    try {
      const supabase = getServiceClient()

      // V2: Get current rewards from reward_balance and verify version
      const { data: current, error: fetchError } = await supabase
        .from('reward_balance')
        .select('coins, version')
        .eq('user_id', userId)
        .single()

      if (fetchError) throw fetchError

      // Check version
      if (current.version !== expectedVersion) {
        return {
          success: false,
          error: 'Data has changed. Please refresh and try again.',
          errorCode: 'VERSION_MISMATCH',
        }
      }

      // Check sufficient balance
      if (current.coins < amount) {
        return {
          success: false,
          error: 'Insufficient coins',
          errorCode: 'INSUFFICIENT_BALANCE',
        }
      }

      // V2: Update reward_balance with version check
      const { data, error } = await supabase
        .from('reward_balance')
        .update({
          coins: current.coins - amount,
          version: current.version + 1,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('version', expectedVersion)
        .select('coins, version')
        .single()

      if (error) throw error

      if (!data) {
        return {
          success: false,
          error: 'Data has changed. Please refresh and try again.',
          errorCode: 'VERSION_MISMATCH',
        }
      }

      // Log the transaction
      await this.logCoinTransaction(userId, -amount, 'spend', reason)

      return { success: true, data: { coins: data.coins, version: data.version } }
    } catch (error) {
      console.error('Error spending coins:', error)
      return { success: false, error: 'Failed to spend coins' }
    }
  },

  /**
   * Log coin transaction for audit
   */
  async logCoinTransaction(
    userId: string,
    amount: number,
    type: 'add' | 'spend',
    reason: string
  ): Promise<void> {
    try {
      const supabase = getServiceClient()
      await supabase.from('coin_transactions').insert({
        user_id: userId,
        amount,
        type,
        reason,
      })
    } catch (error) {
      // Log but don't fail the main operation
      console.error('Error logging coin transaction:', error)
    }
  },

  // ============================================
  // XP OPERATIONS
  // ============================================

  /**
   * Add XP and handle level ups
   * V2: Uses reward_balance table
   */
  async addXP(
    userId: string,
    expectedVersion: number,
    amount: number
  ): Promise<ServiceResult<{ xp: number; level: number; version: number; leveledUp: boolean; newLevel?: number }>> {
    if (amount <= 0) {
      return { success: false, error: 'Amount must be positive' }
    }

    try {
      const supabase = getServiceClient()

      // V2: Get current rewards from reward_balance
      const { data: current, error: fetchError } = await supabase
        .from('reward_balance')
        .select('xp, level, version')
        .eq('user_id', userId)
        .single()

      if (fetchError) throw fetchError

      // Check version
      if (current.version !== expectedVersion) {
        return {
          success: false,
          error: 'Data has changed. Please refresh and try again.',
          errorCode: 'VERSION_MISMATCH',
        }
      }

      const newTotalXp = current.xp + amount
      const levelInfo = calculateLevelFromXP(newTotalXp)
      const leveledUp = levelInfo.level > current.level

      // V2: Update reward_balance
      const { data, error } = await supabase
        .from('reward_balance')
        .update({
          xp: newTotalXp,
          level: levelInfo.level,
          version: current.version + 1,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('version', expectedVersion)
        .select('xp, level, version')
        .single()

      if (error) throw error

      if (!data) {
        return {
          success: false,
          error: 'Data has changed. Please refresh and try again.',
          errorCode: 'VERSION_MISMATCH',
        }
      }

      return {
        success: true,
        data: {
          xp: data.xp,
          level: data.level,
          version: data.version,
          leveledUp,
          newLevel: leveledUp ? data.level : undefined,
        },
      }
    } catch (error) {
      console.error('Error adding XP:', error)
      return { success: false, error: 'Failed to add XP' }
    }
  },

  // ============================================
  // STREAK OPERATIONS
  // ============================================

  /**
   * Update streak
   * V2: Uses reward_balance table
   */
  async updateStreak(
    userId: string,
    expectedVersion: number,
    currentStreak: number,
    longestStreak?: number
  ): Promise<ServiceResult<{ current_streak: number; longest_streak: number; version: number }>> {
    try {
      const supabase = getServiceClient()

      // V2: Get current rewards from reward_balance
      const { data: current, error: fetchError } = await supabase
        .from('reward_balance')
        .select('current_streak, longest_streak, version')
        .eq('user_id', userId)
        .single()

      if (fetchError) throw fetchError

      // Check version
      if (current.version !== expectedVersion) {
        return {
          success: false,
          error: 'Data has changed. Please refresh and try again.',
          errorCode: 'VERSION_MISMATCH',
        }
      }

      const newLongestStreak = Math.max(
        longestStreak ?? currentStreak,
        current.longest_streak,
        currentStreak
      )

      // V2: Update reward_balance
      const { data, error } = await supabase
        .from('reward_balance')
        .update({
          current_streak: currentStreak,
          longest_streak: newLongestStreak,
          version: current.version + 1,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('version', expectedVersion)
        .select('current_streak, longest_streak, version')
        .single()

      if (error) throw error

      if (!data) {
        return {
          success: false,
          error: 'Data has changed. Please refresh and try again.',
          errorCode: 'VERSION_MISMATCH',
        }
      }

      return {
        success: true,
        data: {
          current_streak: data.current_streak,
          longest_streak: data.longest_streak,
          version: data.version,
        },
      }
    } catch (error) {
      console.error('Error updating streak:', error)
      return { success: false, error: 'Failed to update streak' }
    }
  },

  /**
   * Increment perfect days
   * V2: Uses reward_balance table
   */
  async incrementPerfectDays(
    userId: string,
    expectedVersion: number
  ): Promise<ServiceResult<{ perfect_days: number; version: number }>> {
    try {
      const supabase = getServiceClient()

      // V2: Get from reward_balance
      const { data: current, error: fetchError } = await supabase
        .from('reward_balance')
        .select('perfect_days, version')
        .eq('user_id', userId)
        .single()

      if (fetchError) throw fetchError

      if (current.version !== expectedVersion) {
        return {
          success: false,
          error: 'Data has changed. Please refresh and try again.',
          errorCode: 'VERSION_MISMATCH',
        }
      }

      // V2: Update reward_balance
      const { data, error } = await supabase
        .from('reward_balance')
        .update({
          perfect_days: current.perfect_days + 1,
          version: current.version + 1,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('version', expectedVersion)
        .select('perfect_days, version')
        .single()

      if (error) throw error

      if (!data) {
        return {
          success: false,
          error: 'Data has changed. Please refresh and try again.',
          errorCode: 'VERSION_MISMATCH',
        }
      }

      return { success: true, data }
    } catch (error) {
      console.error('Error incrementing perfect days:', error)
      return { success: false, error: 'Failed to increment perfect days' }
    }
  },

  // ============================================
  // ACHIEVEMENT OPERATIONS (V2: replaces Badge operations)
  // ============================================

  /**
   * Get all available achievements
   * V2: Uses achievement_definition table
   */
  async getAllBadges(): Promise<ServiceResult<Achievement[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('achievement_definition')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })

      if (error) throw error

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error fetching achievements:', error)
      return { success: false, error: 'Failed to fetch achievements' }
    }
  },

  /**
   * Get user's earned achievements
   * V2: Uses user_achievement table
   */
  async getUserBadges(userId: string): Promise<ServiceResult<UserAchievement[]>> {
    try {
      const data = await fetchUserAchievements(userId)

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error fetching user achievements:', error)
      return { success: false, error: 'Failed to fetch achievements' }
    }
  },

  /**
   * Award an achievement to user
   * V2: Uses award_achievement RPC function
   */
  async awardBadge(userId: string, achievementKey: string): Promise<ServiceResult<UserAchievement>> {
    try {
      const supabase = getServiceClient()

      // V2: Use award_achievement function
      const { data, error } = await supabase.rpc('award_achievement', {
        p_user_id: userId,
        p_achievement_key: achievementKey,
      })

      if (error) throw error

      const result = data?.[0]
      if (!result?.awarded) {
        if (result?.already_had) {
          return { success: false, error: 'Achievement already earned' }
        }
        return { success: false, error: 'Achievement not found' }
      }

      // Fetch the created achievement record
      const rows = await fetchUserAchievements(userId, achievementKey)
      const achievement = rows[0]

      return { success: true, data: achievement }
    } catch (error) {
      console.error('Error awarding achievement:', error)
      return { success: false, error: 'Failed to award achievement' }
    }
  },

  /**
   * Set primary badge - V2: Not applicable (achievements don't have primary)
   */
  async setPrimaryBadge(_userId: string, _userBadgeId: string): Promise<ServiceResult<void>> {
    return { success: true }
  },

  // ============================================
  // THEME/AVATAR OPERATIONS - V2: Uses user_setting/user_inventory
  // ============================================

  /**
   * Update current theme
   * V2: Theme stored in user_setting
   */
  async updateTheme(userId: string, theme: string): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      const { error } = await supabase
        .from('user_setting')
        .update({ theme, updated_at: new Date().toISOString() })
        .eq('user_id', userId)

      if (error) throw error

      return { success: true }
    } catch (error) {
      console.error('Error updating theme:', error)
      return { success: false, error: 'Failed to update theme' }
    }
  },

  /**
   * Update current avatar
   * V2: Avatar stored in user_profile.avatar_config
   */
  async updateAvatar(userId: string, avatar: string): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      const { error } = await supabase
        .from('user_profile')
        .update({ 
          avatar_config: { style: avatar },
          updated_at: new Date().toISOString() 
        })
        .eq('user_id', userId)

      if (error) throw error

      return { success: true }
    } catch (error) {
      console.error('Error updating avatar:', error)
      return { success: false, error: 'Failed to update avatar' }
    }
  },

  /**
   * Unlock a theme (purchase with coins)
   * V2: Uses shop_transaction and user_inventory
   */
  async unlockTheme(
    _userId: string,
    _expectedVersion: number,
    _theme: string,
    _cost: number
  ): Promise<ServiceResult<{ unlocked_themes: string[]; coins: number }>> {
    // V2: Themes are unlocked via shop service
    return { success: false, error: 'Use shop service to unlock themes' }
  },

  // ============================================
  // UTILITY METHODS
  // ============================================

  /**
   * Get level progress info - uses shared level calculator
   */
  getLevelProgress,
}
