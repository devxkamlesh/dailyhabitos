'use client'

import { Suspense, useEffect } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { pageview, setUserId, setUserProperties } from '@/lib/analytics'
import { useAuth } from '@/lib/hooks/use-auth'

/**
 * Inner component that uses useSearchParams (requires Suspense)
 */
function AnalyticsTracker() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { user } = useAuth()

  // Track page views on route change
  useEffect(() => {
    if (pathname) {
      // Build full URL with search params
      const url = searchParams?.toString()
        ? `${pathname}?${searchParams.toString()}`
        : pathname
      
      pageview(url)
    }
  }, [pathname, searchParams])

  // Set user ID when authenticated
  useEffect(() => {
    if (user?.id) {
      setUserId(user.id)
    } else {
      setUserId(null)
    }
  }, [user?.id])

  return null
}

/**
 * Analytics Provider Component
 * 
 * Automatically tracks:
 * - Page views on route changes
 * - User identification when logged in
 * - User properties (plan, level, etc.)
 * 
 * Add this to your app layout to enable automatic tracking.
 */
export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <AnalyticsTracker />
      </Suspense>
      {children}
    </>
  )
}

/**
 * Hook to set user properties from profile data
 * Call this after fetching user profile/plan data
 */
export function useSetUserAnalytics(profile: {
  plan?: string
  level?: number
  created_at?: string
} | null) {
  useEffect(() => {
    if (profile) {
      setUserProperties({
        user_plan: profile.plan || 'free',
        user_level: profile.level || 1,
        account_age_days: profile.created_at 
          ? Math.floor((Date.now() - new Date(profile.created_at).getTime()) / (1000 * 60 * 60 * 24))
          : 0,
      })
    }
  }, [profile])
}
