'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Lock, Mail, User } from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import {
  AuthAlert,
  AuthField,
  AuthHeading,
  AuthSubmit,
  GoogleLogin,
  MIN_PASSWORD_LENGTH,
  PasswordStrength,
} from '@/components/features/auth'

export default function SignupPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const router = useRouter()
  const { signUp } = useAuth()

  const tooShort = password.length > 0 && password.length < MIN_PASSWORD_LENGTH

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Choose a password of at least ${MIN_PASSWORD_LENGTH} characters.`)
      return
    }

    setPending(true)
    setError(null)

    const result = await signUp(email, password, fullName)

    if (!result.success) {
      setError(result.error ?? 'Could not create the account')
      setPending(false)
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="space-y-7">
      <AuthHeading
        title="Create your account"
        subtitle="Free, with no adverts."
      />

      {error && (
        <AuthAlert tone="error">
          <span id="signup-error">{error}</span>
        </AuthAlert>
      )}

      <GoogleLogin label="Sign up with Google" disabled={pending} />

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <AuthField
          label="Your name"
          type="text"
          value={fullName}
          onChange={setFullName}
          icon={User}
          placeholder="What should we call you?"
          autoComplete="name"
          required
          autoFocus
          disabled={pending}
        />

        <AuthField
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          icon={Mail}
          placeholder="you@example.com"
          autoComplete="email"
          required
          disabled={pending}
          invalid={Boolean(error)}
          errorId="signup-error"
        />

        <div className="space-y-2.5">
          <AuthField
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            icon={Lock}
            placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            disabled={pending}
            invalid={tooShort}
          />
          <PasswordStrength password={password} />
        </div>

        <AuthSubmit pending={pending} pendingLabel="Creating account...">
          Create account
        </AuthSubmit>

        <p className="text-xs leading-relaxed text-foreground-muted">
          By creating an account you agree to our{' '}
          <Link href="/terms" className="text-foreground underline decoration-border underline-offset-2">
            Terms
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="text-foreground underline decoration-border underline-offset-2">
            Privacy Policy
          </Link>
          .
        </p>
      </form>

      <p className="text-center text-sm text-foreground-muted">
        Already have an account?{' '}
        {/* Not loaded ahead: after logging in it leads to the dashboard, and Next.js 16.5 leaves that answer open. */}
        <Link href="/login" prefetch={false} className="font-medium text-primary transition-opacity hover:opacity-80">
          Log in
        </Link>
      </p>
    </div>
  )
}
