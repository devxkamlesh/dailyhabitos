/**
 * Rate Limiting Middleware (V2 Schema)
 * Uses rate_limit_bucket table for distributed rate limiting
 * 
 * SECURITY FIX: Uses anon key only (no service key needed for rate limiting)
 * The rate_limit_bucket table has RLS policies that allow public access
 */

import { NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// In-memory store for rate limiting (fallback when DB unavailable)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

// Track last cleanup time to prevent memory leaks
let lastCleanupTime = Date.now()
const CLEANUP_INTERVAL_MS = 60 * 1000 // Cleanup every minute
const MAX_STORE_SIZE = 10000 // Maximum entries before forced cleanup

export interface RateLimitConfig {
  windowMs: number
  maxRequests: number
  keyPrefix?: string
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetTime: number
  retryAfter?: number
}

export const rateLimitConfigs: Record<string, RateLimitConfig> = {
  default: {
    windowMs: 60 * 1000,
    maxRequests: 60,
  },
  auth: {
    windowMs: 15 * 60 * 1000,
    maxRequests: 10,
    keyPrefix: 'auth',
  },
  api: {
    windowMs: 60 * 1000,
    maxRequests: 100,
    keyPrefix: 'api',
  },
  sensitive: {
    windowMs: 60 * 60 * 1000,
    maxRequests: 5,
    keyPrefix: 'sensitive',
  },
}

function getClientId(request: NextRequest): string {
  // SECURITY FIX: Only trust x-forwarded-for from known proxies
  // In production, configure TRUSTED_PROXY_IPS environment variable
  // with comma-separated list of trusted proxy IPs (e.g., Cloudflare, Vercel)
  const trustedProxies = process.env.TRUSTED_PROXY_IPS?.split(',').map(ip => ip.trim()) || []
  
  // Get the connecting IP (last hop before our server)
  // In Vercel/Cloudflare, this is typically set correctly
  const connectingIp = request.headers.get('x-real-ip') || 
                       request.headers.get('cf-connecting-ip') || // Cloudflare
                       request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() // Vercel
  
  // Only use x-forwarded-for if we have trusted proxies configured
  // and the connecting IP is from a trusted proxy
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor && trustedProxies.length > 0 && connectingIp) {
    // Check if the request came through a trusted proxy
    if (trustedProxies.includes(connectingIp) || trustedProxies.includes('*')) {
      // Take the leftmost (original client) IP from x-forwarded-for
      const clientIp = forwardedFor.split(',')[0].trim()
      // Basic IP validation (IPv4 or IPv6)
      if (isValidIp(clientIp)) {
        return clientIp
      }
    }
  }

  // Use x-real-ip if available (typically set by reverse proxies)
  const realIp = request.headers.get('x-real-ip')
  if (realIp && isValidIp(realIp)) {
    return realIp
  }
  
  // Cloudflare's connecting IP header
  const cfIp = request.headers.get('cf-connecting-ip')
  if (cfIp && isValidIp(cfIp)) {
    return cfIp
  }

  // Fallback: Use a hash of user-agent + accept-language
  // This is less reliable but better than nothing
  const userAgent = request.headers.get('user-agent') || 'unknown'
  const acceptLang = request.headers.get('accept-language') || 'unknown'
  return `fingerprint:${hashString(`${userAgent}-${acceptLang}`).slice(0, 32)}`
}

/**
 * Basic IP address validation (IPv4 and IPv6)
 */
function isValidIp(ip: string): boolean {
  // IPv4 pattern
  const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/
  // IPv6 pattern (simplified)
  const ipv6Pattern = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/
  
  if (ipv4Pattern.test(ip)) {
    // Validate each octet is 0-255
    const octets = ip.split('.').map(Number)
    return octets.every(o => o >= 0 && o <= 255)
  }
  
  return ipv6Pattern.test(ip)
}

/**
 * Simple string hash for fingerprinting
 */
function hashString(str: string): string {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16)
}

/**
 * Database-backed rate limiting using rate_limit_bucket table (V2)
 * Uses token bucket algorithm
 * 
 * SECURITY: Uses anon key only - rate_limit_bucket table has public RLS policies
 * This is intentional as rate limiting doesn't require elevated privileges
 */
