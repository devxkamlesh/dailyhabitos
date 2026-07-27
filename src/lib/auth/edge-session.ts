/**
 * Edge-safe session cookie verification
 *
 * Middleware runs on the edge runtime, where `node:crypto` and a Postgres driver
 * are both unavailable. This verifies the cookie's HMAC and expiry with Web
 * Crypto, which is enough to answer the only question middleware asks: does this
 * request go to /login, or through?
 *
 * It deliberately proves less than `validateSession`. It cannot detect a revoked
 * session, because that requires the database. Route handlers and server
 * components do the authoritative check, so a signed-out-everywhere cookie can
 * still route past middleware but cannot read or write anything.
 *
 * Keep the payload format in sync with lib/auth/session.ts.
 */

const VERSION = 'v1'

let cachedKey: CryptoKey | null = null

async function hmacKey(): Promise<CryptoKey> {
  if (cachedKey) return cachedKey

  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set and at least 32 characters')
  }

  cachedKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  )

  return cachedKey
}

// Returns ArrayBuffer rather than Uint8Array: with TypeScript's newer lib the
// generic Uint8Array<ArrayBufferLike> is not assignable to BufferSource, and
// crypto.subtle wants a plain buffer anyway.
function fromBase64Url(value: string): ArrayBuffer {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
  const binary = atob(padded)

  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

export interface EdgeSession {
  userId: string
  expiresAt: number
}

/**
 * Returns the claimed user, or null for anything malformed, expired, or
 * incorrectly signed. Never throws on bad input: a broken cookie is simply an
 * unauthenticated request.
 */
export async function verifySessionCookieEdge(value: string | undefined): Promise<EdgeSession | null> {
  if (!value) return null

  const parts = value.split('.')
  if (parts.length !== 5) return null

  const [version, userId, expiryRaw, token, signature] = parts
  if (version !== VERSION) return null

  const expiresAt = Number(expiryRaw)
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null

  try {
    const key = await hmacKey()
    // crypto.subtle.verify is constant-time, so there is no signature-prefix
    // timing leak to worry about here.
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(signature),
      new TextEncoder().encode(`${version}.${userId}.${expiryRaw}.${token}`)
    )

    return valid ? { userId, expiresAt } : null
  } catch {
    return null
  }
}
