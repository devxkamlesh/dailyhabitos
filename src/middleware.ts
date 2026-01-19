import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Route group definitions
const PUBLIC_ROUTES = [
  '/',
  '/about',
  '/contact',
  '/pricing',
  '/privacy',
  '/terms',
  '/banned',
]

const AUTH_ROUTES = ['/login', '/signup', '/reset-password', '/verify', '/forgot-password']

const PROTECTED_ROUTES = [
  '/dashboard',
  '/calendar',
  '/habits',
  '/projects',
  '/analytics',
  '/journal',
  '/shop',
  '/settings',
  '/profile',
  '/streak',
  '/leaderboard',
  '/friends',
  '/social-leaderboard',
  '/feedback',
  '/achievements',
  '/focus',
  '/notifications',
  '/progress',
  '/subscription',
  '/coming-soon',
]

const ADMIN_ROUTES = ['/admin']

// Routes that can be controlled by feature flags
const FEATURE_FLAG_ROUTES = [
  '/dashboard',
  '/calendar',
  '/habits',
  '/focus',
  '/journal',
  '/streak',
  '/progress',
  '/achievements',
  '/shop',
  '/leaderboard',
  '/friends',
  '/social-leaderboard',
  '/profile',
  '/subscription',
  '/notifications',
  '/feedback',
  '/settings',
  '/coming-soon',
  '/projects',
]

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const pathname = request.nextUrl.pathname

  // Determine route type early for security decisions
  const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname === route)
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route))
  const isProtectedRoute = PROTECTED_ROUTES.some((route) => pathname.startsWith(route))
  const isAdminRoute = ADMIN_ROUTES.some((route) => pathname.startsWith(route))
  const isApiRoute = pathname.startsWith('/api')
  const isAuthCallback = pathname.startsWith('/auth/callback')
  const isFeatureDisabledPage = pathname === '/feature-disabled'
  const isStaticAsset = pathname.startsWith('/_next') || pathname.includes('.')

  // Check if env vars are available
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    // SECURITY FIX: Fail CLOSED for protected routes when env vars are missing
    // Only allow public routes and static assets to pass through
    console.error('CRITICAL: Missing Supabase environment variables in middleware')
    
    // Allow public routes, auth routes (login page), and static assets
    if (isPublicRoute || isAuthRoute || isStaticAsset || isFeatureDisabledPage) {
      return supabaseResponse
    }
    
    // SECURITY: Deny access to protected routes, admin routes, and API routes
    // Redirect to login with error message
    if (isProtectedRoute || isAdminRoute) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('error', 'service_unavailable')
      return NextResponse.redirect(url)
    }
    
    // For API routes, return 503 Service Unavailable
    if (isApiRoute) {
      return NextResponse.json(
        { success: false, error: 'Service temporarily unavailable' },
        { status: 503 }
      )
    }
    
    // Default: allow through for truly public content
    return supabaseResponse
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Route type checks already done above, reuse variables

  // Allow auth callback and feature-disabled page to pass through
  if (isAuthCallback || isFeatureDisabledPage) {
    return supabaseResponse
  }

  // Allow API routes to pass through (metrics recorded by individual routes)
  if (isApiRoute) {
    return supabaseResponse
  }

  // Redirect authenticated users away from auth pages
  // EXCEPT for password recovery mode or forgot password page
  if (user && isAuthRoute) {
    // Always allow password reset page (it will handle its own validation)
    // Always allow forgot password page (user might want to help someone else)
    if (pathname === '/reset-password' || pathname === '/forgot-password') {
      return supabaseResponse
    }
    
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  // Redirect unauthenticated users to login for protected routes
  if (!user && (isProtectedRoute || isAdminRoute)) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  // Check if user is banned (for protected routes)
  // SECURITY: Fail closed - if ban check fails, deny access for safety
  if (user && isProtectedRoute) {
    try {
      const { data: userData, error: banCheckError } = await supabase
        .from('user')
        .select('is_banned')
        .eq('id', user.id)
        .single()

      // If user record doesn't exist yet (new signup), allow access
      // PGRST116 = "no rows returned" which is expected for new users
      if (banCheckError && banCheckError.code !== 'PGRST116') {
        console.error('Ban check failed - denying access for safety:', banCheckError.code)
        const url = request.nextUrl.clone()
        url.pathname = '/login'
        url.searchParams.set('error', 'session_error')
        return NextResponse.redirect(url)
      }

      if (userData?.is_banned) {
        // Sign out the banned user
        await supabase.auth.signOut()
        
        const url = request.nextUrl.clone()
        url.pathname = '/banned'
        return NextResponse.redirect(url)
      }
    } catch (error) {
      console.error('Ban check exception - denying access for safety:', error)
      // SECURITY: Fail closed - deny access if ban check throws
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('error', 'session_error')
      return NextResponse.redirect(url)
    }
  }

  // Check feature flags for protected routes (only for authenticated users)
  if (user && isProtectedRoute) {
    const isFeatureFlagRoute = FEATURE_FLAG_ROUTES.some((route) => pathname === route)
    
    if (isFeatureFlagRoute) {
      try {
        // Get user's plan from v2 schema (uses plan_key directly)
        const { data: subscription } = await supabase
          .from('user_subscription')
          .select('plan_key')
          .eq('user_id', user.id)
          .eq('status', 'active')
          .single()

        const userPlan = subscription?.plan_key || 'free'

        // Check feature flag directly from table
        const { data: featureFlag } = await supabase
          .from('feature_flag')
          .select('is_enabled, required_plan, name, status, disabled_title, disabled_message')
          .eq('route', pathname)
          .single()

        if (featureFlag) {
          // Check if feature is disabled
          if (!featureFlag.is_enabled) {
            const url = request.nextUrl.clone()
            url.pathname = '/feature-disabled'
            url.searchParams.set('feature', featureFlag.name || pathname)
            url.searchParams.set('status', featureFlag.status || 'disabled')
            if (featureFlag.disabled_title) {
              url.searchParams.set('title', featureFlag.disabled_title)
            }
            if (featureFlag.disabled_message) {
              url.searchParams.set('message', featureFlag.disabled_message)
            }
            return NextResponse.redirect(url)
          }

          // Check plan requirements
          if (featureFlag.required_plan) {
            const planHierarchy: Record<string, number> = { free: 0, pro: 1, premium: 2 }
            const userPlanLevel = planHierarchy[userPlan] || 0
            const requiredPlanLevel = planHierarchy[featureFlag.required_plan] || 0

            if (userPlanLevel < requiredPlanLevel) {
              const url = request.nextUrl.clone()
              url.pathname = '/feature-disabled'
              url.searchParams.set('feature', featureFlag.name || pathname)
              url.searchParams.set('status', 'plan_required')
              url.searchParams.set('title', `${featureFlag.required_plan.charAt(0).toUpperCase() + featureFlag.required_plan.slice(1)} Feature`)
              url.searchParams.set('message', `Upgrade to ${featureFlag.required_plan.charAt(0).toUpperCase() + featureFlag.required_plan.slice(1)} to access this feature.`)
              url.searchParams.set('required_plan', featureFlag.required_plan)
              return NextResponse.redirect(url)
            }
          }
        }
      } catch (error) {
        // SECURITY FIX: Fail CLOSED when feature flag check fails
        // This prevents access to potentially restricted features during database outages
        console.error('Feature flag check failed - denying access for safety:', error)
        const url = request.nextUrl.clone()
        url.pathname = '/feature-disabled'
        url.searchParams.set('feature', pathname)
        url.searchParams.set('status', 'unavailable')
        url.searchParams.set('title', 'Feature Temporarily Unavailable')
        url.searchParams.set('message', 'This feature is temporarily unavailable. Please try again later.')
        return NextResponse.redirect(url)
      }
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
