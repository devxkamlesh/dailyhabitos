/**
 * Google Analytics 4 Event Tracking Utility
 * 
 * This module provides type-safe analytics tracking for the Habitos app.
 * All events are automatically sent to GA4 when gtag is available.
 * 
 * @see https://developers.google.com/analytics/devguides/collection/ga4
 */

export const GA_MEASUREMENT_ID = 'G-HKVXQT8XRY'

// ============================================
// CORE FUNCTIONS
// ============================================

/** Check if gtag is available (client-side only) */
const isGtagAvailable = (): boolean => 
  typeof window !== 'undefined' && typeof window.gtag === 'function'

/** Track page view */
export const pageview = (url: string, title?: string) => {
  if (!isGtagAvailable()) return
  window.gtag('config', GA_MEASUREMENT_ID, {
    page_path: url,
    page_title: title,
  })
}

/** Track custom event */
export const event = (action: string, params?: Record<string, unknown>) => {
  if (!isGtagAvailable()) return
  window.gtag('event', action, params)
}

/** Set user properties (persists across sessions) */
export const setUserProperties = (properties: Record<string, unknown>) => {
  if (!isGtagAvailable()) return
  window.gtag('set', 'user_properties', properties)
}

/** Set user ID for cross-device tracking */
export const setUserId = (userId: string | null) => {
  if (!isGtagAvailable()) return
  window.gtag('config', GA_MEASUREMENT_ID, {
    user_id: userId,
  })
}

// ============================================
// AUTH EVENTS
// ============================================

export const trackSignUp = (method: 'google' | 'email' | 'magic_link') => {
  event('sign_up', { method })
}

export const trackLogin = (method: 'google' | 'email' | 'magic_link') => {
  event('login', { method })
}

export const trackLogout = () => {
  event('logout')
  setUserId(null)
}

// ============================================
// HABIT EVENTS
// ============================================

export const trackHabitCreated = (params: {
  category?: string
  frequency: string
  has_reminder: boolean
}) => {
  event('habit_created', {
    habit_category: params.category || 'uncategorized',
    frequency: params.frequency,
    has_reminder: params.has_reminder,
  })
}

export const trackHabitCompleted = (params: {
  habit_id: string
  streak_count: number
  xp_earned: number
}) => {
  event('habit_completed', params)
}

export const trackHabitSkipped = (habit_id: string) => {
  event('habit_skipped', { habit_id })
}

export const trackHabitDeleted = (habit_id: string) => {
  event('habit_deleted', { habit_id })
}

// ============================================
// TASK EVENTS
// ============================================

export const trackTaskCreated = (params: {
  priority: 'high' | 'medium' | 'low'
  has_due_date: boolean
  has_time_slot: boolean
  is_recurring: boolean
}) => {
  event('task_created', params)
}

export const trackTaskCompleted = (params: {
  task_id: string
  priority: string
  xp_earned: number
  was_overdue: boolean
}) => {
  event('task_completed', params)
}

export const trackTaskDeleted = (task_id: string) => {
  event('task_deleted', { task_id })
}

// ============================================
// GOAL EVENTS
// ============================================

export const trackGoalCreated = (params: {
  goal_type: string
  target_date?: string
  milestone_count: number
}) => {
  event('goal_created', params)
}

export const trackGoalCompleted = (params: {
  goal_id: string
  days_to_complete: number
  xp_earned: number
}) => {
  event('goal_completed', params)
}

export const trackMilestoneCompleted = (params: {
  goal_id: string
  milestone_index: number
}) => {
  event('milestone_completed', params)
}

// ============================================
// JOURNAL EVENTS
// ============================================

export const trackJournalEntry = (params: {
  word_count: number
  mood?: string
  has_gratitude: boolean
  entry_type: 'daily' | 'reflection' | 'gratitude'
}) => {
  event('journal_entry', params)
}

// ============================================
// FOCUS TIMER EVENTS
// ============================================

export const trackFocusStart = (params: {
  duration_minutes: number
  session_type: 'pomodoro' | 'custom' | 'deep_work'
}) => {
  event('focus_session_start', params)
}

