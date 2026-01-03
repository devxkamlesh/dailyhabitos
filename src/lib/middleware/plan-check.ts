/**
 * Plan Check Middleware (V2 Schema)
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 3 Backend API Layers
 */

import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

function getLocalDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export type PlanType = 'free' | 'pro' | 'premium'

export interface PlanLimits {
  maxHabits: number
  maxCategories: number
  maxTagsPerHabit: number
  maxFocusSessionsDaily: number
  maxFriends: number
  maxRemindersPerHabit: number
  maxJournalEntriesMonthly: number
  historyRetentionDays: number
  xpMultiplier: number
  coinMultiplier: number
  dailyBonusXp: number
  focusCoinsBonus: number
  hasAds: boolean
  hasAnalyticsWeekly: boolean
  hasAnalyticsMonthly: boolean
  hasAnalyticsYearly: boolean
  hasCustomIcons: boolean
  hasExportCsv: boolean
  hasExportJson: boolean
  hasEmailSupport: boolean
  hasPrioritySupport: boolean
  shopDiscountPercent: number
}

export interface PlanCheckResult {
  allowed: boolean
  currentCount?: number
  limit?: number
  planType: PlanType
  upgradeRequired?: 'pro' | 'premium'
  message?: string
}

// Updated January 2026 - All core features unlimited
const PLAN_LIMITS: Record<PlanType, PlanLimits> = {
  free: {
    maxHabits: -1, // Unlimited
    maxCategories: -1, // Unlimited
    maxTagsPerHabit: -1, // Unlimited
    maxFocusSessionsDaily: -1, // Unlimited
    maxFriends: -1, // Unlimited
    maxRemindersPerHabit: -1, // Unlimited
    maxJournalEntriesMonthly: -1, // Unlimited
    historyRetentionDays: -1, // Forever
    xpMultiplier: 1.0,
    coinMultiplier: 1.0,
    dailyBonusXp: 0,
    focusCoinsBonus: 0,
    hasAds: true,
    hasAnalyticsWeekly: false,
    hasAnalyticsMonthly: false,
    hasAnalyticsYearly: false,
    hasCustomIcons: false,
    hasExportCsv: false,
    hasExportJson: false,
    hasEmailSupport: false,
    hasPrioritySupport: false,
    shopDiscountPercent: 0,
  },
  pro: {
    maxHabits: -1,
    maxCategories: -1,
    maxTagsPerHabit: -1,
    maxFocusSessionsDaily: -1,
    maxFriends: -1,
    maxRemindersPerHabit: -1,
    maxJournalEntriesMonthly: -1,
    historyRetentionDays: -1,
    xpMultiplier: 1.2,
    coinMultiplier: 1.2,
    dailyBonusXp: 50,
    focusCoinsBonus: 3,
    hasAds: false,
    hasAnalyticsWeekly: true,
    hasAnalyticsMonthly: true,
    hasAnalyticsYearly: true,
    hasCustomIcons: true,
    hasExportCsv: true,
    hasExportJson: false,
    hasEmailSupport: true,
    hasPrioritySupport: false,
    shopDiscountPercent: 15,
  },
  premium: {
    maxHabits: -1,
    maxCategories: -1,
    maxTagsPerHabit: -1,
    maxFocusSessionsDaily: -1,
    maxFriends: -1,
    maxRemindersPerHabit: -1,
    maxJournalEntriesMonthly: -1,
    historyRetentionDays: -1,
    xpMultiplier: 1.5,
    coinMultiplier: 1.5,
    dailyBonusXp: 100,
    focusCoinsBonus: 5,
    hasAds: false,
    hasAnalyticsWeekly: true,
    hasAnalyticsMonthly: true,
    hasAnalyticsYearly: true,
    hasCustomIcons: true,
    hasExportCsv: true,
    hasExportJson: true,
    hasEmailSupport: true,
    hasPrioritySupport: true,
    shopDiscountPercent: 25,
  },
}

