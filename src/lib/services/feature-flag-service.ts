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


// V2 Feature Flag structure
export interface FeatureFlag {
  id: string
  key: string
  name: string
  description: string | null
  is_enabled: boolean
  rollout_percentage: number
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
  { route: '/dashboard', feature_key: 'dashboard', feature_name: 'Dashboard', enabled: true, status: 'active', show_in_sidebar: true },
  { route: '/analytics', feature_key: 'analytics', feature_name: 'Analytics', enabled: true, status: 'active', show_in_sidebar: true },
  { route: '/habits', feature_key: 'habits', feature_name: 'Habits', enabled: true, status: 'active', show_in_sidebar: true },
  { route: '/focus', feature_key: 'focus', feature_name: 'Focus Timer', enabled: true, status: 'active', show_in_sidebar: true },
  { route: '/journal', feature_key: 'journal', feature_name: 'Journal', enabled: true, status: 'active', show_in_sidebar: true },
  { route: '/streak', feature_key: 'streak', feature_name: 'Streak', enabled: true, status: 'active', show_in_sidebar: true },
  { route: '/achievements', feature_key: 'achievements', feature_name: 'Badges', enabled: true, status: 'active', show_in_sidebar: true },
  { route: '/profile', feature_key: 'profile', feature_name: 'Profile', enabled: true, status: 'active', show_in_sidebar: true },
  { route: '/notifications', feature_key: 'notifications', feature_name: 'Notifications', enabled: true, status: 'active', show_in_sidebar: true },
  { route: '/feedback', feature_key: 'feedback', feature_name: 'Feedback', enabled: true, status: 'active', show_in_sidebar: true },
  { route: '/settings', feature_key: 'settings', feature_name: 'Settings', enabled: true, status: 'active', show_in_sidebar: true },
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
  async getSidebarFeatures(): Promise<ServiceResult<SidebarFeature[]>> {
    try {
      const supabase = getServiceClient()
      
      // Get feature flags from DB to check for overrides
      const { data: flags } = await supabase
        .from('feature_flag')
        .select('key, is_enabled')
      
      // Create a map of overrides
      const overrides = new Map<string, boolean>()
      if (flags) {
        for (const flag of flags) {
          overrides.set(flag.key, flag.is_enabled)
        }
      }
      
      // Merge hardcoded routes with DB overrides
      const features = SIDEBAR_ROUTES.map(route => {
        const override = overrides.get(route.feature_key)
        return override === undefined ? route : { ...route, enabled: override }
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
   * database connection, and the answer needs the feature_flag row. It is called
   * from the (app) layout instead, which
   * runs on the server for every page under that segment.
   *
   * Matching is exact, not prefix: turning a route off does not affect its subroutes.
   *
   * Fails OPEN on an unexpected error. That is the deliberate choice for a feature
   * flag: a transient database blip should degrade to "feature visible", not lock
   * every user out of the app. Authentication and authorisation, where the cost of
   * being wrong is inverted, fail closed instead.
   */
  async checkRouteAccess(
    pathname: string
  ): Promise<{ allowed: true } | { allowed: false; feature: string }> {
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
        .select('is_enabled')
        .eq('key', route.feature_key)
        .maybeSingle()

      // No flag row means the feature is not centrally controlled.
      if (!flag) return { allowed: true }

      return flag.is_enabled ? { allowed: true } : { allowed: false, feature: route.feature_name }
    } catch (error) {
      console.error('Error checking route access:', error)
      return { allowed: true }
    }
  },

  /**
   * Check if a feature is switched on
   */
  async checkAccess(featureKey: string): Promise<ServiceResult<{ hasAccess: boolean; reason?: string }>> {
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
      
      return { success: true, data: { hasAccess: true } }
    } catch (error) {
      console.error('Error checking feature access:', error)
      // On error, allow access to avoid blocking users
      return { success: true, data: { hasAccess: true } }
    }
  },
}
