/**
 * useAds Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 API/Data Fetching Layer
 *
 * Provides ad management with ad blocker detection and alternative monetization
 */

'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { api } from '@/lib/api/client'

type AdPlacement = 'dashboard' | 'habits' | 'analytics' | 'shop' | 'between_actions'
type AlternativeAction = 'share_social' | 'invite_friend' | 'complete_survey' | 'watch_promo' | 'rate_app'

interface Alternative {
  action: string
  coins: number
  description: string
  available: boolean
}

interface UseAdsReturn {
  // State
  adBlockerDetected: boolean
  adBlockerAction: 'warn' | 'block' | 'alternative' | 'ignore' | null
  alternatives: Alternative[]
  loading: boolean
  error: string | null

  // Methods
  checkAdRequired: (placement: AdPlacement) => Promise<{
    required: boolean
    adBlockerDetected?: boolean
    alternativeAvailable?: boolean
  } | null>
  recordImpression: (
    adType: string,
    placement: AdPlacement,
    options?: { adId?: string; adNetwork?: string; revenue?: number }
  ) => Promise<string | null>
  completeRewardedAd: (impressionId: string, durationSeconds: number) => Promise<number | null>
  completeAlternative: (
    actionType: AlternativeAction,
    verificationData?: Record<string, unknown>
  ) => Promise<number | null>
  detectAdBlocker: () => void
  refreshAlternatives: () => Promise<void>
}

