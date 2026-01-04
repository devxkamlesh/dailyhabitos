/**
 * Plan Service
 * Following PLANS_COMPARISON.md specifications
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - user_plans → user_subscription + subscription_plan
 * - plan_limits → subscription_plan (limits embedded or separate table)
 * - habits → habit
 * - focus_sessions → focus_session
 * - friends → friendship
 * 
 * Handles plan limits, feature gating, and usage tracking
 */

import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

// Helper: Local date formatting (not UTC)
function getLocalDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// ============================================
// TYPES
// ============================================

export type PlanType = 'free' | 'pro' | 'premium'

export interface PlanLimits {
  plan_type: PlanType
  max_habits: number
  max_categories: number
  max_tags_per_habit: number
  max_focus_sessions_daily: number
  focus_session_max_minutes: number
  max_streak_freezes_monthly: number
  has_streak_recovery: boolean
  max_friends: number
  max_reminders_per_habit: number
  history_retention_days: number
  max_journal_entries_monthly: number
  xp_multiplier: number
  coin_multiplier: number
  daily_bonus_xp: number
  focus_coins_bonus: number
  has_ads: boolean
  has_analytics_weekly: boolean
  has_analytics_monthly: boolean
  has_analytics_yearly: boolean
  has_focus_habits: boolean
  has_custom_themes: boolean
  has_custom_icons: boolean
  has_habit_notes: boolean
  has_habit_archive: boolean
  has_export_csv: boolean
  has_export_json: boolean
  has_public_profile: boolean
  has_leaderboard_participate: boolean
  has_email_support: boolean
  has_priority_support: boolean
  shop_discount_percent: number
  level_cap: number
}

export interface UserPlan {
  plan: PlanType
  status: 'active' | 'cancelled' | 'expired' | 'trial'
  expires_at: string | null
  is_trial: boolean
  limits: PlanLimits
}

export interface MonthlyUsage {
  focus_sessions_count: number
  streak_freezes_used: number
  journal_entries_created: number
}

export interface LimitCheckResult {
  allowed: boolean
  limit: number
  current: number
  plan: PlanType
  upgrade_required?: boolean
}

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
}

// ============================================
// PLAN PRICING (from PLANS_COMPARISON.md)
// ============================================

export const PLAN_PRICING = {
  free: { monthly: 0, yearly: 0, currency: 'INR' },
  pro: { monthly: 49, yearly: 399, currency: 'INR', savings: '32%' },
  premium: { monthly: 89, yearly: 719, currency: 'INR', savings: '33%' },
} as const

