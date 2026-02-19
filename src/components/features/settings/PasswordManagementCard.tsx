'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Lock, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export function PasswordManagementCard() {
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [isOAuthOnly, setIsOAuthOnly] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Get user info on mount
  useEffect(() => {
    const getUserInfo = async () => {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        
        if (user) {
          setUserEmail(user.email || '')
          
          // Check if user is OAuth-only (has google provider but no email provider)
          const identities = user.identities || []
          const hasGoogle = identities.some(i => i.provider === 'google')
          const hasEmail = identities.some(i => i.provider === 'email')
          
          console.log('🔍 PasswordManagementCard - User identities:', {
            email: user.email,
            identities: identities.map(i => ({ provider: i.provider, id: i.id })),
            hasGoogle,
            hasEmail
          })
          
          setIsOAuthOnly(hasGoogle && !hasEmail)
        }
      } catch (err) {
        console.error('Error getting user info:', err)
      } finally {
        setCheckingAuth(false)
      }
    }
    
    getUserInfo()
  }, [])

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password: newPassword })

      if (error) {
        console.error('Update password error:', error)
        setError(error.message || 'Failed to set password')
      } else {
        setSuccess(
          isOAuthOnly 
            ? 'Password set successfully! You can now sign in with email and password.'
            : 'Password updated successfully!'
        )
        setShowPasswordForm(false)
        setNewPassword('')
        setConfirmPassword('')
        
        // Update OAuth status after setting password
        if (isOAuthOnly) {
          setIsOAuthOnly(false)
        }
        
        // Trigger a refresh of the security overview with password status
        window.dispatchEvent(new CustomEvent('password-updated', { 
          detail: { hasPassword: true } 
        }))
      }
    } catch (err) {
      console.error('Set password error:', err)
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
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
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password (min 8 characters)"
                className="w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                required
                minLength={8}
                disabled={loading}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                Confirm Password
              </label>
              <input
                type="password"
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
