import { NextResponse, type NextRequest } from 'next/server'
import { verifySessionCookieEdge } from '@/lib/auth/edge-session'
import { sessionCookieName } from '@/lib/auth/session-name'

/**
 * Sends logged-out visitors to the login page and logged-in ones past it.
 *
 * It only checks that the cookie was made by us and has not run out, because it cannot reach the database. A
 * session that was ended from another device is caught by the app layout, which sends it to /auth/expired. Every
 * API route checks the session in the database itself.
 */

/** Layouts are not told which page they are for, so this says it. */
const PATHNAME_HEADER = 'x-habitos-path'

function forward(request: NextRequest): NextResponse {
  const headers = new Headers(request.headers)
  headers.set(PATHNAME_HEADER, request.nextUrl.pathname + request.nextUrl.search)
  return NextResponse.next({ request: { headers } })
}

const PUBLIC_ROUTES = ['/', '/about', '/contact', '/privacy', '/terms', '/banned']

const AUTH_ROUTES = ['/login', '/signup', '/reset-password', '/verify', '/forgot-password']

const PROTECTED_ROUTES = [
  '/dashboard',
  '/habits',
  '/analytics',
  '/journal',
  '/settings',
  '/profile',
  '/streak',
  '/history',
  '/feedback',
  '/achievements',
  '/focus',
  '/notifications',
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
  if (isApiRoute || isStaticAsset) {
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
    url.search = ''
    return NextResponse.redirect(url)
  }

  if (!session && (isProtectedRoute || isAdminRoute)) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    // So the user lands where they were going after signing in.
    url.search = ''
    url.searchParams.set('redirect', pathname + request.nextUrl.search)
    return NextResponse.redirect(url)
  }

  return forward(request)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
