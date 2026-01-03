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

    // Get user from session - this is the only required call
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

  // TODO: Implement API key validation against database
  // For now, return unauthorized
  return {
    success: false,
    error: 'Invalid API key',
    status: 401,
  }
}