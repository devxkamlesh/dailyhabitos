'use client'

import { Suspense, useEffect } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { pageview, setUserId } from '@/lib/analytics'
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
