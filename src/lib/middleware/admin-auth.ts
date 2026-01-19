/**
 * Centralized Admin Authentication Middleware
 * 
 * SECURITY: Provides consistent admin authentication across all admin endpoints
 * - Validates user authentication
 * - Checks admin role from user_admin_role table
 * - Enforces mandatory 2FA for admins
 * - Validates IP allowlist (if configured)
 * - Supports role-based access (super_admin, admin, moderator, support)
 * - Explicit expiration validation (not relying on DB time)
 * - Includes audit logging
 * 
 * SECURITY FIX: Added explicit expiration check to prevent privilege escalation
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { validateIPAllowlist, isIPAllowlistEnabled } from './ip-allowlist'

export type AdminRole = 'super_admin' | 'admin' | 'moderator' | 'support'

export interface AdminAuthContext {
  userId: string
  email: string
  role: AdminRole
  permissions: string[]
  expiresAt: string | null
}

export interface AdminAuthResult {
  success: boolean
  context?: AdminAuthContext
  error?: string
  status?: number
}

// Role hierarchy - higher index = more permissions
const ROLE_HIERARCHY: AdminRole[] = ['support', 'moderator', 'admin', 'super_admin']

// Valid admin roles for validation
const VALID_ADMIN_ROLES = new Set<string>(['super_admin', 'admin', 'moderator', 'support'])

/**
 * Check if a role has at least the required permission level
 */
function hasMinimumRole(userRole: AdminRole, requiredRole: AdminRole): boolean {
  const userLevel = ROLE_HIERARCHY.indexOf(userRole)
  const requiredLevel = ROLE_HIERARCHY.indexOf(requiredRole)
  return userLevel >= requiredLevel
}

/**
 * SECURITY: Validate role string is a valid admin role
 */
function isValidAdminRole(role: string): role is AdminRole {
  return VALID_ADMIN_ROLES.has(role)
}

/**
 * SECURITY FIX: Explicit expiration check using server time
 * Does not rely on database time which could have clock skew
 */
function isRoleExpired(expiresAt: string | null): boolean {
  if (!expiresAt) {
    return false // No expiration = never expires
  }
  
  const expirationDate = new Date(expiresAt)
  const now = new Date()
  
  // Add 1 minute buffer for clock skew
  return expirationDate.getTime() < now.getTime() - 60000
}

/**
 * Get service client for admin operations
 */
function getServiceClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  
  if (!url || !key) {
    throw new Error('Missing Supabase configuration for admin operations')
  }
  
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false }
  })
}

/**
 * Log admin authentication attempt for audit trail
 */
async function logAdminAuthAttempt(
  serviceClient: SupabaseClient,
  userId: string,
  success: boolean,
  role: string | null,
  reason: string,
  request: NextRequest
): Promise<void> {
  try {
    await serviceClient.from('audit_log').insert({
      actor_id: userId,
      actor_type: 'admin',
      action: 'admin_auth_attempt',
      target_type: 'admin_session',
      target_id: userId,
      metadata: {
        success,
        role,
        reason,
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        user_agent: request.headers.get('user-agent')?.slice(0, 200) || 'unknown',
        path: request.nextUrl.pathname,
        timestamp: new Date().toISOString(),
      }
    })
  } catch (error) {
    // Don't fail auth if logging fails, but log the error
    console.error('Failed to log admin auth attempt:', error)
  }
}

// Type for admin role query result
interface AdminRoleQueryResult {
  role_key: string
  expires_at: string | null
  granted_at: string
}

/**
 * Validate admin authentication and authorization
 * 
 * SECURITY FIX: 
 * - Explicit expiration validation (not relying on DB time)
 * - Role validation to prevent injection
 * - Audit logging for all attempts
 * - Mandatory 2FA enforcement for admins
 * 
 * @param request - The incoming request
 * @param requiredRole - Minimum role required (default: 'admin')
 * @returns AdminAuthResult with context or error
 */
