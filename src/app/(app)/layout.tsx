import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/layout/AppShell'
import { HeartbeatProvider } from '@/components/providers/HeartbeatProvider'
import { AppLayoutClient } from '@/components/layout/AppLayoutClient'
import { RouteErrorBoundary } from '@/components/error/ErrorBoundary'
import { getCurrentUser } from '@/lib/auth/server'
import { featureFlagService } from '@/lib/services/feature-flag-service'

/**
 * Feature-flag and plan gating for every page in the (app) segment.
 *
 * This check used to live in middleware. Middleware runs on the edge runtime and
 * cannot open a database connection, and the decision needs two rows: the
 * feature_flag for the route, and the user's active subscription. So it moved here,
 * the closest place to the page that still runs on the server before anything
 * renders.
 *
 * Middleware supplies the pathname on `x-dhos-pathname`, because a layout is not
 * given the current route.
 *
 * This is a usability gate, not a security boundary. Someone who defeats it sees a
 * page shell; the data behind it is still gated per request by `checkPlanLimit` and
 * `validateAuth` in the API routes, which is where enforcement actually belongs.
 */
async function enforceRouteAccess(): Promise<void> {
  const headerList = await headers()
  const pathname = headerList.get('x-dhos-pathname')

  // No header means the request did not pass through middleware. Nothing to gate
  // against, and guessing a pathname would be worse than skipping the check.
  if (!pathname) return

  // Everything that touches a database goes in here. `redirect()` works by
  // throwing NEXT_REDIRECT, so it must be called AFTER the try block: catching it
  // would swallow the redirect and render the page anyway.
  let decision: Awaited<ReturnType<typeof featureFlagService.checkRouteAccess>> | null = null
  let banned = false

  try {
    const user = await getCurrentUser()

    // Unauthenticated requests never reach here: middleware redirects them to
    // /login first. Treated as a no-op rather than a redirect loop if it happens.
    if (!user) return

    banned = user.isBanned
    if (!banned) {
      decision = await featureFlagService.checkRouteAccess(pathname, user.id, user.plan)
    }
  } catch (error) {
    // A database hiccup must not take down every page in the app. Feature gating is
    // a usability nicety; the API routes behind each page still enforce auth and
    // plan limits per request, so failing open here does not grant access to data.
    console.error('[route-gate] skipped:', error instanceof Error ? error.message : error)
    return
  }

  if (banned) {
    redirect('/banned')
  }

  const access = decision
  if (!access || access.allowed) return

  const params = new URLSearchParams({
    feature: access.feature,
    status: access.reason,
  })

  if (access.reason === 'plan_required') {
    if (access.requiredPlan) params.set('required_plan', access.requiredPlan)
    params.set('message', `${access.feature} is available on a paid plan. Upgrade to unlock it.`)
  } else {
    params.set('message', `${access.feature} is temporarily unavailable.`)
  }

  redirect(`/feature-disabled?${params.toString()}`)
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await enforceRouteAccess()

  return (
    <RouteErrorBoundary>
      <HeartbeatProvider>
        <AppShell>
          <AppLayoutClient>{children}</AppLayoutClient>
        </AppShell>
      </HeartbeatProvider>
    </RouteErrorBoundary>
  )
}