export function useAds(): UseAdsReturn {
  const [adBlockerDetected, setAdBlockerDetected] = useState(false)
  const [adBlockerAction, setAdBlockerAction] = useState<'warn' | 'block' | 'alternative' | 'ignore' | null>(null)
  const [alternatives, setAlternatives] = useState<Alternative[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const detectionRan = useRef(false)

  // Ad blocker detection using multiple methods
  const detectAdBlocker = useCallback(() => {
    if (typeof window === 'undefined' || detectionRan.current) return
    detectionRan.current = true

    const runDetection = async () => {
      let detected = false

      // Method 1: Check for blocked ad element
      const testAd = document.createElement('div')
      testAd.innerHTML = '&nbsp;'
      testAd.className = 'adsbox ad-banner ad-placeholder pub_300x250'
      testAd.style.cssText = 'position:absolute;left:-9999px;width:300px;height:250px;'
      document.body.appendChild(testAd)

      await new Promise((resolve) => setTimeout(resolve, 100))

      if (testAd.offsetHeight === 0 || testAd.clientHeight === 0 || 
          window.getComputedStyle(testAd).display === 'none') {
        detected = true
      }
      testAd.remove()

      // Method 2: Check for blocked ad script
      if (!detected) {
        try {
          const response = await fetch('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js', {
            method: 'HEAD',
            mode: 'no-cors',
          })
          // If we get here without error, ads might be allowed
          // But no-cors doesn't give us status, so we can't be sure
        } catch {
          detected = true
        }
      }

      // Method 3: Check for common ad blocker extensions
      if (!detected) {
        const adBlockerIndicators = [
          'AdBlock',
          'uBlock',
          'ABP',
          'Adguard',
        ]
        
        // Check for ad blocker CSS rules
        const testEl = document.createElement('div')
        testEl.className = 'ad-unit adsbox'
        document.body.appendChild(testEl)
        const computedStyle = window.getComputedStyle(testEl)
        if (computedStyle.display === 'none' || computedStyle.visibility === 'hidden') {
          detected = true
        }
        testEl.remove()
      }

      // Method 4: Bait file check
      if (!detected) {
        try {
          const baitUrl = '/ads/ad-banner.js' // This file doesn't exist but ad blockers might block it
          const response = await fetch(baitUrl, { method: 'HEAD' })
          // If blocked by ad blocker, this will throw or return blocked
        } catch {
          // Could be blocked or just 404 - not definitive
        }
      }

      setAdBlockerDetected(detected)

      // Report to server
      if (detected) {
        const result = await api.ads.reportBlocker(true)
        if (result.success && result.data) {
          setAdBlockerAction(result.data.action)
          
          // If showing alternatives, fetch them
          if (result.data.action === 'alternative') {
            await refreshAlternatives()
          }
        }
      }
    }

    runDetection()
  }, [])

  // Run detection on mount
  useEffect(() => {
    detectAdBlocker()
  }, [detectAdBlocker])

  // Refresh alternative actions
  const refreshAlternatives = useCallback(async () => {
    try {
      setLoading(true)
      const result = await api.ads.getAlternatives()
      if (result.success && result.data) {
        setAlternatives(result.data)
      }
    } catch (err) {
      console.error('Error fetching alternatives:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Check if ad is required for a placement
  const checkAdRequired = useCallback(
    async (placement: AdPlacement) => {
      try {
        setError(null)
        const result = await api.ads.checkRequired(placement)
        
        if (result.success && result.data) {
          // Update ad blocker state if detected
          if (result.data.adBlockerDetected) {
            setAdBlockerDetected(true)
          }
          return result.data
        }
        
        setError(result.error || 'Failed to check ad requirement')
        return null
      } catch (err) {
        setError('Failed to check ad requirement')
        console.error('Error checking ad:', err)
        return null
      }
    },
    []
  )

  // Record an ad impression
  const recordImpression = useCallback(
    async (
      adType: string,
      placement: AdPlacement,
      options?: { adId?: string; adNetwork?: string; revenue?: number }
    ): Promise<string | null> => {
      try {
        setError(null)
        const result = await api.ads.recordImpression(adType, placement, options)
        
        if (result.success && result.data) {
          return result.data.id
        }
        
        setError(result.error || 'Failed to record impression')
        return null
      } catch (err) {
        setError('Failed to record impression')
        console.error('Error recording impression:', err)
        return null
      }
    },
    []
  )

  // Complete a rewarded ad
  const completeRewardedAd = useCallback(
    async (impressionId: string, durationSeconds: number): Promise<number | null> => {
      try {
        setError(null)
        const result = await api.ads.completeRewarded(impressionId, durationSeconds)
        
        if (result.success && result.data) {
          return result.data.coinsAwarded
        }
        
        setError(result.error || 'Failed to complete ad')
        return null
      } catch (err) {
        setError('Failed to complete ad')
        console.error('Error completing ad:', err)
        return null
      }
    },
    []
  )

  // Complete an alternative action
  const completeAlternative = useCallback(
    async (
      actionType: AlternativeAction,
      verificationData?: Record<string, unknown>
    ): Promise<number | null> => {
      try {
        setError(null)
        const result = await api.ads.completeAlternative(actionType, verificationData)
        
        if (result.success && result.data) {
          // Refresh alternatives to update availability
          await refreshAlternatives()
          return result.data.coinsAwarded
        }
        
        setError(result.error || 'Failed to complete action')
        return null
      } catch (err) {
        setError('Failed to complete action')
        console.error('Error completing alternative:', err)
        return null
      }
    },
    [refreshAlternatives]
  )

  return {
    adBlockerDetected,
    adBlockerAction,
    alternatives,
    loading,
    error,
    checkAdRequired,
    recordImpression,
    completeRewardedAd,
    completeAlternative,
    detectAdBlocker,
    refreshAlternatives,
  }
}

/**
 * Ad Blocker Warning Component Hook
 * Returns props for showing ad blocker warning UI
 */
export function useAdBlockerWarning() {
  const { adBlockerDetected, adBlockerAction, alternatives } = useAds()

  const shouldShowWarning = adBlockerDetected && adBlockerAction === 'warn'
  const shouldShowAlternatives = adBlockerDetected && adBlockerAction === 'alternative'
  const shouldBlockFeature = adBlockerDetected && adBlockerAction === 'block'

  return {
    shouldShowWarning,
    shouldShowAlternatives,
    shouldBlockFeature,
    alternatives,
    message: shouldShowWarning
      ? 'We noticed you\'re using an ad blocker. Ads help us keep this app free. Please consider disabling it or upgrading to Pro.'
      : shouldShowAlternatives
      ? 'Complete one of these actions to continue using the app for free:'
      : shouldBlockFeature
      ? 'Please disable your ad blocker or upgrade to Pro to access this feature.'
      : null,
  }
}
