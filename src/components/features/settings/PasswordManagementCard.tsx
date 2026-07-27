'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Lock, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { api } from '@/lib/api/client'

/** Matches the server-side floor in /api/auth/update-password. */
const MIN_PASSWORD_LENGTH = 10

export function PasswordManagementCard() {
  const { user, loading: authLoading } = useAuth()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  // Every account is email + password now: Google sign-in has not been
  // reimplemented on self-hosted auth, so there is no OAuth-only case to handle.
  const [isOAuthOnly, setIsOAuthOnly] = useState(false)
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const userEmail = user?.email ?? ''
  const checkingAuth = authLoading

  useEffect(() => {
    let cancelled = false

    // Asks the server rather than inspecting a client-side token: the client can
    // no longer see its own session, which is the point of the httpOnly cookie.
    fetch('/api/auth/provider-status', { credentials: 'same-origin' })
      .then((response) => response.json())
      .then((payload) => {
        if (!cancelled && payload?.success) {
          setIsOAuthOnly(Boolean(payload.data?.isOAuthOnly))
        }
      })
      .catch(() => undefined)

    return () => {
      cancelled = true
    }
  }, [])

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    // The current password is required whenever one exists, even though the session
    // already proves identity, so that a borrowed logged-in browser cannot be used
    // to lock the real owner out. A Google-only account has no password yet, so the
    // server accepts the first one on the strength of the session alone.
    const result = await api.auth.updatePassword(isOAuthOnly ? '' : currentPassword, newPassword)

    if (!result.success) {
      setError(result.error || 'Failed to update password')
    } else {
      setSuccess(result.data?.message || 'Password updated successfully.')
      setShowPasswordForm(false)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')

      window.dispatchEvent(
        new CustomEvent('password-updated', { detail: { hasPassword: true } })
      )
    }

    setLoading(false)
  }

  if (checkingAuth) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-primary" />
            Password Management
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-primary" />
          Password Management
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Success Message */}
        {success && (
          <div className="flex items-start gap-3 rounded-lg bg-green-500/10 border border-green-500/20 p-4">
            <CheckCircle className="h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-400 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-green-600 dark:text-green-400">
                Success!
              </p>
              <p className="text-xs text-green-600/80 dark:text-green-400/80 mt-1">
                {success}
              </p>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="flex items-start gap-3 rounded-lg bg-red-500/10 border border-red-500/20 p-4">
            <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                Error
              </p>
              <p className="text-xs text-red-600/80 dark:text-red-400/80 mt-1">
                {error}
              </p>
            </div>
          </div>
        )}

        {!showPasswordForm ? (
          <>
            {/* Description */}
            <div className="space-y-2">
              <p className="text-sm text-foreground">
                {isOAuthOnly ? (
                  <>
                    <strong>You signed in with Google.</strong> Set a password to enable password-based login as a backup method.
                  </>
                ) : (
                  <>
                    <strong>Password Protection Active.</strong> You can change your password anytime.
                  </>
                )}
              </p>
              <p className="text-xs text-foreground-muted">
                Email: <span className="font-mono">{userEmail}</span>
              </p>
            </div>

            {/* Action Button */}
            <Button
              onClick={() => setShowPasswordForm(true)}
              className="w-full"
              size="lg"
            >
              <Lock className="mr-2 h-4 w-4" />
              {isOAuthOnly ? 'Set Password' : 'Change Password'}
            </Button>

            {/* Info Box */}
            <div className="rounded-lg bg-primary/10 border border-primary/20 p-4">
              <p className="text-xs text-foreground-muted leading-relaxed">
                <strong className="text-foreground">💡 {isOAuthOnly ? 'Why set a password?' : 'Password Security'}</strong>
                <br />
                {isOAuthOnly ? (
                  <>
                    Setting a password gives you a backup way to sign in if you can't access your Google account.
                  </>
                ) : (
                  <>
                    Use a strong, unique password. We recommend at least 12 characters with a mix of letters, numbers, and symbols.
                  </>
                )}
              </p>
            </div>
          </>
        ) : (
          <form onSubmit={handleSetPassword} className="space-y-4">
            {/* Hidden for Google-only accounts: there is no current password to
                enter, and asking for one would make it impossible to set the first. */}
            {!isOAuthOnly && (
              <div>
                <label htmlFor="current-password" className="mb-2 block text-sm font-medium text-foreground">
                  Current Password
                </label>
                <input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password"
                  className="w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  required
                  disabled={loading}
                />
              </div>
            )}

            <div>
              <label htmlFor="new-password" className="mb-2 block text-sm font-medium text-foreground">
                New Password
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={`Enter new password (min ${MIN_PASSWORD_LENGTH} characters)`}
                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                required
                minLength={MIN_PASSWORD_LENGTH}
                disabled={loading}
              />
            </div>

            <div>
              <label htmlFor="confirm-password" className="mb-2 block text-sm font-medium text-foreground">
                Confirm Password
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                required
                disabled={loading}
              />
            </div>

            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={loading}
                className="flex-1"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isOAuthOnly ? 'Setting Password...' : 'Updating Password...'}
                  </>
                ) : (
                  isOAuthOnly ? 'Set Password' : 'Update Password'
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowPasswordForm(false)
                  setNewPassword('')
                  setConfirmPassword('')
                  setError('')
                }}
                disabled={loading}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
