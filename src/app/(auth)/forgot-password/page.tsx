'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Mail, MailCheck } from 'lucide-react'
import { AuthAlert, AuthField, AuthHeading, AuthSubmit } from '@/components/features/auth'
import { api } from '@/lib/api/client'

/**
 * Request a password reset link.
 *
 * The confirmation screen is shown whether or not the address has an account,
 * because the endpoint answers identically in both cases. Reporting "no such
 * account" here would be friendlier and would also hand anyone a way to test which
 * email addresses are registered.
 */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError(null)

    const result = await api.auth.resetPassword(email)

    // Only transport failures and rate limiting surface as errors here.
    if (!result.success) {
      setError(result.error ?? 'Could not send the reset link. Try again shortly.')
      setPending(false)
      return
    }

    setSent(true)
    setPending(false)
  }

  if (sent) {
    return (
      <div className="space-y-7">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card">
          <MailCheck className="h-6 w-6 text-primary" aria-hidden="true" />
        </div>

        <AuthHeading
          title="Check your inbox"
          subtitle={
            <>
              If an account exists for <span className="font-medium text-foreground">{email}</span>, a
              reset link is on its way.
            </>
          }
        />

        <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
          <p className="text-sm font-medium text-foreground">Next steps</p>
          <ol className="list-inside list-decimal space-y-1.5 text-sm text-foreground-muted">
            <li>Open the email and follow the link.</li>
            <li>Choose a new password.</li>
            <li>Sign in again.</li>
          </ol>
          <p className="text-xs text-foreground-muted">
            The link expires in 30 minutes and works once. Nothing yet? Check your spam folder.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => {
              setSent(false)
              setEmail('')
            }}
            className="flex-1 rounded-xl border border-border bg-background py-3 text-sm font-medium text-foreground transition-colors hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            Use another email
          </button>
          <Link
            href="/login"
            className="flex-1 rounded-xl bg-primary py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-7">
      <AuthHeading
        title="Reset your password"
        subtitle="Enter the email on your account and we'll send you a link."
        backTo="/login"
        backLabel="Back to sign in"
      />

      {error && <AuthAlert tone="error">{error}</AuthAlert>}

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
        />

        <AuthSubmit pending={pending} pendingLabel="Sending..." disabled={!email}>
          Send reset link
        </AuthSubmit>
      </form>
    </div>
  )
}
