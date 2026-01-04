/**
 * Billing Service
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 Business Logic Layer
 * Updated for Database v2 Schema
 *
 * V2 Table Mapping:
 * - user_plans → user_subscription
 * - orders → payment_order
 * - transactions → payment_transaction
 * - habits → habit
 *
 * Responsibilities:
 * - Plan management (free, pro, premium)
 * - Feature gating
 * - Usage metering
 * - Payment processing
 * - Subscription management
 *
 * This service is the SINGLE SOURCE OF TRUTH for all billing operations.
 * Frontend NEVER makes plan decisions - all enforcement is server-side.
 */

import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

// ============================================
// TYPES
// ============================================

export type PlanType = 'free' | 'pro' | 'premium'

export interface PlanLimits {
  habits: number | 'unlimited'
  focusSessions: number | 'unlimited'
  journalEntries: number | 'unlimited'
  friends: number | 'unlimited'
  analytics: boolean
  exportCsv: boolean
  exportJson: boolean
  support: 'community' | 'email' | 'priority'
  ads: boolean
  customIcons: boolean
  xpMultiplier: number
  coinMultiplier: number
}

export interface UserPlan {
  id: string
  user_id: string
  plan: PlanType
  status: 'active' | 'cancelled' | 'expired' | 'trial'
  started_at: string
  expires_at: string | null
  cancelled_at: string | null
  payment_provider: 'razorpay' | 'stripe' | null
  subscription_id: string | null
  created_at: string
  updated_at: string
}

export interface Order {
  id: string
  user_id: string
  order_id: string
  amount: number
  currency: string
  status: 'created' | 'paid' | 'failed' | 'refunded'
  plan: PlanType
  duration_months: number
  payment_provider: 'razorpay' | 'stripe'
  payment_id: string | null
  signature: string | null
  metadata: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

export interface Transaction {
  id: string
  user_id: string
  order_id: string | null
  type: 'subscription' | 'one_time' | 'refund' | 'coins'
  amount: number
  currency: string
  status: 'pending' | 'completed' | 'failed' | 'refunded'
  description: string
  created_at: string
}

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
  errorCode?: string
}

// ============================================
// PLAN CONFIGURATION
// ============================================

export const PLAN_LIMITS: Record<PlanType, PlanLimits> = {
  free: {
    habits: 'unlimited',
    focusSessions: 'unlimited',
    journalEntries: 'unlimited',
    friends: 'unlimited',
    analytics: false,
    exportCsv: false,
    exportJson: false,
    support: 'community',
    ads: true,
    customIcons: false,
    xpMultiplier: 1.0,
    coinMultiplier: 1.0,
  },
  pro: {
    habits: 'unlimited',
    focusSessions: 'unlimited',
    journalEntries: 'unlimited',
    friends: 'unlimited',
    analytics: true,
    exportCsv: true,
    exportJson: false,
    support: 'email',
    ads: false,
    customIcons: true,
    xpMultiplier: 1.2,
    coinMultiplier: 1.2,
  },
  premium: {
    habits: 'unlimited',
    focusSessions: 'unlimited',
    journalEntries: 'unlimited',
    friends: 'unlimited',
    analytics: true,
    exportCsv: true,
    exportJson: true,
    support: 'priority',
    ads: false,
    customIcons: true,
    xpMultiplier: 1.5,
    coinMultiplier: 1.5,
  },
}

export const PLAN_PRICES: Record<PlanType, { monthly: number; yearly: number; currency: string; savings: number }> = {
  free: { monthly: 0, yearly: 0, currency: 'INR', savings: 0 },
  pro: { monthly: 49, yearly: 399, currency: 'INR', savings: 32 },      // ₹49/mo, ₹399/yr (32% off)
  premium: { monthly: 89, yearly: 719, currency: 'INR', savings: 33 }, // ₹89/mo, ₹719/yr (33% off)
}

// Feature to plan mapping
const FEATURE_REQUIREMENTS: Record<string, PlanType[]> = {
  'habits.read': ['free', 'pro', 'premium'],
  'habits.create': ['free', 'pro', 'premium'],
  'habits.unlimited': ['free', 'pro', 'premium'],
  'focus.read': ['free', 'pro', 'premium'],
  'focus.create': ['free', 'pro', 'premium'],
  'focus.unlimited': ['free', 'pro', 'premium'],
  'journal.read': ['free', 'pro', 'premium'],
  'journal.create': ['free', 'pro', 'premium'],
  'journal.unlimited': ['free', 'pro', 'premium'],
  'friends.unlimited': ['free', 'pro', 'premium'],
  'leaderboard': ['free', 'pro', 'premium'],
  'analytics': ['pro', 'premium'],
  'export.csv': ['pro', 'premium'],
  'export.json': ['premium'],
  'icons.custom': ['pro', 'premium'],
  'support.email': ['pro', 'premium'],
  'support.priority': ['premium'],
  'ads.skip': ['pro', 'premium'],
}

