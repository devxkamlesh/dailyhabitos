/**
 * IP Allowlist Middleware
 * 
 * Restricts admin access to specific IP addresses
 * Provides additional security layer for privileged accounts
 * 
 * Configuration:
 * - Set ADMIN_IP_ALLOWLIST environment variable
 * - Format: comma-separated IPs (e.g., "1.2.3.4,5.6.7.8")
 * - Supports CIDR notation (e.g., "192.168.1.0/24")
 * 
 * Usage:
 * ```typescript
 * const ipCheck = validateIPAllowlist(request)
 * if (!ipCheck.allowed) {
 *   return NextResponse.json({ error: ipCheck.error }, { status: 403 })
 * }
 * ```
 */

import { NextRequest } from 'next/server'

export interface IPAllowlistResult {
  allowed: boolean
  clientIP: string
  error?: string
}

/**
 * Extract client IP from request
 * Handles various proxy headers
 */
function getClientIP(request: NextRequest): string {
  // Check X-Forwarded-For (most common)
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    // Take first IP in chain (original client)
    return forwardedFor.split(',')[0].trim()
  }

  // Check X-Real-IP
  const realIP = request.headers.get('x-real-ip')
  if (realIP) {
    return realIP.trim()
  }

  // Check CF-Connecting-IP (Cloudflare)
  const cfIP = request.headers.get('cf-connecting-ip')
  if (cfIP) {
    return cfIP.trim()
  }

  // Fallback
  return 'unknown'
}

/**
 * Check if IP is in CIDR range
 * Supports IPv4 CIDR notation (e.g., 192.168.1.0/24)
 */
function isIPInCIDR(ip: string, cidr: string): boolean {
  // Simple IPv4 CIDR check
  const [range, bits] = cidr.split('/')
  
  if (!bits) {
    // Not CIDR notation, exact match
    return ip === range
  }

  const mask = ~(2 ** (32 - parseInt(bits)) - 1)
  
  const ipNum = ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet), 0)
  const rangeNum = range.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet), 0)
  
  return (ipNum & mask) === (rangeNum & mask)
}

/**
 * Validate if client IP is in allowlist
 * 
 * @param request - The incoming request
 * @returns IPAllowlistResult with allowed status and client IP
 */
export function validateIPAllowlist(request: NextRequest): IPAllowlistResult {
  const clientIP = getClientIP(request)

  // If no allowlist configured, allow all (disabled)
  const allowlist = process.env.ADMIN_IP_ALLOWLIST
  if (!allowlist || allowlist.trim() === '') {
    return {
      allowed: true,
      clientIP,
    }
  }

  // Parse allowlist (comma-separated)
  const allowedIPs = allowlist.split(',').map((ip) => ip.trim())

  // Check if client IP is in allowlist
  for (const allowedIP of allowedIPs) {
    if (allowedIP.includes('/')) {
      // CIDR notation
      if (isIPInCIDR(clientIP, allowedIP)) {
        return {
          allowed: true,
          clientIP,
        }
      }
    } else {
      // Exact match
      if (clientIP === allowedIP) {
        return {
          allowed: true,
          clientIP,
        }
      }
    }
  }

  // IP not in allowlist
  console.warn('Admin access denied - IP not in allowlist:', {
    clientIP,
    allowlist: allowedIPs,
    path: request.nextUrl.pathname,
  })

  return {
    allowed: false,
    clientIP,
    error: 'Access denied - IP not authorized',
  }
}

/**
 * Check if IP allowlist is enabled
 */
export function isIPAllowlistEnabled(): boolean {
  const allowlist = process.env.ADMIN_IP_ALLOWLIST
  return !!allowlist && allowlist.trim() !== ''
}

/**
 * Get configured allowlist (for debugging)
 * Returns sanitized list (last octet masked)
 */
export function getConfiguredAllowlist(): string[] {
  const allowlist = process.env.ADMIN_IP_ALLOWLIST
  if (!allowlist || allowlist.trim() === '') {
    return []
  }

  // Sanitize IPs for logging (mask last octet)
  return allowlist.split(',').map((ip) => {
    const trimmed = ip.trim()
    if (trimmed.includes('/')) {
      // CIDR notation
      const [range] = trimmed.split('/')
      const parts = range.split('.')
      parts[3] = 'xxx'
      return `${parts.join('.')}/...`
    } else {
      // Exact IP
      const parts = trimmed.split('.')
      parts[3] = 'xxx'
      return parts.join('.')
    }
  })
}
