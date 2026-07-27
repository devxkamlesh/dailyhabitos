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

/**
 * Rejects state-changing requests that did not originate from this app.
 *
 * SameSite=Lax already stops a cross-site form POST carrying the session cookie;
 * this is the explicit second layer, and it also catches a request forged from
 * another subdomain.
 */
export function assertSameOrigin(request: NextRequest): string | null {
  const origin = request.headers.get('origin')
  if (!origin) return 'origin_required'

  const expected = process.env.NEXT_PUBLIC_APP_URL
  if (!expected) return null

  try {
    if (new URL(origin).origin !== new URL(expected).origin) return 'origin_mismatch'
  } catch {
    return 'origin_invalid'
  }

  return null
}