// ============================================
// SUPABASE CLIENT
// ============================================

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// ============================================
// BILLING SERVICE
// ============================================

export const billingService = {
  // ============================================
  // PLAN OPERATIONS
  // ============================================

  /**
   * Get user's current plan
   * V2: Uses user_subscription table
   */
  async getUserPlan(userId: string): Promise<ServiceResult<UserPlan>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('user_subscription')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active')
        .single()

      if (error) {
        // If no plan exists, create free plan
        if (error.code === 'PGRST116') {
          return this.initializeFreePlan(userId)
        }
        // If table doesn't exist (PGRST205), return default free plan
        if (error.code === 'PGRST205') {
          return this.getDefaultFreePlan(userId)
        }
        throw error
      }

      // Check if plan has expired
      if (data.expires_at && new Date(data.expires_at) < new Date()) {
        // Downgrade to free
        return this.downgradeToPlan(userId, 'free')
      }

      // V2: Map plan_key to plan for backward compatibility
      return { 
        success: true, 
        data: {
          ...data,
          plan: data.plan_key as PlanType,
        }
      }
    } catch (error) {
      console.error('Error fetching user plan:', error)
      // Return default free plan on any error
      return this.getDefaultFreePlan(userId)
    }
  },

  /**
   * Get default free plan (when table doesn't exist)
   */
  getDefaultFreePlan(userId: string): ServiceResult<UserPlan> {
    return {
      success: true,
      data: {
        id: 'default',
        user_id: userId,
        plan: 'free',
        status: 'active',
        started_at: new Date().toISOString(),
        expires_at: null,
        cancelled_at: null,
        payment_provider: null,
        subscription_id: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
    }
  },

  /**
   * Initialize free plan for new user
   * V2: Uses user_subscription table with plan_key
   */
  async initializeFreePlan(userId: string): Promise<ServiceResult<UserPlan>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('user_subscription')
        .insert({
          user_id: userId,
          plan_key: 'free',
          status: 'active',
          started_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) throw error

      return { 
        success: true, 
        data: {
          ...data,
          plan: data.plan_key as PlanType,
        }
      }
    } catch (error) {
      console.error('Error initializing free plan:', error)
      return { success: false, error: 'Failed to initialize plan' }
    }
  },

  /**
   * Get plan limits for a user
   */
  async getPlanLimits(userId: string): Promise<ServiceResult<PlanLimits>> {
    const planResult = await this.getUserPlan(userId)
    if (!planResult.success || !planResult.data) {
      return { success: false, error: planResult.error }
    }

    const limits = PLAN_LIMITS[planResult.data.plan]
    return { success: true, data: limits }
  },

  /**
   * Check if user can access a feature
   */
  async canAccessFeature(
    userId: string,
    feature: string
  ): Promise<ServiceResult<{ allowed: boolean; reason?: string; upgradeRequired?: boolean }>> {
    const planResult = await this.getUserPlan(userId)
    if (!planResult.success || !planResult.data) {
      return { success: false, error: planResult.error }
    }

    const userPlan = planResult.data.plan
    const allowedPlans = FEATURE_REQUIREMENTS[feature]

    if (!allowedPlans) {
      // Unknown feature - deny by default
      return {
        success: true,
        data: { allowed: false, reason: 'Unknown feature', upgradeRequired: false },
      }
    }

    const allowed = allowedPlans.includes(userPlan)

    if (!allowed) {
      const requiredPlan = allowedPlans[0] // Minimum required plan
      return {
        success: true,
        data: {
          allowed: false,
          reason: `This feature requires ${requiredPlan} plan or higher`,
          upgradeRequired: true,
        },
      }
    }

    return { success: true, data: { allowed: true } }
  },

  /**
   * Check habit limit for user
   * V2: All plans have unlimited habits
   */
  async checkHabitLimit(userId: string): Promise<ServiceResult<{ allowed: boolean; current: number; limit: number | 'unlimited'; reason?: string }>> {
    // All plans have unlimited habits now
    return {
      success: true,
      data: { allowed: true, current: 0, limit: 'unlimited' },
    }
  },

  /**
   * Check project limit for user
   * V2: Projects feature removed
   */
  async checkProjectLimit(userId: string): Promise<ServiceResult<{ allowed: boolean; current: number; limit: number | 'unlimited'; reason?: string }>> {
    // Projects feature removed - always allow
    return {
      success: true,
      data: { allowed: true, current: 0, limit: 'unlimited' },
    }
  },

  // ============================================
  // UPGRADE/DOWNGRADE OPERATIONS
  // ============================================

  /**
   * Upgrade user to a new plan
   * V2: Uses user_subscription table with plan_key
   */
  async upgradeToPlan(
    userId: string,
    newPlan: PlanType,
    durationMonths: number,
    orderId: string
  ): Promise<ServiceResult<UserPlan>> {
    try {
      const supabase = getServiceClient()

      const expiresAt = new Date()
      expiresAt.setMonth(expiresAt.getMonth() + durationMonths)

      const { data, error } = await supabase
        .from('user_subscription')
        .upsert(
          {
            user_id: userId,
            plan_key: newPlan,
            status: 'active',
            started_at: new Date().toISOString(),
            expires_at: expiresAt.toISOString(),
            cancelled_at: null,
          },
          { onConflict: 'user_id' }
        )
        .select()
        .single()

      if (error) throw error

      // Log the upgrade
      await this.logTransaction(userId, orderId, 'subscription', PLAN_PRICES[newPlan].monthly * durationMonths, 'INR', 'completed', `Upgraded to ${newPlan} plan`)

      return { 
        success: true, 
        data: {
          ...data,
          plan: data.plan_key as PlanType,
        }
      }
    } catch (error) {
      console.error('Error upgrading plan:', error)
      return { success: false, error: 'Failed to upgrade plan' }
    }
  },

  /**
   * Downgrade user to a plan (usually free)
   * V2: Uses user_subscription table
   */
  async downgradeToPlan(userId: string, newPlan: PlanType): Promise<ServiceResult<UserPlan>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase
        .from('user_subscription')
        .update({
          plan_key: newPlan,
          status: 'active',
          expires_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .select()
        .single()

      if (error) throw error

      return { 
        success: true, 
        data: {
          ...data,
          plan: data.plan_key as PlanType,
        }
      }
    } catch (error) {
      console.error('Error downgrading plan:', error)
      return { success: false, error: 'Failed to downgrade plan' }
    }
  },

  /**
   * Cancel subscription
   * V2: Uses user_subscription table
   */
  async cancelSubscription(userId: string): Promise<ServiceResult<UserPlan>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase
        .from('user_subscription')
        .update({
          status: 'cancelled',
          cancelled_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .select()
        .single()

      if (error) throw error

      return { 
        success: true, 
        data: {
          ...data,
          plan: data.plan_key as PlanType,
        }
      }
    } catch (error) {
      console.error('Error cancelling subscription:', error)
      return { success: false, error: 'Failed to cancel subscription' }
    }
  },

  // ============================================
  // ORDER OPERATIONS
  // ============================================

  /**
   * Create a new order
   * V2: Uses payment_order table
   */
  async createOrder(
    userId: string,
    plan: PlanType,
    durationMonths: number,
    paymentProvider: 'razorpay' | 'stripe'
  ): Promise<ServiceResult<Order>> {
    try {
      const supabase = getServiceClient()

      const price = durationMonths === 12 
        ? PLAN_PRICES[plan].yearly 
        : PLAN_PRICES[plan].monthly * durationMonths

      // Generate order ID
      const orderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

      const { data, error } = await supabase
        .from('payment_order')
        .insert({
          user_id: userId,
          order_id: orderId,
          amount: price,
          currency: PLAN_PRICES[plan].currency,
          status: 'created',
          plan_key: plan,
          duration_months: durationMonths,
          payment_provider: paymentProvider,
        })
        .select()
        .single()

      if (error) throw error

      // V2: Map plan_key to plan for backward compatibility
      return { 
        success: true, 
        data: {
          ...data,
          plan: data.plan_key as PlanType,
        }
      }
    } catch (error) {
      console.error('Error creating order:', error)
      return { success: false, error: 'Failed to create order' }
    }
  },

  /**
   * Verify and complete payment
   * V2: Uses payment_order table
   */
  async verifyPayment(
    orderId: string,
    paymentId: string,
    signature: string
  ): Promise<ServiceResult<{ order: Order; plan: UserPlan }>> {
    try {
      const supabase = getServiceClient()

      // Get order
      const { data: order, error: orderError } = await supabase
        .from('payment_order')
        .select('*')
        .eq('order_id', orderId)
        .single()

      if (orderError || !order) {
        return { success: false, error: 'Order not found' }
      }

      if (order.status !== 'created') {
        return { success: false, error: 'Order already processed' }
      }

      // Update order status
      const { data: updatedOrder, error: updateError } = await supabase
        .from('payment_order')
        .update({
          status: 'paid',
          payment_id: paymentId,
          signature,
          updated_at: new Date().toISOString(),
        })
        .eq('order_id', orderId)
        .select()
        .single()

      if (updateError) throw updateError

      // Upgrade user plan
      const planResult = await this.upgradeToPlan(
        order.user_id,
        order.plan_key as PlanType,
        order.duration_months,
        orderId
      )

      if (!planResult.success) {
        return { success: false, error: planResult.error }
      }

      return {
        success: true,
        data: { 
          order: { ...updatedOrder, plan: updatedOrder.plan_key as PlanType }, 
          plan: planResult.data! 
        },
      }
    } catch (error) {
      console.error('Error verifying payment:', error)
      return { success: false, error: 'Failed to verify payment' }
    }
  },

  /**
   * Get order by ID
   * V2: Uses payment_order table
   */
  async getOrder(orderId: string): Promise<ServiceResult<Order>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('payment_order')
        .select('*')
        .eq('order_id', orderId)
        .single()

      if (error) throw error

      return { 
        success: true, 
        data: {
          ...data,
          plan: data.plan_key as PlanType,
        }
      }
    } catch (error) {
      console.error('Error fetching order:', error)
      return { success: false, error: 'Order not found' }
    }
  },

  /**
   * Get user's order history
   * V2: Uses payment_order table
   */
  async getOrderHistory(userId: string): Promise<ServiceResult<Order[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('payment_order')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw error

      // V2: Map plan_key to plan for backward compatibility
      const orders = (data || []).map(order => ({
        ...order,
        plan: order.plan_key as PlanType,
      }))

      return { success: true, data: orders }
    } catch (error) {
      console.error('Error fetching order history:', error)
      return { success: false, error: 'Failed to fetch orders' }
    }
  },

  // ============================================
  // TRANSACTION LOGGING
  // V2: Uses payment_transaction table
  // ============================================

  /**
   * Log a transaction
   * V2: Uses payment_transaction table
   */
  async logTransaction(
    userId: string,
    orderId: string | null,
    type: Transaction['type'],
    amount: number,
    currency: string,
    status: Transaction['status'],
    description: string
  ): Promise<void> {
    try {
      const supabase = getServiceClient()
      await supabase.from('payment_transaction').insert({
        user_id: userId,
        order_id: orderId,
        type,
        amount,
        currency,
        status,
        description,
      })
    } catch (error) {
      // Log but don't fail the main operation
      console.error('Error logging transaction:', error)
    }
  },

  /**
   * Get user's transaction history
   * V2: Uses payment_transaction table
   */
  async getTransactionHistory(userId: string): Promise<ServiceResult<Transaction[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('payment_transaction')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw error

      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error fetching transactions:', error)
      return { success: false, error: 'Failed to fetch transactions' }
    }
  },

  // ============================================
  // AD TRACKING (for free users)
  // V2: Uses ad_impression table
  // ============================================

  /**
   * Check if user needs to watch an ad
   */
  async shouldShowAd(userId: string): Promise<ServiceResult<boolean>> {
    const planResult = await this.getUserPlan(userId)
    if (!planResult.success || !planResult.data) {
      return { success: false, error: planResult.error }
    }

    // Pro and Premium users don't see ads
    if (planResult.data.plan !== 'free') {
      return { success: true, data: false }
    }

    // Check last ad impression
    const supabase = getServiceClient()
    const { data: lastImpression } = await supabase
      .from('ad_impression')
      .select('created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (!lastImpression) {
      return { success: true, data: true }
    }

    // Show ad if last impression was more than 5 minutes ago
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
    const shouldShow = new Date(lastImpression.created_at) < fiveMinutesAgo

    return { success: true, data: shouldShow }
  },

  /**
   * Record ad impression
   * V2: Uses ad_impression table
   */
  async recordAdImpression(
    userId: string,
    adType: string,
    adId?: string
  ): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()
      await supabase.from('ad_impression').insert({
        user_id: userId,
        placement_id: adId || null,
        impression_type: adType,
      })

      return { success: true }
    } catch (error) {
      console.error('Error recording ad impression:', error)
      return { success: false, error: 'Failed to record impression' }
    }
  },

  // ============================================
  // UTILITY METHODS
  // ============================================

  /**
   * Get all available plans with pricing
   */
  getAvailablePlans(): { plan: PlanType; limits: PlanLimits; prices: typeof PLAN_PRICES.free }[] {
    return (['free', 'pro', 'premium'] as PlanType[]).map((plan) => ({
      plan,
      limits: PLAN_LIMITS[plan],
      prices: PLAN_PRICES[plan],
    }))
  },

  /**
   * Compare two plans
   */
  comparePlans(plan1: PlanType, plan2: PlanType): number {
    const order: Record<PlanType, number> = { free: 0, pro: 1, premium: 2 }
    return order[plan1] - order[plan2]
  },
}
