'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { KeyRound, Lock, ShieldAlert } from 'lucide-react'
import {
  AuthAlert,
  AuthField,
  AuthHeading,
  AuthSubmit,
  MIN_PASSWORD_LENGTH,
  PasswordStrength,
} from '@/components/features/auth'
import { api } from '@/lib/api/client'

function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const mismatch = confirmPassword.length > 0 && password !== confirmPassword

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Choose a password of at least ${MIN_PASSWORD_LENGTH} characters.`)
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setPending(true)
    setError(null)

    const result = await api.auth.confirmPasswordReset(token ?? '', password)

    if (!result.success) {
      setError(result.error ?? 'Could not update your password.')
      setPending(false)
      return
    }

    router.push('/login?reset=1')
  }

  // No token in the URL: someone opened /reset-password directly, or an email
  // client mangled the link.
  if (!token) {
    return (
      <div className="space-y-7">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent-warning/25 bg-accent-warning/10">
          <ShieldAlert className="h-6 w-6 text-accent-warning" aria-hidden="true" />
        </div>

        <AuthHeading
          title="This link is incomplete"
          subtitle="Open the newest link from your email again, or ask for a new one."
        />

        <div className="flex gap-3">
          <Link
            href="/forgot-password"
            className="flex-1 rounded-xl bg-primary py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Ask for a new link
          </Link>
          <Link
            href="/login"
            className="flex-1 rounded-xl border border-border bg-background py-3 text-center text-sm font-medium text-foreground transition-colors hover:bg-surface"
          >
            Back to login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-7">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card">
        <KeyRound className="h-6 w-6 text-primary" aria-hidden="true" />
      </div>

      <AuthHeading
        title="Choose a new password"
        subtitle="This logs you out on every device."
      />

      {error && (
        <AuthAlert tone="error">
          <span id="reset-error">{error}</span>
        </AuthAlert>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="space-y-2.5">
          <AuthField
            label="New password"
            type="password"
            value={password}
            onChange={setPassword}
            icon={Lock}
            placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoFocus
            disabled={pending}
            invalid={Boolean(error)}
            errorId="reset-error"
          />
          <PasswordStrength password={password} />
        </div>

        <AuthField
          label="Confirm password"
          type="password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          icon={Lock}
          placeholder="Type it again"
          autoComplete="new-password"
          required
          disabled={pending}
          invalid={mismatch}
          hint={mismatch ? 'Passwords do not match yet.' : undefined}
        />

        <AuthSubmit pending={pending} pendingLabel="Updating password...">
          Update password
        </AuthSubmit>
      </form>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthHeading title="Choose a new password" subtitle="Loading..." />}>
      <ResetPasswordForm />
    </Suspense>
  )
}
