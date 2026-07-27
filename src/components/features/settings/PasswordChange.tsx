'use client'

import { useState } from 'react'
import { Lock, Eye, EyeOff, Check, AlertCircle, KeyRound } from 'lucide-react'

/** Matches the server-side floor in /api/settings/password. */
const MIN_LENGTH = 10

interface PasswordChangeProps {
  onChangePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ success: boolean; error?: string }>
  saving: boolean
}

export function PasswordChange({ onChangePassword, saving }: PasswordChangeProps) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess(false)

    if (newPassword.length < MIN_LENGTH) {
      setError(`Password must be at least ${MIN_LENGTH} characters`)
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)
    const result = await onChangePassword(currentPassword, newPassword)
    setLoading(false)

    if (result.success) {
      setSuccess(true)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setTimeout(() => setSuccess(false), 3000)
    } else {
      setError(result.error || 'Failed to change password')
    }
  }

  // Password strength indicator
  const getPasswordStrength = () => {
    if (!newPassword) return { level: 0, label: '', color: '' }
    if (newPassword.length < MIN_LENGTH) return { level: 1, label: 'Weak', color: 'bg-red-500' }
    if (newPassword.length < 12) return { level: 2, label: 'Fair', color: 'bg-yellow-500' }
    if (/[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword) && /[^A-Za-z0-9]/.test(newPassword)) {
      return { level: 4, label: 'Strong', color: 'bg-green-500' }
    }
    return { level: 3, label: 'Good', color: 'bg-blue-500' }
  }

  const strength = getPasswordStrength()

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
          <KeyRound className="h-5 w-5 text-amber-500" />
        </div>
        <div>
          <h3 className="text-sm font-medium text-foreground">Change Password</h3>
          <p className="text-xs text-foreground-muted mt-0.5">Update your account password</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="settings-current-password" className="text-xs font-medium text-foreground-muted">
            Current Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
            <input
              id="settings-current-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => { setCurrentPassword(e.target.value); setError('') }}
              className="w-full rounded-xl border border-border bg-surface pl-10 py-3 text-sm text-foreground placeholder:text-foreground-muted/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Enter your current password"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-foreground-muted">New Password</label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => { setNewPassword(e.target.value); setError('') }}
              className="w-full rounded-xl border border-border bg-surface pl-10 pr-10 py-3 text-sm text-foreground placeholder:text-foreground-muted/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Enter new password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          
          {/* Password Strength */}
          {newPassword && (
            <div className="space-y-1">
              <div className="flex gap-1">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      level <= strength.level ? strength.color : 'bg-foreground-muted/20'
                    }`}
                  />
                ))}
              </div>
              <p className="text-[10px] text-foreground-muted">
                Password strength: <span className={strength.level >= 3 ? 'text-green-500' : 'text-foreground-muted'}>{strength.label}</span>
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-foreground-muted">Confirm Password</label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); setError('') }}
              className="w-full rounded-xl border border-border bg-surface pl-10 py-3 text-sm text-foreground placeholder:text-foreground-muted/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Confirm new password"
            />
            {confirmPassword && newPassword === confirmPassword && (
              <Check className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500" />
            )}
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-500">
            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        
        {success && (
          <div className="flex items-center gap-2 rounded-xl bg-green-500/10 border border-green-500/20 p-3 text-sm text-green-500">
            <Check className="h-4 w-4" />
            Password changed successfully!
          </div>
        )}

        <button
          type="submit"
          disabled={loading || saving || !currentPassword || !newPassword || !confirmPassword}
          className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white transition-all hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading || saving ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  )
}
