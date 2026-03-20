'use client'

import { useEffect, useRef, useCallback } from 'react'
import { usePathname } from 'next/navigation'

const HEARTBEAT_INTERVAL = 300000 // 5 minutes (reduced from 30s for better performance)
const ACTIVITY_THROTTLE = 60000 // 1 minute between activity-triggered heartbeats

/**
 * HeartbeatProvider - Tracks user presence and activity
 * 
 * This is similar to how Google Analytics tracks users but simpler:
 * - Sends periodic heartbeats to track active sessions
 * - Tracks page views and current page
 * - Detects user activity (clicks, scrolls, keypresses)
 * - Handles tab visibility changes
 * 
 * Better than bots/crawlers because:
 * - Real-time data from actual users
 * - Lightweight (single API call)
 * - No external dependencies
 * - Privacy-friendly (no third-party tracking)
 */
export function HeartbeatProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const lastHeartbeat = useRef<number>(0)
  const lastActivity = useRef<number>(0)
  const isVisible = useRef<boolean>(true)

  const sendHeartbeat = useCallback(async (reason: string = 'interval') => {
    const now = Date.now()
    
    // Throttle heartbeats (allow some buffer before interval)
    if (now - lastHeartbeat.current < HEARTBEAT_INTERVAL - 30000) {
      return
    }
    
    lastHeartbeat.current = now

    try {
      await fetch('/api/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          page: pathname,
          reason,
          timestamp: new Date().toISOString(),
        }),
        // Use keepalive for reliability when page is closing
        keepalive: true,
      })
    } catch {
      // Silent fail - don't break the app
    }
  }, [pathname])

  // Send heartbeat on page change
  useEffect(() => {
    sendHeartbeat('pageview')
  }, [pathname, sendHeartbeat])

  // Periodic heartbeat
  useEffect(() => {
    const interval = setInterval(() => {
      if (isVisible.current) {
        sendHeartbeat('interval')
      }
    }, HEARTBEAT_INTERVAL)

    return () => clearInterval(interval)
  }, [sendHeartbeat])

  // Visibility change handler
  useEffect(() => {
    const handleVisibilityChange = () => {
      isVisible.current = document.visibilityState === 'visible'
      if (isVisible.current) {
        sendHeartbeat('focus')
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [sendHeartbeat])

  // Activity tracking (throttled)
  useEffect(() => {
    const handleActivity = () => {
      const now = Date.now()
      if (now - lastActivity.current < ACTIVITY_THROTTLE) return
      lastActivity.current = now
      sendHeartbeat('activity')
    }

    // Track meaningful interactions
    window.addEventListener('click', handleActivity, { passive: true })
    window.addEventListener('keydown', handleActivity, { passive: true })
    window.addEventListener('scroll', handleActivity, { passive: true })
    window.addEventListener('touchstart', handleActivity, { passive: true })

    return () => {
      window.removeEventListener('click', handleActivity)
      window.removeEventListener('keydown', handleActivity)
      window.removeEventListener('scroll', handleActivity)
      window.removeEventListener('touchstart', handleActivity)
    }
  }, [sendHeartbeat])

  // Send heartbeat before page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      // Use sendBeacon for reliability during page unload
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/heartbeat', JSON.stringify({
          page: pathname,
          reason: 'unload',
          timestamp: new Date().toISOString(),
        }))
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [pathname])

  return <>{children}</>
}
