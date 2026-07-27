/**
 * Cookie name, isolated from the rest of the session module.
 *
 * Middleware runs on the edge runtime and cannot import anything that pulls in
 * `node:crypto`. lib/auth/session.ts does, so the name lives here where both the
 * edge and Node sides can read it without duplicating the string.
 */
export function sessionCookieName(): string {
  // The `__Host-` prefix pins the cookie to this exact origin and forbids a
  // Domain attribute, which shuts down subdomain cookie injection. It requires
  // Secure, so plain-http local development uses the unprefixed name.
  return process.env.NODE_ENV === 'production' ? '__Host-dhos_session' : 'dhos_session'
}
