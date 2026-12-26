'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Lock, Mail } from 'lucide-react'
import { safePath } from '@/lib/auth/safe-path'
import { useAuth } from '@/components/providers/AuthProvider'
import {
  AuthAlert,
  AuthField,
  AuthHeading,
  AuthSubmit,
  GoogleLogin,
  OAUTH_ERRORS,
} from '@/components/features/auth'

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const router = useRouter()
  const searchParams = useSearchParams()
  const { signIn } = useAuth()

  // Where they were going when they were asked to log in.
  const nextParam = searchParams.get('redirect')
  const justReset = searchParams.get('reset') === '1'
  const justVerified = searchParams.get('verified') === '1'

  // Set by /auth/callback and /api/auth/google when the OAuth flow fails.
  const errorCode = searchParams.get('error')
  const redirectError = errorCode
    ? (OAUTH_ERRORS[errorCode] ?? 'That did not work. Try again.')
    : null

  const next = safePath(nextParam)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError(null)

    const result = await signIn(email, password)

    if (!result.success) {
      setError(result.error ?? 'Wrong email or password.')
      setPending(false)
      return
    }

    if (result.needsCode) {
      router.push(`/login/code?redirect=${encodeURIComponent(next)}`)
      return
    }
    router.push(next)
    // Pages drawn on the server need to be drawn again for the person who just logged in.
    router.refresh()
  }

  return (
    <div className="space-y-7">
      <AuthHeading
        title="Welcome back"
        subtitle="Log in to your habits."
      />

      {justReset && (
        <AuthAlert tone="success" title="Password updated">
          Log in with your new password. Your other devices have been logged out.
        </AuthAlert>
      )}

      {justVerified && (
        <AuthAlert tone="success" title="Email confirmed">
          Thank you. You can log in now.
        </AuthAlert>
      )}

      {(error || redirectError) && (
        <AuthAlert tone="error">
          <span id="login-error">{error ?? redirectError}</span>
        </AuthAlert>
      )}

      <GoogleLogin label="Continue with Google" redirectTo={next} disabled={pending} />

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

        <AuthSubmit pending={pending} pendingLabel="Logging in...">
          Log in
        </AuthSubmit>
      </form>

      <p className="text-center text-sm text-foreground-muted">
        New here?{' '}
        {/* Not loaded ahead: after logging in it leads to the dashboard, and Next.js 16.5 leaves that answer open. */}
        <Link href="/signup" prefetch={false} className="font-medium text-primary transition-opacity hover:opacity-80">
          Create an account
        </Link>
      </p>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthHeading title="Welcome back" subtitle="Loading..." />}>
      <LoginForm />
    </Suspense>
  )
}