export const trackFocusComplete = (params: {
  duration_minutes: number
  completed: boolean
  interruptions: number
}) => {
  event('focus_session_complete', params)
}

export const trackFocusPause = (duration_minutes: number) => {
  event('focus_session_pause', { duration_minutes })
}

// ============================================
// SUBSCRIPTION & PAYMENT EVENTS
// ============================================

export const trackSubscriptionView = (plan_name: string) => {
  event('view_subscription', { plan_name })
}

export const trackSubscriptionStart = (params: {
  plan_name: string
  price: number
  billing_cycle: 'monthly' | 'yearly'
  coupon_used?: string
}) => {
  event('subscription_start', {
    ...params,
    currency: 'INR',
    value: params.price,
  })
  // Also track as purchase for GA4 ecommerce
  event('purchase', {
    transaction_id: `sub_${Date.now()}`,
    value: params.price,
    currency: 'INR',
    items: [{
      item_id: params.plan_name,
      item_name: `${params.plan_name} Plan`,
      item_category: 'subscription',
      price: params.price,
      quantity: 1,
    }],
  })
}

export const trackSubscriptionCancel = (params: {
  plan_name: string
  reason?: string
  days_subscribed: number
}) => {
  event('subscription_cancel', params)
}

export const trackPaymentFailed = (params: {
  plan_name: string
  error_type: string
}) => {
  event('payment_failed', params)
}

// ============================================
// GAMIFICATION EVENTS
// ============================================

export const trackLevelUp = (params: {
  new_level: number
  xp_earned: number
  total_xp: number
}) => {
  event('level_up', params)
}

export const trackBadgeEarned = (params: {
  badge_name: string
  badge_key: string
  badge_rarity: 'common' | 'rare' | 'epic' | 'legendary'
  xp_reward: number
  coin_reward: number
}) => {
  event('badge_earned', params)
}

export const trackStreakMilestone = (params: {
  streak_days: number
  habit_id: string
  reward_coins: number
}) => {
  event('streak_milestone', params)
}

export const trackCoinsSpent = (params: {
  amount: number
  item_type: string
  item_name: string
}) => {
  event('coins_spent', params)
}

// ============================================
// ENGAGEMENT EVENTS
// ============================================

export const trackShare = (params: {
  content_type: 'achievement' | 'streak' | 'progress' | 'referral'
  method: 'copy_link' | 'twitter' | 'whatsapp' | 'other'
}) => {
  event('share', params)
}

export const trackSearch = (search_term: string, results_count: number) => {
  event('search', { search_term, results_count })
}

export const trackNotificationClick = (notification_type: string) => {
  event('notification_click', { notification_type })
}

export const trackFeatureUsed = (feature_name: string) => {
  event('feature_used', { feature_name })
}

// ============================================
// ERROR TRACKING
// ============================================

export const trackError = (params: {
  error_type: string
  error_message: string
  page_path: string
}) => {
  event('app_error', params)
}

// ============================================
// ONBOARDING EVENTS
// ============================================

export const trackOnboardingStep = (params: {
  step_number: number
  step_name: string
  completed: boolean
}) => {
  event('onboarding_step', params)
}

export const trackOnboardingComplete = (total_time_seconds: number) => {
  event('onboarding_complete', { total_time_seconds })
}

export const trackOnboardingSkip = (step_number: number) => {
  event('onboarding_skip', { step_number })
}

// ============================================
// PAGE TIMING EVENTS
// ============================================

export const trackPageLoadTime = (params: {
  page_path: string
  load_time_ms: number
}) => {
  event('page_load_time', params)
}

// ============================================
// A/B TEST EVENTS
// ============================================

export const trackExperimentView = (params: {
  experiment_id: string
  variant_id: string
}) => {
  event('experiment_view', params)
}

export const trackExperimentConversion = (params: {
  experiment_id: string
  variant_id: string
  conversion_type: string
}) => {
  event('experiment_conversion', params)
}
