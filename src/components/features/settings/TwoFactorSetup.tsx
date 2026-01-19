'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { BackupCodesDisplay } from './BackupCodesDisplay'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'

interface TwoFactorSetupProps {
  onComplete: () => void
  onCancel: () => void
}

interface SetupData {
  qrCode: string
  secret: string
  backupCodes: string[]
  uri: string
}

type SetupStep = 'intro' | 'qr-code' | 'backup-codes' | 'verify' | 'success'

export function TwoFactorSetup({ onComplete, onCancel }: TwoFactorSetupProps) {
  const [step, setStep] = useState<SetupStep>('intro')
  const [setupData, setSetupData] = useState<SetupData | null>(null)
  const [verificationCode, setVerificationCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [backupCodesSaved, setBackupCodesSaved] = useState(false)

  // Step 1: Initialize 2FA setup
  const handleStartSetup = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/2fa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      const result = await response.json()

      if (!result.success) {
        setError(result.error || 'Failed to initialize 2FA setup')
        return
      }

      setSetupData(result.data)
      setStep('qr-code')
    } catch (err) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Step 2: Verify code and enable 2FA
  const handleVerify = async () => {
    if (verificationCode.length !== 6) {
      setError('Please enter a 6-digit code')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/2fa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: verificationCode }),
      })

      const result = await response.json()

      if (!result.success) {
        setError(result.error || 'Invalid code. Please try again.')
        setVerificationCode('')
        return
      }

      setStep('success')
      setTimeout(() => {
        onComplete()
      }, 2000)
    } catch (err) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Render intro step
  if (step === 'intro') {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Enable Two-Factor Authentication</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-gray-600">
            Two-factor authentication adds an extra layer of security to your account. 
            You'll need to enter a code from your authenticator app each time you log in.
          </p>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-900 mb-2">What you'll need:</h4>
            <ul className="list-disc list-inside space-y-1 text-blue-800 text-sm">
              <li>An authenticator app (Google Authenticator, Authy, 1Password, etc.)</li>
              <li>A safe place to store backup codes</li>
              <li>About 2 minutes to complete setup</li>
            </ul>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h4 className="font-semibold text-yellow-900 mb-2">⚠️ Important:</h4>
            <p className="text-yellow-800 text-sm">
              Make sure to save your backup codes. You'll need them if you lose access to your authenticator app.
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleStartSetup} disabled={loading} className="flex-1">
              {loading ? <LoadingSpinner /> : 'Get Started'}
            </Button>
            <Button variant="outline" onClick={onCancel} disabled={loading}>
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Render QR code step
  if (step === 'qr-code' && setupData) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Scan QR Code</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-gray-600">
            Open your authenticator app and scan this QR code:
          </p>

          <div className="flex justify-center p-6 bg-gray-50 rounded-lg">
            <img 
              src={setupData.qrCode} 
              alt="Two-factor authentication QR code"
              className="w-64 h-64"
            />
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h4 className="font-semibold text-gray-900 mb-2">Can't scan the code?</h4>
            <p className="text-sm text-gray-600 mb-2">Enter this code manually:</p>
            <code className="block bg-white px-3 py-2 rounded border border-gray-300 text-center font-mono text-sm">
              {setupData.secret}
            </code>
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={() => setStep('backup-codes')} className="flex-1">
              Next: Save Backup Codes
            </Button>
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Render backup codes step
  if (step === 'backup-codes' && setupData) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Save Your Backup Codes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h4 className="font-semibold text-red-900 mb-2">🔒 Critical: Save These Codes</h4>
            <p className="text-red-800 text-sm">
              These backup codes are the only way to access your account if you lose your authenticator device. 
              Save them in a secure location.
            </p>
          </div>

          <BackupCodesDisplay 
            codes={setupData.backupCodes}
            onConfirm={() => setBackupCodesSaved(true)}
          />

          <div className="flex gap-3 pt-4">
            <Button 
              onClick={() => setStep('verify')} 
              disabled={!backupCodesSaved}
              className="flex-1"
            >
              {backupCodesSaved ? 'Next: Verify Setup' : 'Confirm Codes Saved First'}
            </Button>
            <Button variant="outline" onClick={() => setStep('qr-code')}>
              Back
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Render verification step
  if (step === 'verify') {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Verify Your Setup</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-gray-600">
            Enter the 6-digit code from your authenticator app to complete setup:
          </p>

          <Input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            placeholder="000000"
            value={verificationCode}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, '')
              setVerificationCode(value)
              setError('')
            }}
            error={error}
            className="text-center text-2xl tracking-widest font-mono"
            autoFocus
            disabled={loading}
          />

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button 
              onClick={handleVerify} 
              disabled={loading || verificationCode.length !== 6}
              className="flex-1"
            >
              {loading ? <LoadingSpinner /> : 'Verify and Enable 2FA'}
            </Button>
            <Button variant="outline" onClick={() => setStep('backup-codes')} disabled={loading}>
              Back
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Render success step
  if (step === 'success') {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>✅ Two-Factor Authentication Enabled</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-800">
              Your account is now protected with two-factor authentication. 
              You'll need to enter a code from your authenticator app each time you log in.
            </p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-900 mb-2">Next Steps:</h4>
            <ul className="list-disc list-inside space-y-1 text-blue-800 text-sm">
              <li>Keep your backup codes in a safe place</li>
              <li>Test logging in with 2FA on another device</li>
              <li>Consider enabling 2FA on other accounts</li>
            </ul>
          </div>

          <Button onClick={onComplete} className="w-full">
            Done
          </Button>
        </CardContent>
      </Card>
    )
  }

  return null
}
