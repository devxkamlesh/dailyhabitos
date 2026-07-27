import { NextResponse, type NextRequest } from 'next/server'
import { verifySessionCookieEdge } from '@/lib/auth/edge-session'
import { sessionCookieName } from '@/lib/auth/session-name'

/**
 * Routing-level authentication.
 *
 * Self-hosted replacement for the Supabase version. Middleware runs on the edge
 * runtime, so it cannot open a database connection; it verifies the session
 * cookie's HMAC signature and expiry and nothing more. That is sufficient for
 * deciding where to send a request.
 *
 * WHAT MOVED, AND WHERE
 * The Supabase implementation also did two database lookups here. Both moved to
 * places that can actually reach the database:
 *
 *   * Ban enforcement -> lib/auth/service.ts validateSession(). A banned user now
 *     fails authentication on every API route, not only on page navigation, which
 *     is strictly stronger than before.
 *   * Feature-flag and plan gating -> src/app/(app)/layout.tsx, via
 *     featureFlagService.checkRouteAccess. It needs the feature_flag row and the
 *     user's subscription, so it has to run somewhere with a database connection.
 *     Middleware's only remaining part in that is forwarding the pathname on the
 *     `x-dhos-pathname` header, because a layout cannot otherwise see which page
 *     is being rendered.
 */

/**
 * Layouts do not receive the pathname, and reading it from a client hook would be
 * too late to prevent a render. Forwarding it as a request header is the supported
 * way to make it available to a server component.
 */
const PATHNAME_HEADER = 'x-dhos-pathname'

function forward(request: NextRequest): NextResponse {
  const headers = new Headers(request.headers)
  // set(), not append(): this unconditionally overwrites any value the client sent,
  // so the header cannot be spoofed to make the layout gate a different route than
  // the one actually being rendered.
  headers.set(PATHNAME_HEADER, request.nextUrl.pathname)
  return NextResponse.next({ request: { headers } })
}

const PUBLIC_ROUTES = ['/', '/about', '/contact', '/pricing', '/privacy', '/terms', '/banned']

const AUTH_ROUTES = ['/login', '/signup', '/reset-password', '/verify', '/forgot-password']

const PROTECTED_ROUTES = [
  '/dashboard',
  '/habits',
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
  '/my-roadmap',
  '/tasks',
  '/inventory',
  '/coming-soon',
]

const ADMIN_ROUTES = ['/admin']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isPublicRoute = PUBLIC_ROUTES.includes(pathname)
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route))
  const isProtectedRoute = PROTECTED_ROUTES.some((route) => pathname.startsWith(route))
  const isAdminRoute = ADMIN_ROUTES.some((route) => pathname.startsWith(route))
  const isApiRoute = pathname.startsWith('/api')
  const isStaticAsset = pathname.startsWith('/_next') || pathname.includes('.')

  // API routes authenticate themselves via validateAuth, which does the full
  // database-backed check. Routing them here would only duplicate a weaker one.
  if (isApiRoute || isStaticAsset || pathname === '/feature-disabled') {
    return NextResponse.next()
  }

  // Fail closed on a missing secret: without it no cookie can be verified, so
  // treating everyone as signed in would be the worst possible default.
  if (!process.env.SESSION_SECRET) {
    console.error('CRITICAL: SESSION_SECRET is not set; denying access to protected routes')

    if (isPublicRoute || isAuthRoute) return forward(request)

    if (isProtectedRoute || isAdminRoute) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('error', 'service_unavailable')
      return NextResponse.redirect(url)
    }

    return forward(request)
  }

  const session = await verifySessionCookieEdge(request.cookies.get(sessionCookieName())?.value)

  // Signed in, but on a sign-in page. Reset and forgot-password are exempt: a
  // signed-in user following a reset link should still reach the form.
  if (session && isAuthRoute) {
    if (pathname === '/reset-password' || pathname === '/forgot-password' || pathname === '/verify') {
      return forward(request)
    }

    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  if (!session && (isProtectedRoute || isAdminRoute)) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    // So the user lands where they were going after signing in.
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  return forward(request)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
