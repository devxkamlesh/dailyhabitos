'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { TwoFactorSetup } from './TwoFactorSetup'
import { TwoFactorValidation } from './TwoFactorValidation'
import { BackupCodesDisplay } from './BackupCodesDisplay'

interface TwoFactorStatus {
  enabled: boolean
  verified: boolean
  backupCodesRemaining: number
  lastUsed: string | null
}

export function TwoFactorManagement() {
  const [status, setStatus] = useState<TwoFactorStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [showSetup, setShowSetup] = useState(false)
  const [showDisable, setShowDisable] = useState(false)
  const [showRegenerateBackup, setShowRegenerateBackup] = useState(false)
  const [newBackupCodes, setNewBackupCodes] = useState<string[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    fetchStatus()
  }, [])

  const fetchStatus = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/2fa/status')
      const result = await response.json()

      if (result.success) {
        setStatus(result.data)
      } else {
        setError('Failed to load 2FA status')
      }
    } catch (err) {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }

  const handleSetupComplete = () => {
    setShowSetup(false)
    fetchStatus()
  }

  const handleDisableSuccess = () => {
    setShowDisable(false)
    fetchStatus()
  }

  const handleRegenerateBackupCodes = async (code: string) => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/2fa/regenerate-backup-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })

      const result = await response.json()

      if (result.success) {
        setNewBackupCodes(result.data.backupCodes)
        setShowRegenerateBackup(false)
        fetchStatus()
      } else {
        setError(result.error || 'Failed to regenerate backup codes')
      }
    } catch (err) {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }

  if (loading && !status) {
    return (
      <Card>
        <CardContent className="flex justify-center py-8">
          <LoadingSpinner />
        </CardContent>
      </Card>
    )
  }

  // Show setup flow
  if (showSetup) {
    return (
      <TwoFactorSetup
        onComplete={handleSetupComplete}
        onCancel={() => setShowSetup(false)}
      />
    )
  }

  // Show disable flow
  if (showDisable) {
    return (
      <TwoFactorValidation
        mode="disable"
        onSuccess={handleDisableSuccess}
        onCancel={() => setShowDisable(false)}
      />
    )
  }

  // Show regenerate backup codes flow
  if (showRegenerateBackup) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Regenerate Backup Codes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <p className="text-yellow-800 dark:text-yellow-200 text-sm">
              ⚠️ This will invalidate all existing backup codes. Make sure to save the new codes.
            </p>
          </div>

          <TwoFactorValidation
            mode="regenerate"
            onSuccess={(code) => {
              if (code) {
                handleRegenerateBackupCodes(code)
              }
            }}
            onCancel={() => setShowRegenerateBackup(false)}
          />
        </CardContent>
      </Card>
    )
  }

  // Show new backup codes after regeneration
  if (newBackupCodes.length > 0) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>New Backup Codes Generated</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <p className="text-green-800 dark:text-green-200 text-sm">
              ✓ Your new backup codes have been generated. Save them in a secure location.
            </p>
          </div>

          <BackupCodesDisplay
            codes={newBackupCodes}
            onConfirm={() => {}}
          />

          <Button onClick={() => setNewBackupCodes([])} className="w-full">
            Done
          </Button>
        </CardContent>
      </Card>
    )
  }

  // Show management interface
  return (
    <Card>
      <CardHeader>
        <CardTitle>Two-Factor Authentication</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
            <p className="text-red-800 dark:text-red-200 text-sm">{error}</p>
          </div>
        )}

        {status?.enabled ? (
          <>
            <div className="flex items-center justify-between p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white text-xl">
                  ✓
                </div>
                <div>
                  <p className="font-semibold text-green-900 dark:text-green-100">2FA Enabled</p>
                  <p className="text-sm text-green-700 dark:text-green-300">Your account is protected</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Backup Codes Remaining</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {status.backupCodesRemaining}
                </p>
              </div>

              {status.lastUsed && (
                <div className="p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Last Used</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {new Date(status.lastUsed).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Button
                variant="outline"
                onClick={() => setShowRegenerateBackup(true)}
                className="w-full"
                disabled={loading}
              >
                Regenerate Backup Codes
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowDisable(true)}
                className="w-full text-red-600 hover:text-red-700 hover:bg-red-50"
                disabled={loading}
              >
                Disable Two-Factor Authentication
              </Button>
            </div>

            {status.backupCodesRemaining < 3 && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                <p className="text-yellow-800 dark:text-yellow-200 text-sm">
                  ⚠️ You have {status.backupCodesRemaining} backup codes remaining. 
                  Consider regenerating them soon.
                </p>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 text-xl">
                  ○
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">2FA Disabled</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Add extra security to your account</p>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">Why enable 2FA?</h4>
              <ul className="list-disc list-inside space-y-1 text-blue-800 dark:text-blue-200 text-sm">
                <li>Protect your account from unauthorized access</li>
                <li>Secure your personal data and habits</li>
                <li>Meet security best practices</li>
                <li>Peace of mind knowing your account is safe</li>
              </ul>
            </div>

            <Button onClick={() => setShowSetup(true)} className="w-full">
              Enable Two-Factor Authentication
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}
