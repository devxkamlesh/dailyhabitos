/**
 * usePlan Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - API/Data Fetching Layer
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

export type PlanType = 'free' | 'pro' | 'premium'

interface PlanLimits {
  max_habits: number
  max_focus_sessions_daily: number
  max_friends: number
  max_journal_entries_monthly: number
  xp_multiplier: number
  coin_multiplier: number
  daily_bonus_xp: number
  focus_coins_bonus: number
  has_ads: boolean
  has_analytics_weekly: boolean
  has_analytics_monthly: boolean
  has_analytics_yearly: boolean
  has_custom_icons: boolean
  has_export_csv: boolean
  has_export_json: boolean
  has_email_support: boolean
  has_priority_support: boolean
  shop_discount_percent: number
  level_cap: number
}

interface PlanUsage {
  focus_sessions_count: number
  journal_entries_created: number
}

interface UserPlan {
  plan: PlanType
  status: 'active' | 'cancelled' | 'expired' | 'trial'
  expires_at: string | null
  is_trial: boolean
  limits: PlanLimits
  usage: PlanUsage | null
  pricing: { monthly: number; yearly: number }
}

interface UsePlanReturn {
  plan: UserPlan | null
  loading: boolean
  error: string | null
  isPro: boolean
  isPremium: boolean
  isFree: boolean
  hasFeature: (feature: keyof PlanLimits) => boolean
  checkLimit: (type: 'habits' | 'focus' | 'friends' | 'journal') => Promise<{
    allowed: boolean
    limit: number
    current: number
    upgradeRequired?: boolean
  }>
  refetch: () => Promise<void>
}

export function usePlan(): UsePlanReturn {
  const [plan, setPlan] = useState<UserPlan | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPlan = useCallback(async () => {
    setLoading(true)
    setError(null)

    const response = await api.plans.getCurrent()

    if (response.success && response.data) {
      // Map API response to UserPlan type
      const data = response.data as Record<string, unknown>
      setPlan({
        plan: (data.plan as PlanType) || 'free',
        status: (data.status as UserPlan['status']) || 'active',
        expires_at: (data.expires_at as string | null) || null,
        is_trial: (data.is_trial as boolean) || false,
        limits: data.limits as PlanLimits,
        usage: data.usage as PlanUsage | null,
        pricing: (data.pricing as { monthly: number; yearly: number }) || { monthly: 0, yearly: 0 },
      })
    } else {
      setError(response.error || 'Failed to fetch plan')
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    fetchPlan()
  }, [fetchPlan])

  const isPro = plan?.plan === 'pro'
  const isPremium = plan?.plan === 'premium'
  const isFree = plan?.plan === 'free' || !plan

  const hasFeature = useCallback((feature: keyof PlanLimits): boolean => {
    if (!plan?.limits) return false
    const value = plan.limits[feature]
    if (typeof value === 'boolean') return value
    if (typeof value === 'number') return value !== 0
    return false
  }, [plan])

  const checkLimit = useCallback(async (type: 'habits' | 'focus' | 'friends' | 'journal') => {
    const response = await api.plans.checkLimit(type)
    if (response.success && response.data) {
      return {
        allowed: response.data.allowed,
        limit: response.data.limit,
        current: response.data.current,
        upgradeRequired: response.data.upgrade_required,
      }
    }
    return { allowed: true, limit: -1, current: 0 }
  }, [])

  return {
    plan,
    loading,
    error,
    isPro,
    isPremium,
    isFree,
    hasFeature,
    checkLimit,
    refetch: fetchPlan,
  }
}

// Plan feature descriptions for UI
export const PLAN_FEATURES = {
  free: {
    name: 'Free',
    price: '₹0',
    features: [
      'Unlimited habits',
      'Unlimited focus sessions',
      'Unlimited journal entries',
      'Unlimited friends',
      'Leaderboard access',
      'Forever history',
      'Community support',
    ],
    limitations: [
      'Contains ads',
      'No analytics page',
      'No custom icons',
      'No data export',
    ],
  },
  pro: {
    name: 'Pro',
    price: '₹49/mo',
    yearlyPrice: '₹399/yr',
    savings: '32%',
    features: [
      'Everything in Free',
      'Ad-free experience',
      'Analytics page',
      'Custom icons',
      'CSV export',
      '1.2x XP & coins',
      '50 bonus XP daily',
      '15% shop discount',
      'Email support',
    ],
  },
  premium: {
    name: 'Premium',
    price: '₹89/mo',
    yearlyPrice: '₹719/yr',
    savings: '33%',
    features: [
      'Everything in Pro',
      'JSON export',
      '1.5x XP & coins',
      '100 bonus XP daily',
      '25% shop discount',
      'Priority support',
    ],
  },
} as const
