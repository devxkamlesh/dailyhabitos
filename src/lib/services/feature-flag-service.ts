/**
 * Feature Flag Service
 * Manages page/feature toggles from admin panel
 * V2 Schema: feature_flag table with simplified structure
 */

import { getServiceClient } from '@/lib/db/server'
import { isDatabaseConfigured } from '@/lib/db/pg'

// ============================================
// TYPES (V2 Schema)
// ============================================

export type PlanType = 'free' | 'pro' | 'premium'

// V2 Feature Flag structure
export interface FeatureFlag {
  id: string
  key: string
  name: string
  description: string | null
  is_enabled: boolean
  rollout_percentage: number
  target_plans: string[] | null
  target_users: string[] | null
  created_at: string
  updated_at: string
}

// Sidebar feature for frontend (derived from flags + hardcoded routes)
export interface SidebarFeature {
  route: string
  feature_key: string
  feature_name: string
  enabled: boolean
  required_plan: string | null
  status: string
  show_in_sidebar: boolean
}

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
}

// ============================================
// FEATURE FLAG SERVICE
// ============================================

// Hardcoded sidebar routes with their feature keys
const SIDEBAR_ROUTES: SidebarFeature[] = [
  { route: '/dashboard', feature_key: 'dashboard', feature_name: 'Dashboard', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/analytics', feature_key: 'analytics', feature_name: 'Analytics', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/habits', feature_key: 'habits', feature_name: 'Habits', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/focus', feature_key: 'focus', feature_name: 'Focus Timer', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/journal', feature_key: 'journal', feature_name: 'Journal', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/streak', feature_key: 'streak', feature_name: 'Streak', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/progress', feature_key: 'progress', feature_name: 'Progress', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/achievements', feature_key: 'achievements', feature_name: 'Badges', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/shop', feature_key: 'shop', feature_name: 'Shop', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/shop/badges', feature_key: 'shop_badges', feature_name: 'Badge Shop', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/leaderboard', feature_key: 'leaderboard', feature_name: 'Leaderboard', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/friends', feature_key: 'friends', feature_name: 'Friends', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/social-leaderboard', feature_key: 'social_leaderboard', feature_name: 'Friends Leaderboard', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/profile', feature_key: 'profile', feature_name: 'Profile', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/subscription', feature_key: 'subscription', feature_name: 'Subscription', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/notifications', feature_key: 'notifications', feature_name: 'Notifications', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/feedback', feature_key: 'feedback', feature_name: 'Feedback', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
  { route: '/settings', feature_key: 'settings', feature_name: 'Settings', enabled: true, required_plan: null, status: 'active', show_in_sidebar: true },
]

export const featureFlagService = {
  /**
   * Get all feature flags (admin)
   * V2: Uses feature_flag table with new column names
   */
  async getAllFlags(): Promise<ServiceResult<FeatureFlag[]>> {
    try {
      const supabase = getServiceClient()
      
      const { data, error } = await supabase
        .from('feature_flag')
        .select('*')
        .order('name', { ascending: true })
      
      if (error) throw error
      
      return { success: true, data: data || [] }
    } catch (error) {
      console.error('Error getting feature flags:', error)
      return { success: false, error: 'Failed to get feature flags' }
    }
  },

  /**
   * Get single feature flag by key
   * V2: Uses 'key' column instead of 'feature_key'
   */
  async getFlag(featureKey: string): Promise<ServiceResult<FeatureFlag>> {
    try {
      const supabase = getServiceClient()
      
      const { data, error } = await supabase
        .from('feature_flag')
        .select('*')
        .eq('key', featureKey)
        .single()
      
      if (error) throw error
      
      return { success: true, data }
    } catch (error) {
      console.error('Error getting feature flag:', error)
      return { success: false, error: 'Feature flag not found' }
    }
  },

  /**
   * Get flag by ID
   */
  async getFlagById(id: string): Promise<ServiceResult<FeatureFlag>> {
    try {
      const supabase = getServiceClient()
      
      const { data, error } = await supabase
        .from('feature_flag')
        .select('*')
        .eq('id', id)
        .single()
      
      if (error) throw error
      
      return { success: true, data }
    } catch (error) {
      console.error('Error getting feature flag:', error)
      return { success: false, error: 'Feature flag not found' }
    }
  },

  /**
   * Get sidebar features
   * V2: Returns hardcoded routes merged with feature_flag overrides
   * This allows sidebar to work even without feature flags in DB
   */
  async getSidebarFeatures(userId?: string): Promise<ServiceResult<SidebarFeature[]>> {
    try {
      const supabase = getServiceClient()
      
      // Get feature flags from DB to check for overrides
      const { data: flags } = await supabase
        .from('feature_flag')
        .select('key, is_enabled, target_plans')
      
      // Create a map of overrides
      const overrides = new Map<string, { enabled: boolean; required_plan: string | null }>()
      if (flags) {
        for (const flag of flags) {
          overrides.set(flag.key, {
            enabled: flag.is_enabled,
            required_plan: flag.target_plans?.[0] || null,
          })
        }
      }
      
      // Merge hardcoded routes with DB overrides
      const features = SIDEBAR_ROUTES.map(route => {
        const override = overrides.get(route.feature_key)
        if (override) {
          return {
            ...route,
            enabled: override.enabled,
            required_plan: override.required_plan,
          }
        }
        return route
      })
      
      return { success: true, data: features }
    } catch (error) {
      console.error('Error getting sidebar features:', error)
      // Return default routes on error so sidebar still works
      return { success: true, data: SIDEBAR_ROUTES }
    }
  },

  /**
   * Update feature flag (admin)
   * V2: Uses is_enabled instead of enabled
   */
  async updateFlag(
    id: string,
    updates: Partial<FeatureFlag>,
    adminId: string
  ): Promise<ServiceResult<FeatureFlag>> {
    try {
      const supabase = getServiceClient()
      
      const { data, error } = await supabase
        .from('feature_flag')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single()
      
      if (error) throw error
      
      return { success: true, data }
    } catch (error) {
      console.error('Error updating feature flag:', error)
      return { success: false, error: 'Failed to update feature flag' }
    }
  },

  /**
   * Toggle feature flag on/off (admin)
   * V2: Uses is_enabled instead of enabled
   */
  async toggleFlag(id: string, adminId: string): Promise<ServiceResult<FeatureFlag>> {
    try {
      const supabase = getServiceClient()
      
      const { data: currentFlag } = await supabase
        .from('feature_flag')
        .select('is_enabled')
        .eq('id', id)
        .single()
      
      if (!currentFlag) {
        return { success: false, error: 'Feature flag not found' }
      }
      
      return this.updateFlag(id, { is_enabled: !currentFlag.is_enabled }, adminId)
    } catch (error) {
      console.error('Error toggling feature flag:', error)
      return { success: false, error: 'Failed to toggle feature flag' }
    }
  },

  /**
   * Create new feature flag (admin)
   */
  async createFlag(flag: Partial<FeatureFlag>): Promise<ServiceResult<FeatureFlag>> {
    try {
      const supabase = getServiceClient()
      
      const { data, error } = await supabase
        .from('feature_flag')
        .insert(flag)
        .select()
        .single()
      
      if (error) throw error
      
      return { success: true, data }
    } catch (error) {
      console.error('Error creating feature flag:', error)
      return { success: false, error: 'Failed to create feature flag' }
    }
  },

  /**
   * Delete feature flag (admin)
   */
  async deleteFlag(id: string): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()
      
      const { error } = await supabase
        .from('feature_flag')
        .delete()
        .eq('id', id)
      
      if (error) throw error
      
      return { success: true }
    } catch (error) {
      console.error('Error deleting feature flag:', error)
      return { success: false, error: 'Failed to delete feature flag' }
    }
  },

  /**
   * Decides whether a signed-in user may open a route.
   *
   * This used to live in middleware. It cannot any more: the edge runtime has no
   * database connection, and the answer needs both the feature_flag row and the
   * user's active subscription. It is called from the (app) layout instead, which
   * runs on the server for every page under that segment.
   *
   * Matching is exact, not prefix, which preserves the previous behaviour: gating
   * /shop did not gate /shop/badges, and each subroute carries its own flag.
   *
   * Fails OPEN on an unexpected error. That is the deliberate choice for a feature
   * flag: a transient database blip should degrade to "feature visible", not lock
   * every user out of the app. Authentication and authorisation, where the cost of
   * being wrong is inverted, fail closed instead.
   */
  async checkRouteAccess(
    pathname: string,
    userId: string,
    userPlan: PlanType
  ): Promise<{ allowed: true } | { allowed: false; feature: string; reason: 'disabled' | 'plan_required'; requiredPlan: string | null }> {
    const route = SIDEBAR_ROUTES.find((entry) => entry.route === pathname)
    if (!route) return { allowed: true }

    // Nothing to check against, and this must never be the reason a page fails to
    // render. Checked before the try so a missing config is a quiet skip rather than
    // a logged error on every navigation.
    // No database configured (e.g. a build-time render) means nothing to gate on:
    // fail open rather than locking every route. Same posture as before, different env var.
    if (!isDatabaseConfigured()) return { allowed: true }

    try {
      const supabase = getServiceClient()

      const { data: flag } = await supabase
        .from('feature_flag')
        .select('is_enabled, target_plans')
        .eq('key', route.feature_key)
        .maybeSingle()

      // No flag row means the feature is not centrally controlled.
      if (!flag) return { allowed: true }

      if (!flag.is_enabled) {
        return {
          allowed: false,
          feature: route.feature_name,
          reason: 'disabled',
          requiredPlan: null,
        }
      }

      const targetPlans: string[] = flag.target_plans ?? []
      if (targetPlans.length === 0 || targetPlans.includes(userPlan)) {
        return { allowed: true }
      }

      return {
        allowed: false,
        feature: route.feature_name,
        reason: 'plan_required',
        // Lowest tier that would grant access, so the upsell names one plan.
        requiredPlan: targetPlans.includes('pro') ? 'pro' : targetPlans[0] ?? null,
      }
    } catch (error) {
      console.error('Error checking route access:', error)
      return { allowed: true }
    }
  },

  /**
   * Check if user has access to a feature
   * V2: Checks feature_flag table and user's plan
   */
  async checkAccess(featureKey: string, userId?: string): Promise<ServiceResult<{ hasAccess: boolean; reason?: string }>> {
    try {
      const supabase = getServiceClient()
      
      // Get the feature flag
      const { data: flag, error } = await supabase
        .from('feature_flag')
        .select('*')
        .eq('key', featureKey)
        .single()
      
      // If flag doesn't exist, allow access (feature not controlled)
      if (error || !flag) {
        return { success: true, data: { hasAccess: true } }
      }
      
      // If feature is disabled globally
      if (!flag.is_enabled) {
        return { success: true, data: { hasAccess: false, reason: 'Feature is disabled' } }
      }
      
      // If no plan restrictions, allow access
      if (!flag.target_plans || flag.target_plans.length === 0) {
        return { success: true, data: { hasAccess: true } }
      }
      
      // If user is not logged in and feature requires a plan
      if (!userId) {
        return { success: true, data: { hasAccess: false, reason: 'Login required' } }
      }
      
      // Check user's plan
      const { data: subscription } = await supabase
        .from('user_subscription')
        .select('plan_key')
        .eq('user_id', userId)
        .eq('status', 'active')
        .single()
      
      const userPlan = subscription?.plan_key || 'free'
      
      // Check if user's plan is in target_plans
      if (flag.target_plans.includes(userPlan)) {
        return { success: true, data: { hasAccess: true } }
      }
      
      return { success: true, data: { hasAccess: false, reason: `Requires ${flag.target_plans.join(' or ')} plan` } }
    } catch (error) {
      console.error('Error checking feature access:', error)
      // On error, allow access to avoid blocking users
      return { success: true, data: { hasAccess: true } }
    }
  },
}
