/**
 * useBilling Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 API/Data Fetching Layer
 *
 * Provides billing state management for plan info, upgrades, and payments
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

type PlanType = 'free' | 'pro' | 'premium'
type PlanStatus = 'active' | 'cancelled' | 'expired' | 'trial'

interface PlanLimits {
  habits: number | 'unlimited'
  projects: number | 'unlimited'
  analytics: 'basic' | 'advanced' | 'full'
  export: 'none' | 'csv' | 'all'
  support: 'community' | 'email' | 'priority'
  ads: boolean
  customThemes: boolean
  apiAccess: boolean
}

interface PlanInfo {
  plan: PlanType
  status: PlanStatus
  startedAt: string
  expiresAt: string | null
  limits: PlanLimits
}

interface Order {
  id: string
  orderId: string
  amount: number
  currency: string
  status: string
  plan: string
  durationMonths: number
  createdAt: string
}

interface UseBillingReturn {
  plan: PlanInfo | null
  orders: Order[]
  loading: boolean
  error: string | null
  isPro: boolean
  isPremium: boolean
  isFree: boolean
  canAccessFeature: (feature: string) => boolean
  refetch: () => Promise<void>
  createOrder: (
    plan: 'pro' | 'premium',
    durationMonths: 1 | 3 | 6 | 12
  ) => Promise<{ orderId: string; amount: number; currency: string } | null>
  verifyPayment: (
    orderId: string,
    paymentId: string,
    signature: string
  ) => Promise<boolean>
  cancelSubscription: () => Promise<boolean>
}

// Feature to minimum plan mapping
const FEATURE_PLANS: Record<string, PlanType[]> = {
  'habits.unlimited': ['premium'],
  'projects.unlimited': ['premium'],
  'analytics.advanced': ['pro', 'premium'],
  'analytics.full': ['premium'],
  'export.csv': ['pro', 'premium'],
  'export.all': ['premium'],
  'themes.custom': ['pro', 'premium'],
  'api.access': ['premium'],
  'ads.skip': ['pro', 'premium'],
}

export function useBilling(): UseBillingReturn {
  const [plan, setPlan] = useState<PlanInfo | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPlan = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const [planResult, ordersResult] = await Promise.all([
        api.billing.getPlan(),
        api.billing.getOrders(),
      ])

      if (planResult.success && planResult.data) {
        setPlan(planResult.data)
      } else {
        setError(planResult.error || 'Failed to fetch plan')
      }

      if (ordersResult.success && ordersResult.data) {
        setOrders(ordersResult.data)
      }
    } catch (err) {
      setError('Failed to fetch billing info')
      console.error('Error fetching billing:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPlan()
  }, [fetchPlan])

  const isPro = plan?.plan === 'pro' || plan?.plan === 'premium'
  const isPremium = plan?.plan === 'premium'
  const isFree = plan?.plan === 'free'

  const canAccessFeature = useCallback(
    (feature: string): boolean => {
      if (!plan) return false

      const allowedPlans = FEATURE_PLANS[feature]
      if (!allowedPlans) return true // Unknown feature = allow by default

      return allowedPlans.includes(plan.plan)
    },
    [plan]
  )

  const createOrder = useCallback(
    async (
      targetPlan: 'pro' | 'premium',
      durationMonths: 1 | 3 | 6 | 12
    ): Promise<{ orderId: string; amount: number; currency: string } | null> => {
      const result = await api.billing.createOrder(targetPlan, durationMonths)

      if (result.success && result.data) {
        return {
          orderId: result.data.orderId,
          amount: result.data.amount,
          currency: result.data.currency,
        }
      }

      setError(result.error || 'Failed to create order')
      return null
    },
    []
  )

  const verifyPayment = useCallback(
    async (orderId: string, paymentId: string, signature: string): Promise<boolean> => {
      const result = await api.billing.verifyPayment(orderId, paymentId, signature)

      if (result.success) {
        // Refetch plan to get updated info
        await fetchPlan()
        return true
      }

      setError(result.error || 'Failed to verify payment')
      return false
    },
    [fetchPlan]
  )

  const cancelSubscription = useCallback(async (): Promise<boolean> => {
    const result = await api.billing.cancelSubscription()

    if (result.success) {
      // Refetch plan to get updated info
      await fetchPlan()
      return true
    }

    setError(result.error || 'Failed to cancel subscription')
    return false
  }, [fetchPlan])

  return {
    plan,
    orders,
    loading,
    error,
    isPro,
    isPremium,
    isFree,
    canAccessFeature,
    refetch: fetchPlan,
    createOrder,
    verifyPayment,
    cancelSubscription,
  }
}