export async function validateAdminAuth(
  request: NextRequest,
  requiredRole: AdminRole = 'admin'
): Promise<AdminAuthResult> {
  let userId: string | null = null
  let serviceClient: SupabaseClient | null = null

  try {
    // 0. Check IP allowlist (if enabled)
    if (isIPAllowlistEnabled()) {
      const ipCheck = validateIPAllowlist(request)
      if (!ipCheck.allowed) {
        console.warn('Admin access denied - IP not in allowlist:', {
          clientIP: ipCheck.clientIP,
          path: request.nextUrl.pathname,
        })
        return {
          success: false,
          error: 'Access denied - IP not authorized',
          status: 403,
        }
      }
    }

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

    // 1. Verify user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return {
        success: false,
        error: 'Unauthorized',
        status: 401,
      }
    }

    userId = user.id

    // 2. Get admin role using service client (bypasses RLS)
    serviceClient = getServiceClient()
    
    // SECURITY FIX: Fetch all role data and validate expiration in code
    // This prevents issues with database clock skew
    const { data: adminRoleData, error: roleError } = await serviceClient
      .from('user_admin_role')
      .select('role_key, expires_at, granted_at')
      .eq('user_id', user.id)
      .single()

    if (roleError && roleError.code !== 'PGRST116') {
      console.error('Admin role check error:', roleError)
      await logAdminAuthAttempt(serviceClient, userId, false, null, 'database_error', request)
      return {
        success: false,
        error: 'Failed to verify admin status',
        status: 500,
      }
    }

    // Cast to typed result
    const adminRole = adminRoleData as AdminRoleQueryResult | null

    // 3. Check if user has admin role
    if (!adminRole) {
      await logAdminAuthAttempt(serviceClient, userId, false, null, 'no_admin_role', request)
      return {
        success: false,
        error: 'Admin access required',
        status: 403,
      }
    }

    // 4. SECURITY: Check if admin has 2FA enabled (MANDATORY)
    const { data: twoFactorData } = await serviceClient
      .from('user_two_factor')
      .select('is_enabled, is_verified')
      .eq('user_id', user.id)
      .single()

    const has2FA = twoFactorData?.is_enabled && twoFactorData?.is_verified

    if (!has2FA) {
      console.warn(`Admin without 2FA attempted access: user ${userId}, role ${adminRole.role_key}`)
      await logAdminAuthAttempt(serviceClient, userId, false, adminRole.role_key, '2fa_required', request)
      return {
        success: false,
        error: '2FA_REQUIRED', // Special error code for frontend to handle
        status: 403,
      }
    }

    // 5. SECURITY FIX: Validate role string to prevent injection
    if (!isValidAdminRole(adminRole.role_key)) {
      console.error(`Invalid admin role detected: ${adminRole.role_key} for user ${userId}`)
      await logAdminAuthAttempt(serviceClient, userId, false, adminRole.role_key, 'invalid_role', request)
      return {
        success: false,
        error: 'Invalid admin role configuration',
        status: 403,
      }
    }

    const userRole = adminRole.role_key as AdminRole

    // 6. SECURITY FIX: Explicit expiration check (not relying on DB time)
    if (isRoleExpired(adminRole.expires_at)) {
      console.warn(`Expired admin role access attempt: user ${userId}, role ${userRole}, expired ${adminRole.expires_at}`)
      await logAdminAuthAttempt(serviceClient, userId, false, userRole, 'role_expired', request)
      return {
        success: false,
        error: 'Admin access has expired',
        status: 403,
      }
    }

    // 7. Check if user has required role level
    if (!hasMinimumRole(userRole, requiredRole)) {
      await logAdminAuthAttempt(serviceClient, userId, false, userRole, `insufficient_role_${requiredRole}`, request)
      return {
        success: false,
        error: `${requiredRole} access required`,
        status: 403,
      }
    }

    // 8. Get permissions from admin_role table
    const { data: roleData } = await serviceClient
      .from('admin_role')
      .select('permissions')
      .eq('key', userRole)
      .single()

    const permissions = Array.isArray(roleData?.permissions)
      ? roleData.permissions
      : []

    // Log successful admin auth
    await logAdminAuthAttempt(serviceClient, userId, true, userRole, 'success', request)

    return {
      success: true,
      context: {
        userId: user.id,
        email: user.email || '',
        role: userRole,
        permissions,
        expiresAt: adminRole.expires_at,
      },
    }
  } catch (error) {
    console.error('Admin auth error:', error)
    
    // Try to log the failure
    if (serviceClient && userId) {
      await logAdminAuthAttempt(serviceClient, userId, false, null, 'exception', request)
    }
    
    return {
      success: false,
      error: 'Authentication failed',
      status: 500,
    }
  }
}

/**
 * Create error response for failed admin auth
 */
export function adminAuthError(result: AdminAuthResult): NextResponse {
  return NextResponse.json(
    { success: false, error: result.error },
    { status: result.status || 403 }
  )
}

/**
 * Wrapper function for admin route handlers
 * Automatically handles auth and returns error response if unauthorized
 */
export async function withAdminAuth<T>(
  request: NextRequest,
  handler: (context: AdminAuthContext) => Promise<T>,
  requiredRole: AdminRole = 'admin'
): Promise<NextResponse | T> {
  const authResult = await validateAdminAuth(request, requiredRole)
  
  if (!authResult.success || !authResult.context) {
    return adminAuthError(authResult)
  }
  
  return handler(authResult.context)
}

/**
 * Check if user has specific permission
 */
export function hasPermission(context: AdminAuthContext, permission: string): boolean {
  // Super admin has all permissions
  if (context.role === 'super_admin') {
    return true
  }
  
  return context.permissions.includes(permission)
}

/**
 * Check if admin session is about to expire (within 24 hours)
 * Useful for showing warnings in admin UI
 */
export function isSessionExpiringSoon(context: AdminAuthContext): boolean {
  if (!context.expiresAt) {
    return false
  }
  
  const expirationDate = new Date(context.expiresAt)
  const now = new Date()
  const hoursUntilExpiry = (expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60)
  
  return hoursUntilExpiry > 0 && hoursUntilExpiry < 24
}
