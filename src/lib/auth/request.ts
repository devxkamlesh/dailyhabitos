import type { NextRequest } from 'next/server'

/**
 * Best-effort client address, for rate-limit keys and session diagnostics.
 *
 * Behind Cloudflare then nginx, `CF-Connecting-IP` is the real client and the
 * leftmost `X-Forwarded-For` entry is the fallback. Both are attacker-controlled
 * on a direct hit, which is acceptable here: this is never used for an
 * authorisation decision.
 */
export function clientIp(request: NextRequest): string {
  const cloudflare = request.headers.get('cf-connecting-ip')
  if (cloudflare) return cloudflare.trim()

  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown'

  return request.headers.get('x-real-ip')?.trim() ?? 'unknown'
}

/** What to remember about the device that is logging in. */
export const deviceOf = (request: NextRequest) => ({ userAgent: request.headers.get('user-agent'), ip: clientIp(request) })

/**
 * True when a request that changes something came from one of our own pages. Cookies are already kept back from
 * other sites (SameSite=Lax); this is the second lock on the same door.
 */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return false
  try {
    const { host } = new URL(origin)
    return host === request.headers.get('host') || origin === new URL(process.env.NEXT_PUBLIC_APP_URL ?? '').origin
  } catch {
    return false
  }
}
