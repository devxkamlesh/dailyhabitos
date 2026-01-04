/**
 * Cron Job Authentication Middleware
 * 
 * SECURITY: Validates cron job requests with:
 * 1. Bearer token verification (CRON_SECRET)
 * 2. IP whitelist validation (for known cron providers)
 * 3. User-Agent validation (optional)
 */

import { NextRequest } from 'next/server'

// Allowed IPs for cron job providers
// Add your cron provider IPs here (Vercel Cron, GitHub Actions, etc.)
const ALLOWED_CRON_IPS = [
  // Vercel Cron IPs (add actual IPs from Vercel docs)
  // '76.76.21.0/24',
  // GitHub Actions IPs (add if using GitHub Actions for cron)
  // Localhost for development
  '127.0.0.1',
  '::1',
  'localhost',
]

// Allowed User-Agents for cron providers
const ALLOWED_CRON_USER_AGENTS = [
  'vercel-cron',
  'github-actions',
  // Add your cron provider user agents
]

export interface CronAuthResult {
  success: boolean
  error?: string
}

/**
 * Get client IP from request
 */
function getClientIP(request: NextRequest): string {
  // Check various headers for the real IP
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim()
  }
  
  const realIp = request.headers.get('x-real-ip')
  if (realIp) {
    return realIp
  }
  
  const cfConnectingIp = request.headers.get('cf-connecting-ip')
  if (cfConnectingIp) {
    return cfConnectingIp
  }
  
  return 'unknown'
}

/**
 * Check if IP is in allowed list
 * Supports exact match and CIDR notation (basic)
 */
function isIPAllowed(ip: string): boolean {
  // In production, you should implement proper CIDR matching
  // For now, we do exact match and prefix match
  return ALLOWED_CRON_IPS.some(allowedIP => {
    if (allowedIP.includes('/')) {
      // Basic CIDR support - check prefix
      const prefix = allowedIP.split('/')[0].split('.').slice(0, 3).join('.')
      return ip.startsWith(prefix)
    }
    return ip === allowedIP
  })
}

/**
 * Verify cron secret from Authorization header
 */
function verifyCronSecret(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  
  if (!cronSecret) {
    console.error('CRON_SECRET not configured')
    return false
  }
  
  if (!authHeader) {
    return false
  }
  
  // Support both "Bearer <token>" and raw token
  const token = authHeader.startsWith('Bearer ') 
    ? authHeader.slice(7) 
    : authHeader
  
  // Use timing-safe comparison to prevent timing attacks
  if (token.length !== cronSecret.length) {
    return false
  }
  
  let result = 0
  for (let i = 0; i < token.length; i++) {
    result |= token.charCodeAt(i) ^ cronSecret.charCodeAt(i)
  }
  
  return result === 0
}

/**
 * Validate cron job request
 * 
 * @param request - The incoming request
 * @param options - Validation options
 * @returns CronAuthResult indicating success or failure
 */
export function validateCronRequest(
  request: NextRequest,
  options: {
    requireIPWhitelist?: boolean
    requireUserAgent?: boolean
  } = {}
): CronAuthResult {
  const { requireIPWhitelist = false, requireUserAgent = false } = options
  
  // 1. Always verify cron secret
  if (!verifyCronSecret(request)) {
    console.warn('Cron auth failed: Invalid or missing secret')
    return { success: false, error: 'Unauthorized' }
  }
  
  // 2. Optionally verify IP whitelist
  if (requireIPWhitelist) {
    const clientIP = getClientIP(request)
    if (!isIPAllowed(clientIP)) {
      console.warn(`Cron auth failed: IP not whitelisted - ${clientIP}`)
      return { success: false, error: 'Forbidden' }
    }
  }
  
  // 3. Optionally verify User-Agent
  if (requireUserAgent) {
    const userAgent = request.headers.get('user-agent') || ''
    const isValidAgent = ALLOWED_CRON_USER_AGENTS.some(
      allowed => userAgent.toLowerCase().includes(allowed.toLowerCase())
    )
    if (!isValidAgent) {
      console.warn(`Cron auth failed: Invalid User-Agent - ${userAgent}`)
      return { success: false, error: 'Forbidden' }
    }
  }
  
  return { success: true }
}

/**
 * Simple cron secret verification (backward compatible)
 */
export function verifyCronAuth(request: NextRequest): boolean {
  return verifyCronSecret(request)
}
