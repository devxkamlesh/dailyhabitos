'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Lock, Mail } from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import {
  AuthAlert,
  AuthDivider,
  AuthField,
  AuthHeading,
  AuthSubmit,
  GoogleButton,
  OAUTH_ERRORS,
} from '@/components/features/auth'

/**
 * Sign in.
 *
 * Goes through the AuthProvider rather than calling /api/auth/login directly, so
 * the shared auth state updates in the same tick as the cookie is set. Calling the
 * endpoint directly used to leave the sidebar rendering a signed-out state until a
 * full page reload.
 *
 * Google sign-in is a plain link to /api/auth/google, which runs the OAuth code
 * flow against Google directly and ends with our own session cookie. It no longer
 * goes through Supabase.
 */
function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const router = useRouter()
  const searchParams = useSearchParams()
  const { signIn } = useAuth()

  // Middleware appends ?redirect= when it bounces an unauthenticated request, so
  // the user lands where they were going instead of always on the dashboard.
  const nextParam = searchParams.get('redirect')
  const justReset = searchParams.get('reset') === '1'
  const justVerified = searchParams.get('verified') === '1'

  // Set by /auth/callback and /api/auth/google when the OAuth flow fails.
  const errorCode = searchParams.get('error')
  const redirectError = errorCode
    ? (OAUTH_ERRORS[errorCode] ?? 'Sign-in failed. Please try again.')
    : null

  /**
   * Only same-origin relative paths are honoured. Redirecting to whatever `next`
   * contains would turn this page into an open redirect: a link to
   * /login?next=https://evil.example would bounce a freshly signed-in user
   * straight off the site.
   */
  const safeNext = nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
    ? nextParam
    : '/dashboard'

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError(null)

    const result = await signIn(email, password)

    if (!result.success) {
      setError(result.error ?? 'Incorrect email or password')
      setPending(false)
      return
    }

    router.push(safeNext)
    // Server components read the session on the server, so they need to re-render
    // with the new cookie.
    router.refresh()
  }

  return (
    <div className="space-y-7">
      <AuthHeading
        title="Welcome back"
        subtitle="Sign in to pick up where you left off."
      />

      {justReset && (
        <AuthAlert tone="success" title="Password updated">
          Sign in with your new password.
        </AuthAlert>
      )}

      {justVerified && (
        <AuthAlert tone="success" title="Email confirmed">
          Your address is verified. Sign in to continue.
        </AuthAlert>
      )}

      {(error || redirectError) && (
        <AuthAlert tone="error">
          <span id="login-error">{error ?? redirectError}</span>
        </AuthAlert>
      )}

      <GoogleButton label="Continue with Google" redirectTo={nextParam} disabled={pending} />

      <AuthDivider label="or" />

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <AuthField
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          icon={Mail}
          placeholder="you@example.com"
          autoComplete="email"
          required
          autoFocus
          disabled={pending}
          invalid={Boolean(error)}
          errorId="login-error"
        />

        <AuthField
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          icon={Lock}
          placeholder="Your password"
          autoComplete="current-password"
          required
          disabled={pending}
          invalid={Boolean(error)}
          errorId="login-error"
          action={
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-primary transition-opacity hover:opacity-80"
            >
              Forgot password?
            </Link>
          }
        />

        <AuthSubmit pending={pending} pendingLabel="Signing in...">
          Sign in
        </AuthSubmit>
      </form>

      <p className="text-center text-sm text-foreground-muted">
        New here?{' '}
        <Link href="/signup" className="font-medium text-primary transition-opacity hover:opacity-80">
          Create an account
        </Link>
      </p>
    </div>
  )
}

/**
 * useSearchParams needs a Suspense boundary, otherwise `next build` refuses to
 * prerender this route.
 */
export default function LoginPage() {
  return (
    <Suspense fallback={<AuthHeading title="Welcome back" subtitle="Loading..." />}>
      <LoginForm />
    </Suspense>
  )
}
