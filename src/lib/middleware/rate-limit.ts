/**
 * Limits how often something can be tried. Counted in the `rate_limit` table, so the limit holds across several
 * servers and restarts. If the database cannot be reached, each server counts for itself in memory.
 */

import type { NextRequest } from 'next/server'
import { isDatabaseConfigured, queryOne } from '@/lib/db/pg'

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  /** Milliseconds since 1970. */
  resetTime: number
  /** Seconds to wait, when not allowed. */
  retryAfter?: number
}

const MINUTE = 60
const HOUR = 60 * MINUTE

/** Requests from one address. Several people can share an address, so logging in is not too strict. */
const LIMITS = {
  default: { max: 60, seconds: MINUTE },
  api: { max: 100, seconds: MINUTE },
  /** Somebody filling in last month taps fast. */
  ticks: { max: 400, seconds: MINUTE },
  auth: { max: 20, seconds: 15 * MINUTE },
  signup: { max: 10, seconds: HOUR },
  /** Anything that sends an email or guesses at a password while logged in. */
  sensitive: { max: 10, seconds: HOUR },
}
export type LimitName = keyof typeof LIMITS

const memory = new Map<string, { hits: number; resetsAt: number }>()

function hitInMemory(key: string, seconds: number) {
  const now = Date.now()
  if (memory.size > 10_000) for (const [k, v] of memory) if (v.resetsAt <= now) memory.delete(k)
  if (memory.size > 10_000) memory.clear()
  const entry = memory.get(key)
  const next = entry && entry.resetsAt > now ? { ...entry, hits: entry.hits + 1 } : { hits: 1, resetsAt: now + seconds * 1000 }
  memory.set(key, next)
  return next
}

/** Counts one try and says whether it is still within `max` for this period. */
export async function hit(key: string, max: number, seconds: number): Promise<RateLimitResult> {
  let count: { hits: number; resetsAt: number } | null = null
  if (isDatabaseConfigured()) {
    try {
      // One statement, so tries that arrive together cannot slip past each other.
      const row = await queryOne<{ hits: number; resets_at: Date }>(
        `insert into rate_limit as r (key, resets_at) values ($1, now() + make_interval(secs => $2))
         on conflict (key) do update set
           hits      = case when r.resets_at <= now() then 1 else r.hits + 1 end,
           resets_at = case when r.resets_at <= now() then excluded.resets_at else r.resets_at end
         returning hits, resets_at`,
        [key, seconds]
      )
      if (row) count = { hits: row.hits, resetsAt: row.resets_at.getTime() }
    } catch (error) {
      console.error('Rate limit: counting in memory instead,', error instanceof Error ? error.message : error)
    }
  }
  const { hits, resetsAt } = count ?? hitInMemory(key, seconds)
  const allowed = hits <= max
  return {
    allowed,
    remaining: Math.max(0, max - hits),
    resetTime: resetsAt,
    retryAfter: allowed ? undefined : Math.max(1, Math.ceil((resetsAt - Date.now()) / 1000)),
  }
}

/**
 * The address a request came from, as set by the server in front of the app. `x-forwarded-for` is only used
 * when TRUSTED_PROXY_IPS names that server, because otherwise a visitor can write anything there.
 */
function requestAddress(request: NextRequest): string {
  const headers = request.headers
  const direct = headers.get('x-real-ip') ?? headers.get('cf-connecting-ip') ?? headers.get('x-vercel-forwarded-for')?.split(',')[0]
  const trusted = process.env.TRUSTED_PROXY_IPS?.split(',').map((ip) => ip.trim()) ?? []
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]
  const address = forwarded && direct && (trusted.includes('*') || trusted.includes(direct.trim())) ? forwarded : direct
  if (address && /^[0-9a-f.:]{3,45}$/i.test(address.trim())) return address.trim()
  return `browser:${(headers.get('user-agent') ?? 'unknown').slice(0, 200)}`
}

export async function rateLimit(request: NextRequest, name: LimitName = 'default'): Promise<RateLimitResult> {
  const { max, seconds } = LIMITS[name]
  // Off while developing, where pages reload all day.
  if (process.env.NODE_ENV === 'development') return { allowed: true, remaining: max, resetTime: Date.now() + seconds * 1000 }
  return hit(`${name}:${requestAddress(request)}`, max, seconds)
}

export function getRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': String(result.resetTime),
    ...(result.retryAfter && { 'Retry-After': String(result.retryAfter) }),
  }
}
