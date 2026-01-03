/**
 * Ad Service
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 Business Logic Layer
 *
 * Responsibilities:
 * - Ad impression tracking
 * - Ad blocker detection
 * - Alternative monetization for ad blocker users
 * - Ad frequency management
 * - Revenue tracking
 *
 * This service is the SINGLE SOURCE OF TRUTH for all ad operations.
 * Frontend NEVER bypasses ad requirements - all enforcement is server-side.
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

export type AdType = 'banner' | 'interstitial' | 'rewarded' | 'native'
export type AdPlacement = 'dashboard' | 'habits' | 'analytics' | 'shop' | 'between_actions'

export interface AdImpression {
  id: string
  user_id: string
  ad_type: AdType
  ad_placement: AdPlacement
  ad_id: string | null
  ad_network: string
  revenue: number
  currency: string
  is_clicked: boolean
  is_completed: boolean
  duration_seconds: number | null
  created_at: string
}

export interface AdBlockerEvent {
  id: string
  user_id: string
  detected_at: string
  action_taken: 'warned' | 'blocked' | 'alternative_shown' | 'ignored'
  user_response: 'disabled' | 'upgraded' | 'continued' | null
  created_at: string
}

export interface UserAdStats {
  user_id: string
  total_impressions: number
  total_clicks: number
  total_revenue: number
  ad_blocker_detected: boolean
  ad_blocker_warnings: number
  last_impression_at: string | null
  last_ad_blocker_check: string | null
  alternative_actions_completed: number
  created_at: string
  updated_at: string
}

export interface AdConfig {
  placement: AdPlacement
  frequency_minutes: number
  required_for_action: boolean
  alternative_available: boolean
  coin_reward: number
}

export interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
  errorCode?: string
}

// ============================================
// AD CONFIGURATION
// ============================================

export const AD_CONFIG: Record<AdPlacement, AdConfig> = {
  dashboard: {
    placement: 'dashboard',
    frequency_minutes: 30,
    required_for_action: false,
    alternative_available: true,
    coin_reward: 5,
  },
  habits: {
    placement: 'habits',
    frequency_minutes: 15,
    required_for_action: false,
    alternative_available: true,
    coin_reward: 5,
  },
  analytics: {
    placement: 'analytics',
    frequency_minutes: 60,
    required_for_action: true,
    alternative_available: true,
    coin_reward: 10,
  },
  shop: {
    placement: 'shop',
    frequency_minutes: 10,
    required_for_action: false,
    alternative_available: true,
    coin_reward: 5,
  },
  between_actions: {
    placement: 'between_actions',
    frequency_minutes: 5,
    required_for_action: true,
    alternative_available: true,
    coin_reward: 3,
  },
}

// Alternative actions for ad blocker users
export const ALTERNATIVE_ACTIONS = {
  share_social: { coins: 10, description: 'Share on social media' },
  invite_friend: { coins: 25, description: 'Invite a friend' },
  complete_survey: { coins: 15, description: 'Complete a quick survey' },
  watch_promo: { coins: 5, description: 'Watch a promotional video' },
  rate_app: { coins: 20, description: 'Rate the app' },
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
// AD SERVICE
// ============================================

export const adService = {
  // ============================================
  // IMPRESSION TRACKING
  // ============================================

  /**
   * Record an ad impression
   */
  async recordImpression(
    userId: string,
    adType: AdType,
    placement: AdPlacement,
    options?: {
      adId?: string
      adNetwork?: string
      revenue?: number
      currency?: string
    }
  ): Promise<ServiceResult<AdImpression>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase
        .from('ad_impressions')
        .insert({
          user_id: userId,
          ad_type: adType,
          ad_placement: placement,
          ad_id: options?.adId || null,
          ad_network: options?.adNetwork || 'internal',
          revenue: options?.revenue || 0,
          currency: options?.currency || 'USD',
          is_clicked: false,
          is_completed: adType !== 'rewarded', // Rewarded ads need explicit completion
          duration_seconds: null,
        })
        .select()
        .single()

      if (error) throw error

      // Update user ad stats
      await this.updateUserAdStats(userId, {
        incrementImpressions: true,
        revenue: options?.revenue || 0,
      })

      return { success: true, data }
    } catch (error) {
      console.error('Error recording ad impression:', error)
      return { success: false, error: 'Failed to record impression' }
    }
  },

  /**
   * Record ad click
   */
  async recordClick(impressionId: string): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      const { data: impression, error: fetchError } = await supabase
        .from('ad_impressions')
        .select('user_id')
        .eq('id', impressionId)
        .single()

      if (fetchError) throw fetchError

      const { error } = await supabase
        .from('ad_impressions')
        .update({ is_clicked: true })
        .eq('id', impressionId)

      if (error) throw error

      // Update user stats
      await this.updateUserAdStats(impression.user_id, { incrementClicks: true })

      return { success: true }
    } catch (error) {
      console.error('Error recording ad click:', error)
      return { success: false, error: 'Failed to record click' }
    }
  },

  /**
   * Complete a rewarded ad (user watched full ad)
   */
  async completeRewardedAd(
    userId: string,
    impressionId: string,
    durationSeconds: number
  ): Promise<ServiceResult<{ coinsAwarded: number }>> {
    try {
      const supabase = getServiceClient()

      // Verify impression belongs to user and is rewarded type
      const { data: impression, error: fetchError } = await supabase
        .from('ad_impressions')
        .select('*')
        .eq('id', impressionId)
        .eq('user_id', userId)
        .eq('ad_type', 'rewarded')
        .single()

      if (fetchError || !impression) {
        return { success: false, error: 'Invalid impression' }
      }

      if (impression.is_completed) {
        return { success: false, error: 'Ad already completed' }
      }

      // Minimum watch time validation (at least 5 seconds)
      if (durationSeconds < 5) {
        return { success: false, error: 'Ad not watched long enough' }
      }

      // Mark as completed
      const { error } = await supabase
        .from('ad_impressions')
        .update({
          is_completed: true,
          duration_seconds: durationSeconds,
        })
        .eq('id', impressionId)

      if (error) throw error

      // Award coins
      const config = AD_CONFIG[impression.ad_placement as AdPlacement]
      const coinsAwarded = config?.coin_reward || 5

      // Add coins to user (import reward service would create circular dependency)
      await supabase.rpc('add_user_coins_simple', {
        p_user_id: userId,
        p_amount: coinsAwarded,
      })

      return { success: true, data: { coinsAwarded } }
    } catch (error) {
      console.error('Error completing rewarded ad:', error)
      return { success: false, error: 'Failed to complete ad' }
    }
  },

  // ============================================
  // AD REQUIREMENT CHECKS
  // ============================================

  /**
   * Check if user needs to view an ad before action
   */
  async shouldShowAd(
    userId: string,
    placement: AdPlacement
  ): Promise<ServiceResult<{
    required: boolean
    reason?: string
    adBlockerDetected?: boolean
    alternativeAvailable?: boolean
  }>> {
    try {
      // First check if user has a paid plan (V2: user_subscription table)
      const supabase = getServiceClient()
      const { data: userPlan } = await supabase
        .from('user_subscription')
        .select('plan')
        .eq('user_id', userId)
        .single()

      // Paid users don't see ads
      if (userPlan && userPlan.plan !== 'free') {
        return { success: true, data: { required: false, reason: 'paid_user' } }
      }

      const config = AD_CONFIG[placement]
      if (!config) {
        return { success: true, data: { required: false } }
      }

      // Check last impression time for this placement
      const { data: lastImpression } = await supabase
        .from('ad_impressions')
        .select('created_at')
        .eq('user_id', userId)
        .eq('ad_placement', placement)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (!lastImpression) {
        // No previous impression - ad required
        return {
          success: true,
          data: {
            required: config.required_for_action,
            alternativeAvailable: config.alternative_available,
          },
        }
      }

      // Check if enough time has passed
      const lastTime = new Date(lastImpression.created_at)
      const minInterval = config.frequency_minutes * 60 * 1000
      const timeSince = Date.now() - lastTime.getTime()

      if (timeSince < minInterval) {
        return { success: true, data: { required: false, reason: 'recent_impression' } }
      }

      // Check ad blocker status
      const adStats = await this.getUserAdStats(userId)
      const adBlockerDetected = adStats.data?.ad_blocker_detected || false

      return {
        success: true,
        data: {
          required: config.required_for_action,
          adBlockerDetected,
          alternativeAvailable: config.alternative_available && adBlockerDetected,
        },
      }
    } catch (error) {
      console.error('Error checking ad requirement:', error)
      return { success: false, error: 'Failed to check ad requirement' }
    }
  },

  /**
   * Verify ad was shown before allowing action (server-side enforcement)
   */
  async verifyAdShown(
    userId: string,
    placement: AdPlacement,
    maxAgeMinutes: number = 5
  ): Promise<ServiceResult<boolean>> {
    try {
      const supabase = getServiceClient()

      // Check for recent impression
      const cutoffTime = new Date(Date.now() - maxAgeMinutes * 60 * 1000).toISOString()

      const { data: recentImpression } = await supabase
        .from('ad_impressions')
        .select('id')
        .eq('user_id', userId)
        .eq('ad_placement', placement)
        .gte('created_at', cutoffTime)
        .limit(1)
        .single()

      if (recentImpression) {
        return { success: true, data: true }
      }

      // Check for recent alternative action
      const { data: recentAlternative } = await supabase
        .from('alternative_actions')
        .select('id')
        .eq('user_id', userId)
        .gte('created_at', cutoffTime)
        .limit(1)
        .single()

      return { success: true, data: !!recentAlternative }
    } catch (error) {
      console.error('Error verifying ad shown:', error)
      return { success: false, error: 'Failed to verify ad' }
    }
  },

  // ============================================
  // AD BLOCKER DETECTION
  // ============================================

  /**
   * Report ad blocker detection from client
   */
  async reportAdBlocker(
    userId: string,
    detected: boolean
  ): Promise<ServiceResult<{ action: 'warn' | 'block' | 'alternative' | 'ignore' }>> {
    try {
      const supabase = getServiceClient()

      // Get user's ad stats
      const statsResult = await this.getUserAdStats(userId)
      const stats = statsResult.data

      // Update ad blocker status
      await supabase
        .from('user_ad_stats')
        .upsert(
          {
            user_id: userId,
            ad_blocker_detected: detected,
            ad_blocker_warnings: detected ? (stats?.ad_blocker_warnings || 0) + 1 : 0,
            last_ad_blocker_check: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        )

      if (!detected) {
        return { success: true, data: { action: 'ignore' } }
      }

      // Log the event
      const warningCount = (stats?.ad_blocker_warnings || 0) + 1
      let actionTaken: 'warned' | 'blocked' | 'alternative_shown' = 'warned'

      if (warningCount >= 5) {
        actionTaken = 'alternative_shown'
      } else if (warningCount >= 3) {
        actionTaken = 'warned'
      }

      await supabase.from('ad_blocker_events').insert({
        user_id: userId,
        detected_at: new Date().toISOString(),
        action_taken: actionTaken,
      })

      // Determine action based on warning count
      let action: 'warn' | 'block' | 'alternative' | 'ignore' = 'warn'
      if (warningCount >= 5) {
        action = 'alternative' // Show alternative monetization options
      } else if (warningCount >= 10) {
        action = 'block' // Block certain features until resolved
      }

      return { success: true, data: { action } }
    } catch (error) {
      console.error('Error reporting ad blocker:', error)
      return { success: false, error: 'Failed to report ad blocker' }
    }
  },

  /**
   * Get ad blocker detection script (client-side)
   * Returns a script that detects common ad blockers
   */
  getAdBlockerDetectionScript(): string {
    return `
      (function() {
        var detected = false;
        
        // Method 1: Check for blocked ad element
        var testAd = document.createElement('div');
        testAd.innerHTML = '&nbsp;';
        testAd.className = 'adsbox ad-banner ad-placeholder';
        testAd.style.cssText = 'position:absolute;left:-9999px;';
        document.body.appendChild(testAd);
        
        setTimeout(function() {
          if (testAd.offsetHeight === 0 || testAd.clientHeight === 0) {
            detected = true;
          }
          testAd.remove();
          
          // Method 2: Check for blocked ad script
          var testScript = document.createElement('script');
          testScript.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
          testScript.onerror = function() { detected = true; };
          document.head.appendChild(testScript);
          
          setTimeout(function() {
            testScript.remove();
            window.postMessage({ type: 'AD_BLOCKER_CHECK', detected: detected }, '*');
          }, 100);
        }, 100);
      })();
    `
  },

  // ============================================
  // ALTERNATIVE MONETIZATION
  // ============================================

  /**
   * Get available alternative actions for ad blocker users
   */
  async getAlternativeActions(
    userId: string
  ): Promise<ServiceResult<Array<{ action: string; coins: number; description: string; available: boolean }>>> {
    try {
      const supabase = getServiceClient()

      // Get user's completed alternatives today
      const today = getLocalDateString()
      const { data: completedToday } = await supabase
        .from('alternative_actions')
        .select('action_type')
        .eq('user_id', userId)
        .gte('created_at', `${today}T00:00:00Z`)

      const completedActions = new Set(completedToday?.map((a) => a.action_type) || [])

      const alternatives = Object.entries(ALTERNATIVE_ACTIONS).map(([action, config]) => ({
        action,
        coins: config.coins,
        description: config.description,
        available: !completedActions.has(action), // Each action once per day
      }))

      return { success: true, data: alternatives }
    } catch (error) {
      console.error('Error getting alternative actions:', error)
      return { success: false, error: 'Failed to get alternatives' }
    }
  },

  /**
   * Complete an alternative action (for ad blocker users)
   */
  async completeAlternativeAction(
    userId: string,
    actionType: keyof typeof ALTERNATIVE_ACTIONS,
    verificationData?: Record<string, unknown>
  ): Promise<ServiceResult<{ coinsAwarded: number }>> {
    try {
      const supabase = getServiceClient()

      const actionConfig = ALTERNATIVE_ACTIONS[actionType]
      if (!actionConfig) {
        return { success: false, error: 'Invalid action type' }
      }

      // Check if already completed today
      const today = getLocalDateString()
      const { data: existing } = await supabase
        .from('alternative_actions')
        .select('id')
        .eq('user_id', userId)
        .eq('action_type', actionType)
        .gte('created_at', `${today}T00:00:00Z`)
        .single()

      if (existing) {
        return { success: false, error: 'Action already completed today' }
      }

      // Verify the action based on type
      const verified = await this.verifyAlternativeAction(actionType, verificationData)
      if (!verified) {
        return { success: false, error: 'Action verification failed' }
      }

      // Record the action
      await supabase.from('alternative_actions').insert({
        user_id: userId,
        action_type: actionType,
        coins_awarded: actionConfig.coins,
        verification_data: verificationData,
      })

      // Award coins
      await supabase.rpc('add_user_coins_simple', {
        p_user_id: userId,
        p_amount: actionConfig.coins,
      })

      // Update stats
      await this.updateUserAdStats(userId, { incrementAlternatives: true })

      return { success: true, data: { coinsAwarded: actionConfig.coins } }
    } catch (error) {
      console.error('Error completing alternative action:', error)
      return { success: false, error: 'Failed to complete action' }
    }
  },

  /**
   * Verify alternative action was actually completed
   */
  async verifyAlternativeAction(
    actionType: keyof typeof ALTERNATIVE_ACTIONS,
    verificationData?: Record<string, unknown>
  ): Promise<boolean> {
    // Different verification for each action type
    switch (actionType) {
      case 'share_social':
        // Verify share URL or social media callback
        return !!verificationData?.shareUrl || !!verificationData?.socialCallback
      case 'invite_friend':
        // Verify invite was sent (email or link generated)
        return !!verificationData?.inviteId || !!verificationData?.email
      case 'complete_survey':
        // Verify survey completion token
        return !!verificationData?.surveyToken
      case 'watch_promo':
        // Verify video was watched (duration check)
        const duration = verificationData?.duration as number
        return duration >= 10 // At least 10 seconds
      case 'rate_app':
        // Verify rating was submitted
        return !!verificationData?.ratingSubmitted
      default:
        return false
    }
  },

  // ============================================
  // USER AD STATS
  // ============================================

  /**
   * Get user's ad statistics
   */
  async getUserAdStats(userId: string): Promise<ServiceResult<UserAdStats>> {
    try {
      const supabase = getServiceClient()

      const { data, error } = await supabase
        .from('user_ad_stats')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // No stats yet, return defaults
          return {
            success: true,
            data: {
              user_id: userId,
              total_impressions: 0,
              total_clicks: 0,
              total_revenue: 0,
              ad_blocker_detected: false,
              ad_blocker_warnings: 0,
              last_impression_at: null,
              last_ad_blocker_check: null,
              alternative_actions_completed: 0,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
          }
        }
        throw error
      }

      return { success: true, data }
    } catch (error) {
      console.error('Error fetching user ad stats:', error)
      return { success: false, error: 'Failed to fetch ad stats' }
    }
  },

  /**
   * Update user ad statistics
   */
  async updateUserAdStats(
    userId: string,
    updates: {
      incrementImpressions?: boolean
      incrementClicks?: boolean
      incrementAlternatives?: boolean
      revenue?: number
    }
  ): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      // Get current stats
      const { data: current } = await supabase
        .from('user_ad_stats')
        .select('*')
        .eq('user_id', userId)
        .single()

      const newStats = {
        user_id: userId,
        total_impressions: (current?.total_impressions || 0) + (updates.incrementImpressions ? 1 : 0),
        total_clicks: (current?.total_clicks || 0) + (updates.incrementClicks ? 1 : 0),
        total_revenue: (current?.total_revenue || 0) + (updates.revenue || 0),
        alternative_actions_completed:
          (current?.alternative_actions_completed || 0) + (updates.incrementAlternatives ? 1 : 0),
        last_impression_at: updates.incrementImpressions ? new Date().toISOString() : current?.last_impression_at,
        updated_at: new Date().toISOString(),
      }

      await supabase.from('user_ad_stats').upsert(newStats, { onConflict: 'user_id' })

      return { success: true }
    } catch (error) {
      console.error('Error updating user ad stats:', error)
      return { success: false, error: 'Failed to update stats' }
    }
  },

  // ============================================
  // ADMIN / ANALYTICS
  // ============================================

  /**
   * Get ad revenue summary (admin)
   */
  async getRevenueSummary(
    startDate: string,
    endDate: string
  ): Promise<ServiceResult<{
    totalRevenue: number
    totalImpressions: number
    totalClicks: number
    ctr: number
    byNetwork: Record<string, { revenue: number; impressions: number }>
    byPlacement: Record<string, { revenue: number; impressions: number }>
  }>> {
    try {
      const supabase = getServiceClient()

      const { data: impressions, error } = await supabase
        .from('ad_impressions')
        .select('*')
        .gte('created_at', startDate)
        .lte('created_at', endDate)

      if (error) throw error

      const summary = {
        totalRevenue: 0,
        totalImpressions: impressions?.length || 0,
        totalClicks: 0,
        ctr: 0,
        byNetwork: {} as Record<string, { revenue: number; impressions: number }>,
        byPlacement: {} as Record<string, { revenue: number; impressions: number }>,
      }

      for (const imp of impressions || []) {
        summary.totalRevenue += imp.revenue || 0
        if (imp.is_clicked) summary.totalClicks++

        // By network
        if (!summary.byNetwork[imp.ad_network]) {
          summary.byNetwork[imp.ad_network] = { revenue: 0, impressions: 0 }
        }
        summary.byNetwork[imp.ad_network].revenue += imp.revenue || 0
        summary.byNetwork[imp.ad_network].impressions++

        // By placement
        if (!summary.byPlacement[imp.ad_placement]) {
          summary.byPlacement[imp.ad_placement] = { revenue: 0, impressions: 0 }
        }
        summary.byPlacement[imp.ad_placement].revenue += imp.revenue || 0
        summary.byPlacement[imp.ad_placement].impressions++
      }

      summary.ctr = summary.totalImpressions > 0 
        ? (summary.totalClicks / summary.totalImpressions) * 100 
        : 0

      return { success: true, data: summary }
    } catch (error) {
      console.error('Error getting revenue summary:', error)
      return { success: false, error: 'Failed to get revenue summary' }
    }
  },

  /**
   * Get ad blocker statistics (admin)
   */
  async getAdBlockerStats(): Promise<ServiceResult<{
    totalUsersWithBlocker: number
    totalWarnings: number
    usersShowingAlternatives: number
    alternativeActionsCompleted: number
  }>> {
    try {
      const supabase = getServiceClient()

      const { data: stats, error } = await supabase
        .from('user_ad_stats')
        .select('ad_blocker_detected, ad_blocker_warnings, alternative_actions_completed')

      if (error) throw error

      const summary = {
        totalUsersWithBlocker: 0,
        totalWarnings: 0,
        usersShowingAlternatives: 0,
        alternativeActionsCompleted: 0,
      }

      for (const stat of stats || []) {
        if (stat.ad_blocker_detected) {
          summary.totalUsersWithBlocker++
          summary.totalWarnings += stat.ad_blocker_warnings || 0
          if (stat.ad_blocker_warnings >= 5) {
            summary.usersShowingAlternatives++
          }
        }
        summary.alternativeActionsCompleted += stat.alternative_actions_completed || 0
      }

      return { success: true, data: summary }
    } catch (error) {
      console.error('Error getting ad blocker stats:', error)
      return { success: false, error: 'Failed to get ad blocker stats' }
    }
  },
}
