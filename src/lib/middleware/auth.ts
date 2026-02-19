/**
 * API Route Auth Middleware
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 3 Backend API Layers
 *
 * Layer 2: Authentication
 * - JWT Validation
 * - Session Management
 * - Token Revocation
 */

import { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { type AuthUser } from '@/lib/services/auth-service'

export interface AuthContext {
  user: AuthUser
  userId: string
  isAdmin: boolean
}

export interface AuthResult {
  success: boolean
  context?: AuthContext
  error?: string
  status?: number
}

/**
 * Validate authentication for API routes
 * Returns user context if authenticated, error otherwise
 * 
 * OPTIMIZED: Combined queries to reduce database round trips
 */
export async function validateAuth(request: NextRequest): Promise<AuthResult> {
  try {
    // Check for Bearer token in Authorization header (for API testing tools like Postman)
    const bearerToken = extractBearerToken(request)
    
    let supabase
    if (bearerToken) {
      // Use Bearer token authentication
      const { createClient } = await import('@supabase/supabase-js')
      supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          global: {
            headers: {
              Authorization: `Bearer ${bearerToken}`
            }
          }
        }
      )
    } else {
      // Use cookie-based authentication (default for browser requests)
      supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            getAll() {
              return request.cookies.getAll()
            },
            setAll() {
              // Read-only for validation
            },
          },
        }
      )
    }

    // Get user from session - this is the only required call
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(bearerToken || undefined)

    if (error || !user) {
      return {
        success: false,
        error: 'Unauthorized',
        status: 401,
      }
    }

    // SECURITY: Validate JWT expiry explicitly
    // Supabase validates this, but we add explicit check for defense in depth
    if (bearerToken) {
      try {
        const payload = JSON.parse(Buffer.from(bearerToken.split('.')[1], 'base64').toString())
        const exp = payload.exp
        
        if (exp && exp * 1000 < Date.now()) {
          console.warn('Expired JWT token detected:', { userId: user.id, exp })
          return {
            success: false,
            error: 'Token expired',
            status: 401,
          }
        }
      } catch (jwtError) {
        // If we can't parse JWT, let Supabase handle it
        console.error('JWT parsing error:', jwtError)
      }
    }

    // Return minimal context - skip extra DB calls for performance
    // Full user data can be fetched lazily when needed
    return {
      success: true,
      context: {
        user: {
          id: user.id,
          email: user.email || '',
          fullName: user.user_metadata?.full_name || null,
          avatarUrl: user.user_metadata?.avatar_url || null,
          plan: 'free' as const, // Default, can be fetched when needed
          isAdmin: false, // Default, can be checked when needed
          createdAt: user.created_at || new Date().toISOString(),
        },
        userId: user.id,
        isAdmin: false, // Default for regular auth - use validateAdminAuth for admin checks
      },
    }
  } catch (error) {
    console.error('Auth validation error:', error)
    return {
      success: false,
      error: 'Authentication failed',
      status: 500,
    }
  }
}

/**
 * Validate admin access for API routes
 * FIXED: Actually queries the database for is_admin status instead of relying on validateAuth
 */
export async function validateAdminAuth(
  request: NextRequest
): Promise<AuthResult> {
  try {
    // Create Supabase client with request cookies
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll() {
            // Read-only for validation
          },
        },
      }
    )

    // Get user from session
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
      return {
        success: false,
        error: 'Unauthorized',
        status: 401,
      }
    }

    // CRITICAL: Actually query the database for admin status (V2 schema)
    // V2: role_key instead of role, no is_active, uses expires_at
    const { data: adminRole, error: adminError } = await supabase
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .or('expires_at.is.null,expires_at.gt.now()')
      .limit(1)
      .single()

    if (adminError && adminError.code !== 'PGRST116') {
      console.error('Error fetching admin status:', adminError)
      return {
        success: false,
        error: 'Failed to verify admin status',
        status: 500,
      }
    }

    const isAdmin = !!adminRole

    if (!isAdmin) {
      return {
        success: false,
        error: 'Admin access required',
        status: 403,
      }
    }

    return {
      success: true,
      context: {
        user: {
          id: user.id,
          email: user.email || '',
          fullName: user.user_metadata?.full_name || null,
          avatarUrl: user.user_metadata?.avatar_url || null,
          plan: 'free' as const,
          isAdmin: true,
          createdAt: user.created_at || new Date().toISOString(),
        },
        userId: user.id,
        isAdmin: true,
      },
    }
  } catch (error) {
    console.error('Admin auth validation error:', error)
    return {
      success: false,
      error: 'Authentication failed',
      status: 500,
    }
  }
}

/**
 * Extract bearer token from Authorization header
 */
export function extractBearerToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return null
  }
  return authHeader.slice(7)
}

/**
 * Validate API key for external integrations
 * API keys are hashed with SHA-256 and stored in the api_key table
 */
export async function validateApiKey(request: NextRequest): Promise<AuthResult> {
  const apiKey = request.headers.get('X-API-Key')

  if (!apiKey) {
    return {
      success: false,
      error: 'API key required',
      status: 401,
    }
  }

  // Validate API key format (should start with dhOS_ prefix)
  if (!apiKey.startsWith('dhOS_') || apiKey.length < 32) {
    return {
      success: false,
      error: 'Invalid API key format',
      status: 401,
    }
  }

  try {
    // Create service client for API key validation
    const { createClient } = await import('@supabase/supabase-js')
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Hash the API key for comparison
    const crypto = await import('crypto')
    const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex')

    // Look up the API key by hash
    const { data: apiKeyRecord, error } = await supabase
      .from('api_key')
      .select('id, user_id, name, scopes, rate_limit_per_minute, expires_at, is_active')
      .eq('key_hash', keyHash)
      .single()

    if (error || !apiKeyRecord) {
      return {
        success: false,
        error: 'Invalid API key',
        status: 401,
      }
    }

    // Check if key is active
    if (!apiKeyRecord.is_active) {
      return {
        success: false,
        error: 'API key is disabled',
        status: 401,
      }
    }

    // Check if key has expired
    if (apiKeyRecord.expires_at && new Date(apiKeyRecord.expires_at) < new Date()) {
      return {
        success: false,
        error: 'API key has expired',
        status: 401,
      }
    }

    // Log API key usage (async, don't wait)
    const endpoint = request.nextUrl.pathname
    const method = request.method
    const ipAddress = request.headers.get('x-forwarded-for')?.split(',')[0] || 
                      request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'

    // Log API key usage asynchronously (don't wait)
    Promise.resolve(supabase.from('api_key_usage_log').insert({
      api_key_id: apiKeyRecord.id,
      endpoint,
      method,
      ip_address: ipAddress,
      user_agent: userAgent,
    })).catch((err: Error) => console.error('API key usage log error:', err))

    // Return success with user context
    return {
      success: true,
      context: {
        user: {
          id: apiKeyRecord.user_id,
          email: '',
          fullName: null,
          avatarUrl: null,
          plan: 'free' as const,
          isAdmin: false,
          createdAt: new Date().toISOString(),
        },
        userId: apiKeyRecord.user_id,
        isAdmin: false,
      },
    }
  } catch (error) {
    console.error('API key validation error:', error)
    return {
      success: false,
      error: 'API key validation failed',
      status: 500,
    }
  }
}