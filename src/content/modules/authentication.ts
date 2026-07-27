import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'authentication',
  title: 'Authentication',
  summary: 'The highest-signal backend module. Where you store the token and why is the question behind every question.',
  track: 'backend',
  badge: 'AU',
  sections: [
    section('Mechanisms', [
      t(
        'session',
        'Session',
        'Server stores the session, the browser holds only an opaque id in a cookie. Revocation is instant because the server owns the record. The default correct answer for a browser app.',
      ),
      t(
        'jwt',
        'JWT',
        'A signed token carrying its own claims, verified without a database lookup. Great for service-to-service and short-lived access; weak for browser sessions because you cannot revoke it before expiry.',
        { difficulty: 'intermediate' },
      ),
      t(
        'oauth',
        'OAuth',
        'Delegated authorisation. Authorization Code with PKCE is the flow to use: redirect to the provider, receive a one-time code, exchange it server-side for tokens. OpenID Connect layers identity on top.',
        { difficulty: 'intermediate', minutes: 25 },
      ),
      t(
        'access-token',
        'Access Token',
        'Short-lived credential (minutes) sent with each request to prove authorisation. Keep it out of localStorage; memory or an HttpOnly cookie only.',
      ),
      t(
        'refresh-token',
        'Refresh Token',
        'Long-lived credential used once to mint a new access token. Store it HttpOnly, scope it to the refresh path, and rotate on every use so a stolen token is detectable by reuse.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Credentials', [
      t(
        'password-hashing',
        'Password Hashing',
        'Never store or encrypt passwords: hash them with a slow, salted, memory-hard function. Argon2id is the current recommendation, bcrypt is acceptable. Compare in constant time.',
      ),
      t(
        'bcrypt',
        'bcrypt',
        'Adaptive hash with a built-in salt and a tunable cost factor (12 or higher today). Note the 72-byte input limit, which is why long passphrases should be pre-hashed or Argon2 used instead.',
      ),
      t(
        'two-factor',
        'TOTP two-factor',
        'A shared secret plus the current time window produces a six-digit code. Store the secret encrypted, allow one window of clock drift, rate limit attempts, and issue single-use recovery codes.',
        { difficulty: 'advanced' },
      ),
    ]),
    section('Browser attack surface', [
      t(
        'cookies',
        'Cookies',
        'HttpOnly stops JavaScript reading the value, Secure forces HTTPS, SameSite limits cross-site sending, and `__Host-` prefixes lock the cookie to one origin path. Get these four right and most session attacks fail.',
      ),
      t(
        'csrf',
        'CSRF',
        'A different site makes the browser send an authenticated request. Defend with SameSite cookies plus a per-session token or a strict Origin check on state-changing methods. Bearer tokens in headers are not automatically sent, so they are not CSRF-prone.',
        { difficulty: 'intermediate' },
      ),
      t(
        'cors',
        'CORS',
        'A browser rule, not a security boundary: it governs which origins may read a cross-origin response. Credentialed requests cannot use `*`, and preflight OPTIONS negotiates methods and headers. It never protects the server from a non-browser client.',
        { difficulty: 'intermediate' },
      ),
      t(
        'xss',
        'XSS and token storage',
        'Injected script runs with your origin, so anything JavaScript can read is compromised, including localStorage. Escape output, avoid dangerouslySetInnerHTML, set a Content-Security-Policy, and keep session tokens in HttpOnly cookies.',
        { difficulty: 'intermediate' },
      ),
      t(
        'rbac',
        'Authorization and RBAC',
        'Authentication is who you are, authorisation is what you may do. Enforce on the server for every request, check ownership as well as role, and remember that hiding a button is not access control (IDOR).',
        { difficulty: 'intermediate' },
      ),
    ]),
  ],
});
