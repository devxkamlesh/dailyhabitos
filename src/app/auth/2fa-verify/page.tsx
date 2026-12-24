'use client'

import { Suspense, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { TwoFactorValidation } from '@/components/features/settings/TwoFactorValidation'
import { useAuth } from '@/components/providers/AuthProvider'

function TwoFactorVerify() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading, signOut } = useAuth()

  useEffect(() => {
    // The provider has already asked the server who this is; only redirect once
    // that answer has arrived, or a signed-in user gets bounced to /login on a
    // slow first paint.
    if (!loading && !user) {
      router.push('/login')
    }
  }, [loading, user, router])

  const handleSuccess = () => {
    const next = searchParams.get('next') || '/dashboard'
    router.push(next)
    router.refresh()
  }

  const handleCancel = async () => {
    await signOut()
    router.push('/login')
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-foreground-muted">Loading...</div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Two-Factor Authentication Required
          </h1>
          <p className="text-foreground-muted text-sm">
            Your account has 2FA enabled. Please enter your authentication code to continue.
          </p>
        </div>
        
        <TwoFactorValidation
          mode="login"
          onSuccess={handleSuccess}
          onCancel={handleCancel}
        />
      </div>
    </div>
  )
}

export default function TwoFactorVerifyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <TwoFactorVerify />
    </Suspense>
  )
}
