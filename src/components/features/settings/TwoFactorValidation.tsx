'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'

interface TwoFactorValidationProps {
  onSuccess: (code?: string) => void
  onCancel?: () => void
  mode: 'login' | 'verify' | 'disable' | 'regenerate'
}

export function TwoFactorValidation({ onSuccess, onCancel, mode }: TwoFactorValidationProps) {
  const [code, setCode] = useState('')
  const [useBackupCode, setUseBackupCode] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Auto-focus input on mount
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    // Auto-submit when 6 digits entered (TOTP only)
    if (!useBackupCode && code.length === 6) {
      handleValidate()
    }
  }, [code, useBackupCode])

  const handleValidate = async () => {
    if (useBackupCode && !code.includes('-')) {
      setError('Backup codes must be in format: XXXX-XXXX')
      return
    }

    if (!useBackupCode && code.length !== 6) {
      setError('Please enter a 6-digit code')
      return
    }

    setLoading(true)
    setError('')

    try {
      // For regenerate mode, just validate and pass code to parent
      if (mode === 'regenerate') {
        onSuccess(code)
        return
      }

      const endpoint = mode === 'login' 
        ? '/api/auth/2fa/validate'
        : mode === 'verify'
        ? '/api/auth/2fa/verify'
        : '/api/auth/2fa/disable'

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })

      const result = await response.json()

      if (!result.success) {
        setError(result.error || 'Invalid code. Please try again.')
        setCode('')
        inputRef.current?.focus()
        return
      }

      onSuccess(code)
    } catch (err) {
      setError('Network error. Please try again.')
      setCode('')
    } finally {
      setLoading(false)
    }
  }

  const getTitle = () => {
    switch (mode) {
      case 'login':
        return 'Two-Factor Authentication'
      case 'verify':
        return 'Verify Your Code'
      case 'disable':
        return 'Disable Two-Factor Authentication'
      case 'regenerate':
        return 'Verify to Regenerate Backup Codes'
    }
  }

  const getDescription = () => {
    switch (mode) {
      case 'login':
        return 'Enter the 6-digit code from your authenticator app to continue:'
      case 'verify':
        return 'Enter the 6-digit code from your authenticator app to complete setup:'
      case 'disable':
        return 'Enter your 6-digit code to confirm disabling 2FA:'
      case 'regenerate':
        return 'Enter your 6-digit code to regenerate backup codes:'
    }
  }

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader>
        <CardTitle>{getTitle()}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-gray-600 dark:text-gray-400 text-sm">
          {getDescription()}
        </p>

        {!useBackupCode ? (
          <Input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, '')
              setCode(value)
              setError('')
            }}
            error={error}
            className="text-center text-2xl tracking-widest font-mono"
            disabled={loading}
            autoComplete="off"
          />
        ) : (
          <Input
            ref={inputRef}
            type="text"
            placeholder="XXXX-XXXX"
            value={code}
            onChange={(e) => {
              let value = e.target.value.toUpperCase().replace(/[^A-F0-9-]/g, '')
              // Auto-format backup code
              if (value.length === 4 && !value.includes('-')) {
                value = value + '-'
              }
              if (value.length <= 9) {
                setCode(value)
                setError('')
              }
            }}
            error={error}
            className="text-center text-xl tracking-wider font-mono"
            disabled={loading}
            autoComplete="off"
          />
        )}

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
            <p className="text-red-800 dark:text-red-200 text-sm">{error}</p>
          </div>
        )}

        <div className="flex gap-3">
          <Button 
            onClick={handleValidate} 
            disabled={loading || code.length === 0}
            className="flex-1"
          >
            {loading ? <LoadingSpinner /> : 'Verify'}
          </Button>
          {onCancel && (
            <Button variant="outline" onClick={onCancel} disabled={loading}>
              Cancel
            </Button>
          )}
        </div>

        <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
          <button
            type="button"
            onClick={() => {
              setUseBackupCode(!useBackupCode)
              setCode('')
              setError('')
              setTimeout(() => inputRef.current?.focus(), 100)
            }}
            className="text-sm text-primary hover:underline"
            disabled={loading}
          >
            {useBackupCode ? 'Use authenticator code instead' : 'Use backup code instead'}
          </button>
        </div>

        {mode === 'login' && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
            <p className="text-blue-800 dark:text-blue-200 text-xs">
              💡 Tip: Codes refresh every 30 seconds. If a code doesn't work, wait for the next one.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
