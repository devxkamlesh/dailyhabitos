'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { Lock, ArrowLeft, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'

function ResetPasswordContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const mode = searchParams.get('mode') // 'update' if coming from email link
  
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [verifyingLink, setVerifyingLink] = useState(true)
  const [hasValidSession, setHasValidSession] = useState(false)

  // Verify recovery session when page loads
  useEffect(() => {
    if (mode === 'update') {
      const verifySession = async () => {
        try {
          const supabase = createClient()
          
          // Check if there are hash tokens in the URL
          const hashParams = new URLSearchParams(window.location.hash.substring(1))
          const accessToken = hashParams.get('access_token')
          const refreshToken = hashParams.get('refresh_token')
          const tokenType = hashParams.get('type')
          
          console.log('🔍 Checking URL tokens:', { 
            hasAccessToken: !!accessToken,
            hasRefreshToken: !!refreshToken,
            type: tokenType
          })
          
          if (accessToken && tokenType === 'recovery') {
            console.log('✅ Found recovery tokens, setting session...')
            
            // Manually set the session using the tokens from the URL
            const { data, error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken || '',
            })
            
            if (error) {
              console.error('❌ Failed to set session:', error)
              setError('Failed to verify link. The link may have expired or been used already. Please request a new password reset email.')
              setHasValidSession(false)
            } else if (data.session) {
              console.log('✅ Session set successfully')
              setHasValidSession(true)
              
              // Clean up the URL hash
              window.history.replaceState(null, '', window.location.pathname + window.location.search)
            } else {
              console.error('❌ No session returned after setSession')
              setError('Failed to verify link. Please request a new password reset email.')
              setHasValidSession(false)
            }
          } else {
            console.log('ℹ️ No recovery tokens in URL')
            // No tokens in hash, check for existing session
            const { data: { session }, error } = await supabase.auth.getSession()
            
            console.log('📋 Existing session check:', { hasSession: !!session, error })
            
            if (error) {
              console.error('❌ Session error:', error)
              setError('Invalid or expired link. Please request a new password reset email.')
              setHasValidSession(false)
            } else if (!session) {
              setError('No active session found. Please request a new password reset email.')
              setHasValidSession(false)
            } else {
              console.log('✅ Valid existing session found')
              setHasValidSession(true)
            }
          }
        } catch (err) {
          console.error('❌ Session verification error:', err)
          setError('Failed to verify link. Please try again.')
          setHasValidSession(false)
        } finally {
          setVerifyingLink(false)
        }
      }
      
      verifySession()
    } else {
      setVerifyingLink(false)
    }
  }, [mode])

  // Update password
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    setLoading(true)
    setError('')

    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password })

      if (error) {
        console.error('Update password error:', error)
        setError(error.message || 'Failed to update password')
      } else {
        setSuccess(true)
        // Redirect to dashboard after 2 seconds
        setTimeout(() => {
          router.push('/dashboard')
        }, 2000)
      }
    } catch (err) {
      console.error('Password update error:', err)
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Show loading while verifying link
  if (mode === 'update' && verifyingLink) {
    return (
      <div className="w-full max-w-md">
        <div className="rounded-lg border border-border bg-card p-8">
          <div className="flex flex-col items-center gap-4 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <div>
              <h2 className="text-lg font-semibold">Verifying Link...</h2>
              <p className="text-sm text-foreground-muted mt-1">
                Please wait while we verify your password reset link.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Show error if link is invalid
  if (mode === 'update' && !hasValidSession && error) {
    return (
      <div className="w-full max-w-md">
        <Link 
          href="/login" 
          className="mb-6 inline-flex items-center gap-2 text-sm text-foreground-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to login
        </Link>

        <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-red-600 dark:text-red-400">
                Invalid or Expired Link
              </h2>
              <p className="text-sm text-red-600/80 dark:text-red-400/80 mt-2">
                {error}
              </p>
            </div>
          </div>
        </div>

        <Link
          href="/forgot-password"
          className="mt-4 block w-full rounded-lg bg-primary py-3 text-center font-medium text-white transition-colors hover:bg-primary/90"
        >
          Request New Reset Link
        </Link>
      </div>
    )
  }

  // Show password update form
  if (mode === 'update' && hasValidSession) {
    return (
      <div className="w-full max-w-md">
        <Link 
          href="/login" 
          className="mb-6 inline-flex items-center gap-2 text-sm text-foreground-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to login
        </Link>

        <div className="mb-6">
          <h1 className="text-2xl font-bold">Set Your Password</h1>
          <p className="text-foreground-muted mt-2">
            Choose a strong password for your account.
          </p>
        </div>

        {success ? (
          <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-6">
            <div className="flex items-start gap-3">
              <CheckCircle className="h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-400 mt-0.5" />
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-green-600 dark:text-green-400">
                  Password Updated!
                </h2>
                <p className="text-sm text-green-600/80 dark:text-green-400/80 mt-2">
                  Your password has been set successfully. Redirecting to dashboard...
                </p>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            {error && (
              <div className="flex items-start gap-3 rounded-lg bg-red-500/10 border border-red-500/20 p-4">
                <AlertCircle className="h-4 w-4 flex-shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-medium">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password (min 8 characters)"
                  className="w-full rounded-lg border border-border bg-background py-3 pl-10 pr-4 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  required
                  minLength={8}
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full rounded-lg border border-border bg-background py-3 pl-10 pr-4 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-primary py-3 font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating Password...
                </>
              ) : (
                'Set Password'
              )}
            </button>

            <div className="rounded-lg bg-primary/10 border border-primary/20 p-3">
              <p className="text-xs text-foreground-muted">
                💡 <strong>Password Requirements:</strong> At least 8 characters long. Use a mix of letters, numbers, and symbols for better security.
              </p>
            </div>
          </form>
        )}
      </div>
    )
  }

  // Default: This page is only for password updates from email links
  return (
    <div className="w-full max-w-md">
      <Link 
        href="/login" 
        className="mb-6 inline-flex items-center gap-2 text-sm text-foreground-muted hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to login
      </Link>

      <div className="rounded-lg border border-border bg-card p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 flex-shrink-0 text-primary mt-0.5" />
          <div className="flex-1">
            <h2 className="text-lg font-semibold">Password Reset Required</h2>
            <p className="text-sm text-foreground-muted mt-2">
              To reset your password, please go to Security Settings and click "Send Password Reset Email".
            </p>
          </div>
        </div>
      </div>

      <Link
        href="/settings/security"
        className="mt-4 block w-full rounded-lg bg-primary py-3 text-center font-medium text-white transition-colors hover:bg-primary/90"
      >
        Go to Security Settings
      </Link>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="w-full max-w-md">
        <div className="rounded-lg border border-border bg-card p-8">
          <div className="flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </div>
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  )
}
