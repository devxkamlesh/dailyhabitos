/**
 * Google sign-in, first-party.
 *
 * This used to be Supabase's `signInWithOAuth`, which meant the browser bounced
 * through zkkvrlelruhxvzluduhk.supabase.co and came back with a Supabase PKCE code.
 * Supabase Auth is gone, so this talks to Google directly and ends with our own
 * session cookie.
 *
 * Authorization Code flow with PKCE. PKCE is not strictly required for a
 * confidential client that keeps a secret server-side, but it costs one hash and it
 * closes the window where a leaked authorization code (browser history, a proxy
 * log, a referrer header) can be redeemed by anyone else.
 */

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'

/** Cookies that carry the flow's state across the redirect to Google and back. */
export const OAUTH_STATE_COOKIE = 'dhos_oauth_state'
export const OAUTH_VERIFIER_COOKIE = 'dhos_oauth_verifier'
export const OAUTH_RETURN_COOKIE = 'dhos_oauth_return'

/** Ten minutes is plenty for a consent screen and limits replay if one leaks. */
export const OAUTH_TTL_SECONDS = 600

export interface GoogleConfig {
  clientId: string
  clientSecret: string
  redirectUri: string
}

/**
 * Returns null when Google sign-in is not configured, so callers can hide the
 * button instead of offering one that 500s.
 */
export function googleConfig(): GoogleConfig | null {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  if (!clientId || !clientSecret) return null

  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || 'http://localhost:3000'

  return {
    clientId,
    clientSecret,
    // Must match an entry in Google Cloud Console → Credentials → Authorised
    // redirect URIs exactly, including scheme, port and trailing path.
    redirectUri: `${appUrl}/auth/callback`,
  }
}

function base64url(input: Buffer): string {
  return input.toString('base64url')
}

export interface OAuthStart {
  url: string
  state: string
  codeVerifier: string
}

export function buildAuthorizationUrl(config: GoogleConfig): OAuthStart {
  const state = base64url(randomBytes(32))
  const codeVerifier = base64url(randomBytes(32))
  const codeChallenge = base64url(createHash('sha256').update(codeVerifier).digest())

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    // No offline access or refresh token: we never call Google APIs on the user's
    // behalf, we only need to know who they are once. Asking for less means no
    // refresh token to store and leak.
    scope: 'openid email profile',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    // Lets a returning user pick an account rather than being silently signed in
    // as whoever the browser last used.
    prompt: 'select_account',
  })

  return { url: `${AUTHORIZE_URL}?${params.toString()}`, state, codeVerifier }
}

/** Constant-time state comparison, so a mismatch leaks nothing about the value. */
export function statesMatch(fromQuery: string | null, fromCookie: string | undefined): boolean {
  if (!fromQuery || !fromCookie) return false

  const a = Buffer.from(fromQuery)
  const b = Buffer.from(fromCookie)
  if (a.length !== b.length) return false

  return timingSafeEqual(a, b)
}

export interface GoogleIdentity {
  sub: string
  email: string
  emailVerified: boolean
  name: string | null
  picture: string | null
}

interface IdTokenClaims {
  iss?: string
  aud?: string
  sub?: string
  exp?: number
  email?: string
  email_verified?: boolean | string
  name?: string
  picture?: string
}

function decodeIdToken(idToken: string): IdTokenClaims | null {
  const parts = idToken.split('.')
  if (parts.length !== 3) return null

  try {
    return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as IdTokenClaims
  } catch {
    return null
  }
}

/**
 * Exchanges an authorization code for the user's identity.
 *
 * The ID token's signature is deliberately not verified. It was received directly
 * from Google's token endpoint over a TLS connection we initiated, authenticated
 * with our client secret; OpenID Connect explicitly permits skipping signature
 * validation in that case, because the transport already proves the issuer. The
 * claims that still matter are checked: `aud` must be our client (otherwise a token
 * minted for a different app would be accepted) and `exp` must be in the future.
 *
 * Fetching JWKS and verifying RS256 would be required if this token arrived from
 * the browser instead, as it did with Google One Tap.
 */
export async function exchangeCode(
  config: GoogleConfig,
  code: string,
  codeVerifier: string
): Promise<GoogleIdentity | null> {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: 'authorization_code',
      code_verifier: codeVerifier,
    }),
    cache: 'no-store',
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    console.error('[google-oauth] token exchange failed', response.status, detail.slice(0, 400))
    return null
  }

  const payload = (await response.json()) as { id_token?: string }
  if (!payload.id_token) {
    console.error('[google-oauth] token response had no id_token')
    return null
  }

  const claims = decodeIdToken(payload.id_token)
  if (!claims?.sub || !claims.email) return null

  if (claims.aud !== config.clientId) {
    console.error('[google-oauth] id_token aud mismatch')
    return null
  }

  if (claims.iss !== 'accounts.google.com' && claims.iss !== 'https://accounts.google.com') {
    console.error('[google-oauth] id_token iss mismatch', claims.iss)
    return null
  }

  if (typeof claims.exp === 'number' && claims.exp * 1000 <= Date.now()) {
    console.error('[google-oauth] id_token already expired')
    return null
  }

  return {
    sub: claims.sub,
    email: claims.email.toLowerCase(),
    // Google sends this as a boolean or the string "true" depending on the endpoint.
    emailVerified: claims.email_verified === true || claims.email_verified === 'true',
    name: claims.name ?? null,
    picture: claims.picture ?? null,
  }
}
