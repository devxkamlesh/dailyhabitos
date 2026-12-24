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