async function checkRateLimitDistributed(
  key: string,
  config: RateLimitConfig
): Promise<RateLimitResult | null> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    // SECURITY FIX: Only use anon key for rate limiting (no service key needed)
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseKey) {
      console.warn('Rate limiting: Supabase not configured, using in-memory fallback')
      return null
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const now = new Date()
    const nowMs = now.getTime()
    
    // V2: Token bucket parameters
    const maxTokens = config.maxRequests
    const refillIntervalSeconds = Math.floor(config.windowMs / 1000)
    const refillRate = maxTokens // Refill all tokens per window
    const expiresAt = new Date(nowMs + config.windowMs * 2) // Expire after 2 windows

    // Get current bucket
    const { data: bucket, error: fetchError } = await supabase
      .from('rate_limit_bucket')
      .select('tokens, last_refill, max_tokens')
      .eq('key', key)
      .single()

    if (fetchError && fetchError.code !== 'PGRST116') {
      // Log but don't fail - fall back to in-memory
      console.error('Rate limit fetch error:', fetchError)
      return null
    }

    // Calculate tokens based on token bucket algorithm
    if (bucket) {
      const lastRefillMs = new Date(bucket.last_refill).getTime()
      const elapsedSeconds = (nowMs - lastRefillMs) / 1000
      const tokensToAdd = Math.floor(elapsedSeconds / refillIntervalSeconds) * refillRate
      const currentTokens = Math.min(bucket.max_tokens, bucket.tokens + tokensToAdd)
      
      if (currentTokens > 0) {
        // Consume a token
        const newTokens = currentTokens - 1
        const shouldRefill = tokensToAdd > 0
        
        await supabase
          .from('rate_limit_bucket')
          .update({ 
            tokens: newTokens,
            last_refill: shouldRefill ? now.toISOString() : bucket.last_refill,
            expires_at: expiresAt.toISOString()
          })
          .eq('key', key)

        return {
          allowed: true,
          remaining: newTokens,
          resetTime: lastRefillMs + refillIntervalSeconds * 1000,
        }
      } else {
        // No tokens available
        const resetTime = lastRefillMs + refillIntervalSeconds * 1000
        return {
          allowed: false,
          remaining: 0,
          resetTime,
          retryAfter: Math.ceil((resetTime - nowMs) / 1000),
        }
      }
    }

    // Create new bucket with full tokens minus 1 (for this request)
    await supabase
      .from('rate_limit_bucket')
      .upsert({
        key,
        tokens: maxTokens - 1,
        last_refill: now.toISOString(),
        max_tokens: maxTokens,
        refill_rate: refillRate,
        refill_interval_seconds: refillIntervalSeconds,
        expires_at: expiresAt.toISOString(),
      }, { onConflict: 'key' })

    return {
      allowed: true,
      remaining: maxTokens - 1,
      resetTime: nowMs + config.windowMs,
    }
  } catch (error) {
    console.error('Rate limit distributed check failed:', error)
    return null
  }
}

function checkRateLimitInMemory(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now()

  // MEMORY LEAK FIX: Cleanup old entries periodically and enforce size limits
  if (now - lastCleanupTime > CLEANUP_INTERVAL_MS || rateLimitStore.size > MAX_STORE_SIZE) {
    cleanupRateLimitStore()
    lastCleanupTime = now
  }

  let entry = rateLimitStore.get(key)

  if (!entry || now > entry.resetTime) {
    entry = {
      count: 0,
      resetTime: now + config.windowMs,
    }
  }

  entry.count++
  rateLimitStore.set(key, entry)

  // SECURITY: In-memory fallback uses stricter limits (50% of normal)
  // This prevents abuse when distributed rate limiting is unavailable
  const effectiveMaxRequests = Math.ceil(config.maxRequests * 0.5)
  const remaining = Math.max(0, effectiveMaxRequests - entry.count)
  const allowed = entry.count <= effectiveMaxRequests

  return {
    allowed,
    remaining,
    resetTime: entry.resetTime,
    retryAfter: allowed ? undefined : Math.ceil((entry.resetTime - now) / 1000),
  }
}

export async function checkRateLimit(
  request: NextRequest,
  config: RateLimitConfig = rateLimitConfigs.default
): Promise<RateLimitResult> {
  const clientId = getClientId(request)
  const key = config.keyPrefix ? `${config.keyPrefix}:${clientId}` : clientId

  // Try distributed rate limiting first
  const distributedResult = await checkRateLimitDistributed(key, config)
  if (distributedResult) {
    return distributedResult
  }

  // Fall back to in-memory
  return checkRateLimitInMemory(key, config)
}

export async function rateLimit(
  request: NextRequest,
  configName: keyof typeof rateLimitConfigs = 'default'
): Promise<RateLimitResult> {
  // Skip rate limiting in development
  if (process.env.NODE_ENV === 'development') {
    return { allowed: true, remaining: 999, resetTime: Date.now() + 60000 }
  }
  const config = rateLimitConfigs[configName]
  return checkRateLimit(request, config)
}

export function rateLimitSync(
  request: NextRequest,
  configName: keyof typeof rateLimitConfigs = 'default'
): RateLimitResult {
  const config = rateLimitConfigs[configName]
  const clientId = getClientId(request)
  const key = config.keyPrefix ? `${config.keyPrefix}:${clientId}` : clientId
  return checkRateLimitInMemory(key, config)
}

export function getRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': result.resetTime.toString(),
  }

  if (result.retryAfter) {
    headers['Retry-After'] = result.retryAfter.toString()
  }

  return headers
}

/**
 * Cleanup expired entries from the in-memory rate limit store
 * MEMORY LEAK FIX: Also enforces maximum store size
 */
export function cleanupRateLimitStore(): void {
  const now = Date.now()
  const entries = Array.from(rateLimitStore.entries())
  
  // Remove expired entries
  let removedCount = 0
  for (const [key, entry] of entries) {
    if (now > entry.resetTime) {
      rateLimitStore.delete(key)
      removedCount++
    }
  }

  // If still over limit, remove oldest entries
  if (rateLimitStore.size > MAX_STORE_SIZE) {
    const sortedEntries = Array.from(rateLimitStore.entries())
      .sort((a, b) => a[1].resetTime - b[1].resetTime)
    
    const toRemove = rateLimitStore.size - MAX_STORE_SIZE + 1000 // Remove extra 1000 for buffer
    for (let i = 0; i < toRemove && i < sortedEntries.length; i++) {
      rateLimitStore.delete(sortedEntries[i][0])
      removedCount++
    }
  }

  if (removedCount > 0) {
    console.log(`Rate limit cleanup: removed ${removedCount} entries, ${rateLimitStore.size} remaining`)
  }
}

if (typeof setInterval !== 'undefined') {
  setInterval(cleanupRateLimitStore, 5 * 60 * 1000)
}