function getServiceClient() {
  return createClient(
    env.SUPABASE_URL,
    env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export function getPlanLimits(planType: PlanType): PlanLimits {
  return PLAN_LIMITS[planType] || PLAN_LIMITS.free
}

export async function getUserPlan(userId: string): Promise<{ planType: PlanType; limits: PlanLimits }> {
  try {
    const supabase = getServiceClient()

    // V2: Check user_subscription table - use plan_key and expires_at
    const { data: subscription } = await supabase
      .from('user_subscription')
      .select('plan_key, status, expires_at')
      .eq('user_id', userId)
      .eq('status', 'active')
      .single()

    let planType: PlanType = 'free'

    if (subscription) {
      // V2: expires_at (not ends_at), plan_key directly (not subscription_plan join)
      if (!subscription.expires_at || new Date(subscription.expires_at) > new Date()) {
        planType = (subscription.plan_key as PlanType) || 'free'
      }
    }

    return { planType, limits: getPlanLimits(planType) }
  } catch {
    return { planType: 'free', limits: PLAN_LIMITS.free }
  }
}

export async function checkPlanLimit(
  userId: string,
  feature: string,
  currentCount?: number
): Promise<PlanCheckResult> {
  const { planType, limits } = await getUserPlan(userId)
  const supabase = getServiceClient()

  const checks: Record<string, () => Promise<PlanCheckResult>> = {
    'habits.create': async () => {
      // V2: habit table
      const { count } = await supabase
        .from('habit')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_active', true)
        .eq('is_deleted', false)

      const habitCount = count ?? 0
      if (limits.maxHabits === -1) return { allowed: true, planType }

      return {
        allowed: habitCount < limits.maxHabits,
        currentCount: habitCount,
        limit: limits.maxHabits,
        planType,
        upgradeRequired: planType === 'free' ? 'pro' : 'premium',
        message: `You've reached the ${limits.maxHabits} habit limit`,
      }
    },

    'habits.tags': async () => {
      if (limits.maxTagsPerHabit === -1) return { allowed: true, planType }
      if (limits.maxTagsPerHabit === 0) {
        return {
          allowed: false,
          limit: 0,
          planType,
          upgradeRequired: 'pro',
          message: 'Tags are a Pro feature',
        }
      }
      return {
        allowed: (currentCount ?? 0) < limits.maxTagsPerHabit,
        currentCount,
        limit: limits.maxTagsPerHabit,
        planType,
      }
    },

    'focus.start': async () => {
      if (limits.maxFocusSessionsDaily === -1) return { allowed: true, planType }

      const today = getLocalDateString()
      // V2: focus_session table
      const { count } = await supabase
        .from('focus_session')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('started_at', `${today}T00:00:00`)

      const used = count ?? 0
      return {
        allowed: used < limits.maxFocusSessionsDaily,
        currentCount: used,
        limit: limits.maxFocusSessionsDaily,
        planType,
        upgradeRequired: 'pro',
        message: `You've used all ${limits.maxFocusSessionsDaily} focus sessions today`,
      }
    },

    'analytics.weekly': async () => ({
      allowed: limits.hasAnalyticsWeekly,
      planType,
      upgradeRequired: 'pro',
      message: 'Weekly analytics is a Pro feature',
    }),

    'analytics.monthly': async () => ({
      allowed: limits.hasAnalyticsMonthly,
      planType,
      upgradeRequired: 'pro',
      message: 'Monthly analytics is a Pro feature',
    }),

    'analytics.yearly': async () => ({
      allowed: limits.hasAnalyticsYearly,
      planType,
      upgradeRequired: 'premium',
      message: 'Yearly analytics is a Premium feature',
    }),

    'analytics.export.csv': async () => ({
      allowed: limits.hasExportCsv,
      planType,
      upgradeRequired: 'pro',
      message: 'CSV export is a Pro feature',
    }),

    'analytics.export.json': async () => ({
      allowed: limits.hasExportJson,
      planType,
      upgradeRequired: 'premium',
      message: 'JSON export is a Premium feature',
    }),

    'custom.icons': async () => ({
      allowed: limits.hasCustomIcons,
      planType,
      upgradeRequired: 'pro',
      message: 'Custom icons is a Pro feature',
    }),
  }

  const checker = checks[feature]
  if (!checker) return { allowed: true, planType }

  return checker()
}

export async function getPlanUsage(userId: string) {
  const { planType, limits } = await getUserPlan(userId)
  const supabase = getServiceClient()
  const today = getLocalDateString()

  // V2: habit table
  const { count: habitCount } = await supabase
    .from('habit')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_active', true)
    .eq('is_deleted', false)

  // V2: focus_session table
  const { count: focusCount } = await supabase
    .from('focus_session')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('started_at', `${today}T00:00:00`)

  return {
    plan: planType,
    usage: {
      habits: { used: habitCount ?? 0, limit: limits.maxHabits, unlimited: limits.maxHabits === -1 },
      focusSessions: { used: focusCount ?? 0, limit: limits.maxFocusSessionsDaily, unlimited: limits.maxFocusSessionsDaily === -1 },
    },
    features: {
      analyticsWeekly: limits.hasAnalyticsWeekly,
      analyticsMonthly: limits.hasAnalyticsMonthly,
      analyticsYearly: limits.hasAnalyticsYearly,
      customIcons: limits.hasCustomIcons,
      exportCsv: limits.hasExportCsv,
      exportJson: limits.hasExportJson,
      ads: limits.hasAds,
    },
    multipliers: {
      xp: limits.xpMultiplier,
      coins: limits.coinMultiplier,
      dailyBonusXp: limits.dailyBonusXp,
      shopDiscount: limits.shopDiscountPercent,
    },
  }
}
