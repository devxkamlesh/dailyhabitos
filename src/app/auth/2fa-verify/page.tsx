'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { TwoFactorValidation } from '@/components/features/settings/TwoFactorValidation'
import { createClient } from '@/lib/supabase/client'

export default function TwoFactorVerifyPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is logged in
    const checkAuth = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        // Not logged in, redirect to login
        router.push('/login')
        return
      }
      
      setLoading(false)
    }
    
    checkAuth()
  }, [router])

  const handleSuccess = () => {
    const next = searchParams.get('next') || '/dashboard'
    router.push(next)
    router.refresh()
  }

  const handleCancel = async () => {
    // Log out user and redirect to login
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (loading) {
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
