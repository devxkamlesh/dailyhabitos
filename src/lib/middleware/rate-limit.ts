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
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim()
  }

  const realIp = request.headers.get('x-real-ip')
  if (realIp) {
    return realIp
  }

  const userAgent = request.headers.get('user-agent') || 'unknown'
  const acceptLang = request.headers.get('accept-language') || 'unknown'
  return `${userAgent}-${acceptLang}`.slice(0, 64)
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