// Default plan limits (fallback when DB not available)
const DEFAULT_PLAN_LIMITS: Record<PlanType, PlanLimits> = {
  free: {
    plan_type: 'free',
    max_habits: -1, // Unlimited
    max_categories: -1, // Unlimited
    max_tags_per_habit: -1, // Unlimited
    max_focus_sessions_daily: -1, // Unlimited
    focus_session_max_minutes: 180, // 3 hours
    max_streak_freezes_monthly: 0, // Removed
    has_streak_recovery: false, // Removed
    max_friends: -1, // Unlimited
    max_reminders_per_habit: -1, // Unlimited
    history_retention_days: -1, // Forever
    max_journal_entries_monthly: -1, // Unlimited
    xp_multiplier: 1.0,
    coin_multiplier: 1.0,
    daily_bonus_xp: 0,
    focus_coins_bonus: 0,
    has_ads: true, // Free has ads
    has_analytics_weekly: false, // Pro+ only
    has_analytics_monthly: false, // Pro+ only
    has_analytics_yearly: false, // Pro+ only
    has_focus_habits: true,
    has_custom_themes: false, // Removed feature
    has_custom_icons: false, // Pro+ only
    has_habit_notes: true,
    has_habit_archive: true,
    has_export_csv: false, // Pro+ only
    has_export_json: false, // Premium only
    has_public_profile: true,
    has_leaderboard_participate: true,
    has_email_support: false,
    has_priority_support: false,
    shop_discount_percent: 0,
    level_cap: -1, // Unlimited
  },
  pro: {
    plan_type: 'pro',
    max_habits: -1,
    max_categories: -1,
    max_tags_per_habit: -1,
    max_focus_sessions_daily: -1,
    focus_session_max_minutes: 180,
    max_streak_freezes_monthly: 0, // Removed
    has_streak_recovery: false, // Removed
    max_friends: -1,
    max_reminders_per_habit: -1,
    history_retention_days: -1,
    max_journal_entries_monthly: -1,
    xp_multiplier: 1.2,
    coin_multiplier: 1.2,
    daily_bonus_xp: 50,
    focus_coins_bonus: 3,
    has_ads: false, // No ads
    has_analytics_weekly: true,
    has_analytics_monthly: true,
    has_analytics_yearly: true,
    has_focus_habits: true,
    has_custom_themes: false, // Removed feature
    has_custom_icons: true, // Pro has custom icons
    has_habit_notes: true,
    has_habit_archive: true,
    has_export_csv: true, // Pro has CSV export
    has_export_json: false, // Premium only
    has_public_profile: true,
    has_leaderboard_participate: true,
    has_email_support: true,
    has_priority_support: false,
    shop_discount_percent: 15,
    level_cap: -1,
  },
  premium: {
    plan_type: 'premium',
    max_habits: -1,
    max_categories: -1,
    max_tags_per_habit: -1,
    max_focus_sessions_daily: -1,
    focus_session_max_minutes: 180,
    max_streak_freezes_monthly: 0, // Removed
    has_streak_recovery: false, // Removed
    max_friends: -1,
    max_reminders_per_habit: -1,
    history_retention_days: -1,
    max_journal_entries_monthly: -1,
    xp_multiplier: 1.5,
    coin_multiplier: 1.5,
    daily_bonus_xp: 100,
    focus_coins_bonus: 5,
    has_ads: false,
    has_analytics_weekly: true,
    has_analytics_monthly: true,
    has_analytics_yearly: true,
    has_focus_habits: true,
    has_custom_themes: false, // Removed feature
    has_custom_icons: true,
    has_habit_notes: true,
    has_habit_archive: true,
    has_export_csv: true,
    has_export_json: true, // Premium has JSON export
    has_public_profile: true,
    has_leaderboard_participate: true,
    has_email_support: true,
    has_priority_support: true,
    shop_discount_percent: 25,
    level_cap: -1,
  },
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
// PLAN SERVICE
// ============================================

export const planService = {
  /**
   * Get user's plan with all limits
   * V2: Uses user_subscription and subscription_plan tables
   */
  async getUserPlan(userId: string): Promise<ServiceResult<UserPlan>> {
    try {
      const supabase = getServiceClient()
      
      // V2: Get subscription from user_subscription table
      // Order by updated_at DESC to get the most recently updated subscription
      const { data: subscription, error: subError } = await supabase
        .from('user_subscription')
        .select('plan_key, status, expires_at, updated_at')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .single()

      if (subError && subError.code !== 'PGRST116') {
        console.error('Error fetching subscription:', subError)
        return this.getDefaultFreePlan()
      }

      // If no subscription found, return free plan
      if (!subscription) {
        return this.getDefaultFreePlan()
      }

      // If subscription is not active, return free plan
      if (subscription.status !== 'active') {
        return this.getDefaultFreePlan()
      }

      const planType = (subscription.plan_key || 'free') as PlanType
      
      // Try to get limits from plan_limits table (may not exist in v2)
      let planLimits = DEFAULT_PLAN_LIMITS[planType]
      try {
        const { data: limits } = await supabase
          .from('plan_limits')
          .select('*')
          .eq('plan_type', planType)
          .single()

        if (limits) {
          planLimits = limits as PlanLimits
        }
      } catch {
        // Use default limits
      }

      return {
        success: true,
        data: {
          plan: planType,
          status: subscription.status as 'active' | 'cancelled' | 'expired' | 'trial',
          expires_at: subscription.expires_at || null,
          is_trial: false,
          limits: planLimits,
        }
      }
    } catch (error) {
      console.error('Error getting user plan:', error)
      return this.getDefaultFreePlan()
    }
  },

  /**
   * Get default free plan (when tables don't exist yet)
   */
  getDefaultFreePlan(): ServiceResult<UserPlan> {
    return {
      success: true,
      data: {
        plan: 'free',
        status: 'active',
        expires_at: null,
        is_trial: false,
        limits: DEFAULT_PLAN_LIMITS.free,
      }
    }
  },

  /**
   * Get free plan limits (fallback)
   */
  async getFreePlanLimits(): Promise<ServiceResult<UserPlan>> {
    try {
      const supabase = getServiceClient()
      
      const { data, error } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('plan_type', 'free')
        .single()

      if (error) throw error

      return {
        success: true,
        data: {
          plan: 'free',
          status: 'active',
          expires_at: null,
          is_trial: false,
          limits: data as PlanLimits,
        }
      }
    } catch (error) {
      console.error('Error getting free plan limits:', error)
      return { success: false, error: 'Failed to get plan limits' }
    }
  },

  /**
   * Check if user can create more habits
   * V2: Uses habit table
   */
  async checkHabitLimit(userId: string): Promise<ServiceResult<LimitCheckResult>> {
    try {
      const supabase = getServiceClient()
      
      // V2: Count current habits from habit table
      const { count } = await supabase
        .from('habit')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_active', true)
        .eq('is_deleted', false)

      // Try RPC first, fallback to manual check
      try {
        const { data, error } = await supabase.rpc('check_plan_limit', {
          p_user_id: userId,
          p_limit_type: 'max_habits',
          p_current_count: count || 0
        })

        if (!error && data) {
          return { success: true, data: data as LimitCheckResult }
        }
      } catch {
        // RPC may not exist
      }

      // Fallback: Manual check
      const planResult = await this.getUserPlan(userId)
      const limit = planResult.data?.limits.max_habits || 5
      const allowed = limit === -1 || (count || 0) < limit

      return {
        success: true,
        data: {
          allowed,
          limit,
          current: count || 0,
          plan: planResult.data?.plan || 'free',
          upgrade_required: !allowed,
        }
      }
    } catch (error) {
      console.error('Error checking habit limit:', error)
      return { success: false, error: 'Failed to check limit' }
    }
  },

  /**
   * Check if user can use focus session today
   * V2: Uses focus_session table
   */
  async checkFocusSessionLimit(userId: string): Promise<ServiceResult<LimitCheckResult>> {
    try {
      const supabase = getServiceClient()
      
      // V2: Get today's focus session count from focus_session table
      const today = getLocalDateString()
      const { count } = await supabase
        .from('focus_session')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('started_at', `${today}T00:00:00`)

      // Try RPC first, fallback to manual check
      try {
        const { data, error } = await supabase.rpc('check_plan_limit', {
          p_user_id: userId,
          p_limit_type: 'max_focus_sessions_daily',
          p_current_count: count || 0
        })

        if (!error && data) {
          return { success: true, data: data as LimitCheckResult }
        }
      } catch {
        // RPC may not exist
      }

      // Fallback: Manual check
      const planResult = await this.getUserPlan(userId)
      const limit = planResult.data?.limits.max_focus_sessions_daily || 3
      const allowed = limit === -1 || (count || 0) < limit

      return {
        success: true,
        data: {
          allowed,
          limit,
          current: count || 0,
          plan: planResult.data?.plan || 'free',
          upgrade_required: !allowed,
        }
      }
    } catch (error) {
      console.error('Error checking focus limit:', error)
      return { success: false, error: 'Failed to check limit' }
    }
  },

  /**
   * Check if user can use streak freeze this month
   * V2: Uses streak_freeze table with freeze_date
   */
  async checkStreakFreezeLimit(userId: string): Promise<ServiceResult<LimitCheckResult>> {
    try {
      const supabase = getServiceClient()
      
      // V2: Get monthly streak freeze usage by freeze_date
      const now = new Date()
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      const monthStartStr = getLocalDateString(monthStart)
      
      const { count } = await supabase
        .from('streak_freeze')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('freeze_date', monthStartStr)

      // Fallback: Manual check
      const planResult = await this.getUserPlan(userId)
      const limit = planResult.data?.limits.max_streak_freezes_monthly || 0
      const allowed = limit === -1 || (count || 0) < limit

      return {
        success: true,
        data: {
          allowed,
          limit,
          current: count || 0,
          plan: planResult.data?.plan || 'free',
          upgrade_required: !allowed,
        }
      }
    } catch (error) {
      console.error('Error checking streak freeze limit:', error)
      return { success: false, error: 'Failed to check limit' }
    }
  },

  /**
   * Check if user can add more friends
   * V2: Uses friendship table
   */
  async checkFriendsLimit(userId: string): Promise<ServiceResult<LimitCheckResult>> {
    try {
      const supabase = getServiceClient()
      
      // V2: Count friends from friendship table
      const { count } = await supabase
        .from('friendship')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'accepted')

      // Fallback: Manual check
      const planResult = await this.getUserPlan(userId)
      const limit = planResult.data?.limits.max_friends || 5
      const allowed = limit === -1 || (count || 0) < limit

      return {
        success: true,
        data: {
          allowed,
          limit,
          current: count || 0,
          plan: planResult.data?.plan || 'free',
          upgrade_required: !allowed,
        }
      }
    } catch (error) {
      console.error('Error checking friends limit:', error)
      return { success: false, error: 'Failed to check limit' }
    }
  },

  /**
   * Check if user can create journal entry this month
   * V2: Uses journal_entry table
   */
  async checkJournalLimit(userId: string): Promise<ServiceResult<LimitCheckResult>> {
    try {
      const supabase = getServiceClient()
      
      // V2: Get monthly journal entry count
      const now = new Date()
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      const monthStartStr = getLocalDateString(monthStart)
      
      const { count } = await supabase
        .from('journal_entry')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('entry_date', monthStartStr)

      // Fallback: Manual check
      const planResult = await this.getUserPlan(userId)
      const limit = planResult.data?.limits.max_journal_entries_monthly || 0
      const allowed = limit === -1 || (count || 0) < limit

      return {
        success: true,
        data: {
          allowed,
          limit,
          current: count || 0,
          plan: planResult.data?.plan || 'free',
          upgrade_required: !allowed,
        }
      }
    } catch (error) {
      console.error('Error checking journal limit:', error)
      return { success: false, error: 'Failed to check limit' }
    }
  },

  /**
   * Check if user has access to a feature
   */
  async hasFeature(userId: string, feature: keyof PlanLimits): Promise<boolean> {
    try {
      const planResult = await this.getUserPlan(userId)
      if (!planResult.success || !planResult.data) return false

      const value = planResult.data.limits[feature]
      
      // Boolean features
      if (typeof value === 'boolean') return value
      
      // Numeric features (-1 = unlimited, 0 = disabled)
      if (typeof value === 'number') return value !== 0
      
      return false
    } catch {
      return false
    }
  },

  /**
   * Get XP multiplier for user's plan
   */
  async getXpMultiplier(userId: string): Promise<number> {
    try {
      const planResult = await this.getUserPlan(userId)
      if (!planResult.success || !planResult.data) return 1.0
      return planResult.data.limits.xp_multiplier
    } catch {
      return 1.0
    }
  },

  /**
   * Get coin multiplier for user's plan
   */
  async getCoinMultiplier(userId: string): Promise<number> {
    try {
      const planResult = await this.getUserPlan(userId)
      if (!planResult.success || !planResult.data) return 1.0
      return planResult.data.limits.coin_multiplier
    } catch {
      return 1.0
    }
  },

  /**
   * Get shop discount for user's plan
   */
  async getShopDiscount(userId: string): Promise<number> {
    try {
      const planResult = await this.getUserPlan(userId)
      if (!planResult.success || !planResult.data) return 0
      return planResult.data.limits.shop_discount_percent
    } catch {
      return 0
    }
  },

  /**
   * Increment monthly usage counter
   */
  async incrementUsage(userId: string, field: 'focus_sessions_count' | 'streak_freezes_used' | 'journal_entries_created'): Promise<ServiceResult<number>> {
    try {
      const supabase = getServiceClient()
      
      const { data, error } = await supabase.rpc('increment_monthly_usage', {
        p_user_id: userId,
        p_field: field,
        p_amount: 1
      })

      if (error) throw error

      return { success: true, data: data as number }
    } catch (error) {
      console.error('Error incrementing usage:', error)
      return { success: false, error: 'Failed to update usage' }
    }
  },

  /**
   * Get monthly usage for user
   * V2: Calculate from actual tables instead of RPC
   */
  async getMonthlyUsage(userId: string): Promise<ServiceResult<MonthlyUsage>> {
    try {
      const supabase = getServiceClient()
      const now = new Date()
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      const monthStartStr = getLocalDateString(monthStart)
      const today = getLocalDateString()

      // Get focus sessions count this month
      const { count: focusCount } = await supabase
        .from('focus_session')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('started_at', `${monthStartStr}T00:00:00`)

      // Get streak freezes used this month (V2: uses freeze_date)
      const { count: freezeCount } = await supabase
        .from('streak_freeze')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('freeze_date', monthStartStr)

      // Get journal entries this month
      const { count: journalCount } = await supabase
        .from('journal_entry')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('entry_date', monthStartStr)

      return {
        success: true,
        data: {
          focus_sessions_count: focusCount || 0,
          streak_freezes_used: freezeCount || 0,
          journal_entries_created: journalCount || 0,
        }
      }
    } catch (error) {
      console.error('Error getting monthly usage:', error)
      // Return zeros on error instead of failing
      return {
        success: true,
        data: {
          focus_sessions_count: 0,
          streak_freezes_used: 0,
          journal_entries_created: 0,
        }
      }
    }
  },

  /**
   * Check if user should see ads
   */
  async shouldShowAds(userId: string): Promise<boolean> {
    return this.hasFeature(userId, 'has_ads')
  },

  /**
   * Get all plan limits for comparison
   */
  async getAllPlanLimits(): Promise<ServiceResult<PlanLimits[]>> {
    try {
      const supabase = getServiceClient()
      
      const { data, error } = await supabase
        .from('plan_limits')
        .select('*')
        .order('plan_type')

      if (error) throw error

      return { success: true, data: data as PlanLimits[] }
    } catch (error) {
      console.error('Error getting all plan limits:', error)
      return { success: false, error: 'Failed to get plan limits' }
    }
  },

  /**
   * Get upgrade recommendation based on current usage
   */
  getUpgradeRecommendation(currentPlan: PlanType): PlanType | null {
    if (currentPlan === 'free') return 'pro'
    if (currentPlan === 'pro') return 'premium'
    return null
  },
}
