/**
 * Auth Provider Status API Route
 * GET /api/auth/provider-status - Get user's authentication provider and password status
 * 
 * Returns:
 * - provider: 'google' | 'email' | 'github' etc.
 * - hasPassword: boolean - whether user has set a password
 * - isOAuthOnly: boolean - whether user only uses OAuth (no password)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { rateLimit, getRateLimitHeaders } from '@/lib/middleware/rate-limit'

export async function GET(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = await rateLimit(request, 'api')
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    // Create Supabase client
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll() {
            // Read-only
          },
        },
      }
    )

    // Get user
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401, headers: getRateLimitHeaders(rateLimitResult) }
      )
    }

    // Check user identities to determine provider
    // Supabase stores all auth providers in user.identities array
    const identities = user.identities || []
    const providers = identities.map(identity => identity.provider)
    
    // Primary provider is usually the first one or the one in app_metadata
    const primaryProvider = user.app_metadata?.provider || providers[0] || 'email'
    
    // Check if user has password set
    // User has password if they have an email identity (which is created when they sign in with email/password)
    const hasEmailIdentity = identities.some(identity => identity.provider === 'email')
    
    // Check if user has any OAuth providers
    const hasOAuthProvider = providers.some(p => p !== 'email')
    
    // User has password if they have an email identity
    const hasPassword = hasEmailIdentity
    
    // OAuth-only users are those who:
    // 1. Have OAuth provider (google, github, etc.)
    // 2. Don't have email identity (which would indicate password auth)
    const isOAuthOnly = hasOAuthProvider && !hasEmailIdentity
    
    console.log('🔍 Provider status check:', {
      userId: user.id,
      email: user.email,
      identities: identities.map(i => ({ provider: i.provider, id: i.id })),
      providers,
      primaryProvider,
      hasEmailIdentity,
      hasOAuthProvider,
      hasPassword,
      isOAuthOnly
    })

    return NextResponse.json(
      {
        success: true,
        data: {
          provider: primaryProvider,
          providers: providers,
          hasPassword: hasPassword,
          isOAuthOnly: isOAuthOnly,
          hasEmailIdentity: hasEmailIdentity,
        },
      },
      { headers: getRateLimitHeaders(rateLimitResult) }
    )
  } catch (error) {
    console.error('Provider status error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get provider status' },
      { status: 500 }
    )
  }
}
