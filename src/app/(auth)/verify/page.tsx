'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2, MailCheck, MailQuestion, ShieldAlert } from 'lucide-react'
import { AuthAlert, AuthHeading } from '@/components/features/auth'
import { useAuth } from '@/components/providers/AuthProvider'
import { api } from '@/lib/api/client'

type State = 'idle' | 'confirming' | 'confirmed' | 'failed'

function VerifyContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams.get('token')

  const { user, refresh } = useAuth()

  const [state, setState] = useState<State>(token ? 'confirming' : 'idle')
  const [message, setMessage] = useState<string | null>(null)
  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState<string | null>(null)

  // React runs effects twice while developing. The link only needs to be sent once.
  const attempted = useRef(false)

  useEffect(() => {
    if (!token || attempted.current) return
    attempted.current = true

    void api.auth.verifyEmail(token).then(async (result) => {
      setState(result.success ? 'confirmed' : 'failed')
      setMessage(result.error ?? null)
      // Clears the reminder in the app.
      if (result.success) await refresh()
    })
  }, [token, refresh])

  const handleResend = async () => {
    setResending(true)
    setResent(null)

    const result = await api.auth.resendVerification()
    setResent(result.success ? (result.data?.message ?? 'Confirmation email sent.') : (result.error ?? 'Could not send the email.'))
    setResending(false)
  }

  if (state === 'confirming') {
    return (
      <div className="space-y-7">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card">
          <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
        </div>
        <AuthHeading title="Confirming your email" subtitle="This only takes a moment." />
      </div>
    )
  }

  if (state === 'confirmed') {
    return (
      <div className="space-y-7">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent-success/25 bg-accent-success/10">
          <MailCheck className="h-6 w-6 text-accent-success" aria-hidden="true" />
        </div>

        <AuthHeading
          title="Email confirmed"
          subtitle="Thank you. You can carry on."
        />

        <button
          type="button"
          onClick={() => {
            router.push(user ? '/dashboard' : '/login?verified=1')
            router.refresh()
          }}
          className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          {user ? 'Open the app' : 'Log in'}
        </button>
      </div>
    )
  }

  if (state === 'failed') {
    return (
      <div className="space-y-7">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent-warning/25 bg-accent-warning/10">
          <ShieldAlert className="h-6 w-6 text-accent-warning" aria-hidden="true" />
        </div>

        <AuthHeading title="That link didn't work" subtitle={message ?? undefined} />

        {user ? (
          <>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
            >
              {resending ? 'Sending...' : 'Send a new link'}
            </button>
            {resent && <AuthAlert tone="info">{resent}</AuthAlert>}
          </>
        ) : (
          <Link
            href="/login"
            className="block w-full rounded-xl bg-primary py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Log in to send a new one
          </Link>
        )}
      </div>
    )
  }

  // No token: the post-signup "check your inbox" screen.
  return (
    <div className="space-y-7">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card">
        <MailQuestion className="h-6 w-6 text-primary" aria-hidden="true" />
      </div>

      <AuthHeading
        title="Confirm your email"
        subtitle={
          user?.email ? (
            <>
              We sent a confirmation link to{' '}
              <span className="font-medium text-foreground">{user.email}</span>. It expires in 24
              hours.
            </>
          ) : (
            'Open the confirmation link we emailed you. It expires in 24 hours.'
          )
        }
      />

      {user && (
        <>
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="w-full rounded-xl border border-border bg-background py-3 text-sm font-medium text-foreground transition-colors hover:bg-surface disabled:opacity-60"
          >
            {resending ? 'Sending...' : 'Resend confirmation email'}
          </button>
          {resent && <AuthAlert tone="info">{resent}</AuthAlert>}
        </>
      )}

      <p className="text-center text-sm text-foreground-muted">
        <Link href={user ? '/dashboard' : '/login'} className="font-medium text-primary hover:opacity-80">
          {user ? 'Skip for now' : 'Back to login'}
        </Link>
      </p>
    </div>
  )
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<AuthHeading title="Confirm your email" subtitle="Loading..." />}>
      <VerifyContent />
    </Suspense>
  )
}
