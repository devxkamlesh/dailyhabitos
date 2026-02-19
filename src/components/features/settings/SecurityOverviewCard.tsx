'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Shield, CheckCircle, AlertTriangle, Key, Lock, TrendingUp } from 'lucide-react'

export function SecurityOverviewCard() {
  const [securityScore, setSecurityScore] = useState(0)
  const [has2FA, setHas2FA] = useState(false)
  const [hasPassword, setHasPassword] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSecurityStatus()
    
    // Listen for password updates
    const handlePasswordUpdate = (event: Event) => {
      const customEvent = event as CustomEvent
      if (customEvent.detail?.hasPassword) {
        // Immediately update password status without waiting for API
        setHasPassword(true)
        // Recalculate score
        setSecurityScore(has2FA ? 100 : 50)
      }
      // Also fetch to ensure consistency
      fetchSecurityStatus()
    }
    
    window.addEventListener('password-updated', handlePasswordUpdate as EventListener)
    
    return () => {
      window.removeEventListener('password-updated', handlePasswordUpdate as EventListener)
    }
  }, [has2FA])

  const fetchSecurityStatus = async () => {
    try {
      // Check 2FA status
      const twoFARes = await fetch('/api/auth/2fa/status')
      const twoFAData = await twoFARes.json()
      const twoFAEnabled = twoFAData.success && twoFAData.data?.enabled === true
      setHas2FA(twoFAEnabled)

      // Check provider and password status
      const providerRes = await fetch('/api/auth/provider-status')
      const providerData = await providerRes.json()
      const hasPasswordSet = providerData.success && providerData.data?.hasPassword === true
      setHasPassword(hasPasswordSet)

      // Calculate security score
      let score = 50 // Base score
      if (twoFAEnabled) score += 50
      if (hasPasswordSet) score += 0 // Already in base
      
      setSecurityScore(score)
    } catch (error) {
      console.error('Error fetching security status:', error)
    } finally {
      setLoading(false)
    }
  }

  const getScoreColor = () => {
    if (securityScore >= 80) return 'text-green-600 dark:text-green-400'
    if (securityScore >= 50) return 'text-yellow-600 dark:text-yellow-400'
    return 'text-red-600 dark:text-red-400'
  }

  const getScoreBgColor = () => {
    if (securityScore >= 80) return 'bg-green-500/10 border-green-500/20'
    if (securityScore >= 50) return 'bg-yellow-500/10 border-yellow-500/20'
    return 'bg-red-500/10 border-red-500/20'
  }

  const getScoreLabel = () => {
    if (securityScore >= 80) return 'Strong'
    if (securityScore >= 50) return 'Good'
    return 'Weak'
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-gradient-to-br from-primary/5 via-primary/3 to-transparent border-b border-border">
        <CardTitle className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="text-lg font-bold">Security Overview</div>
            <div className="text-xs font-normal text-foreground-muted">Your account protection status</div>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        {/* Security Score - Prominent Display */}
        <div className={`rounded-xl border p-6 ${getScoreBgColor()}`}>
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <TrendingUp className={`h-5 w-5 ${getScoreColor()}`} />
                <span className="text-sm font-medium text-foreground-muted">Security Score</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className={`text-5xl font-bold ${getScoreColor()}`}>
                  {securityScore}
                </span>
                <span className="text-2xl font-medium text-foreground-muted">/100</span>
              </div>
              <div className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${getScoreColor()} bg-current/10`}>
                {getScoreLabel()} Protection
              </div>
            </div>
            
            {/* Circular Progress */}
            <div className="relative h-24 w-24">
              <svg className="h-24 w-24 -rotate-90 transform">
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="transparent"
                  className="text-border"
                />
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray={`${2 * Math.PI * 40}`}
                  strokeDashoffset={`${2 * Math.PI * 40 * (1 - securityScore / 100)}`}
                  className={getScoreColor()}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <Shield className={`h-10 w-10 ${getScoreColor()}`} />
              </div>
            </div>
          </div>
        </div>

        {/* Security Features Grid */}
        <div className="grid gap-3">
          <div className={`flex items-center justify-between rounded-lg border p-4 transition-colors ${
            has2FA 
              ? 'border-green-500/20 bg-green-500/5' 
              : 'border-border bg-card hover:bg-surface'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${
                has2FA ? 'bg-green-500/10' : 'bg-surface'
              }`}>
                <Key className={`h-6 w-6 ${has2FA ? 'text-green-600 dark:text-green-400' : 'text-foreground-muted'}`} />
              </div>
              <div>
                <p className="font-semibold text-foreground">Two-Factor Authentication</p>
                <p className="text-sm text-foreground-muted">
                  {has2FA ? 'Active and protecting your account' : 'Add an extra layer of security'}
                </p>
              </div>
            </div>
            {has2FA ? (
              <div className="flex items-center gap-2 rounded-full bg-green-500/10 px-3 py-1.5">
                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                <span className="text-xs font-medium text-green-600 dark:text-green-400">Enabled</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-full bg-yellow-500/10 px-3 py-1.5">
                <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                <span className="text-xs font-medium text-yellow-600 dark:text-yellow-400">Disabled</span>
              </div>
            )}
          </div>

          <div className={`flex items-center justify-between rounded-lg border p-4 transition-colors ${
            hasPassword 
              ? 'border-green-500/20 bg-green-500/5' 
              : 'border-border bg-card hover:bg-surface'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${
                hasPassword ? 'bg-green-500/10' : 'bg-surface'
              }`}>
                <Lock className={`h-6 w-6 ${hasPassword ? 'text-green-600 dark:text-green-400' : 'text-foreground-muted'}`} />
              </div>
              <div>
                <p className="font-semibold text-foreground">Password Protection</p>
                <p className="text-sm text-foreground-muted">
                  {hasPassword ? 'Password authentication is set up' : 'Set up password as backup method'}
                </p>
              </div>
            </div>
            {hasPassword ? (
              <div className="flex items-center gap-2 rounded-full bg-green-500/10 px-3 py-1.5">
                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                <span className="text-xs font-medium text-green-600 dark:text-green-400">Active</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-full bg-yellow-500/10 px-3 py-1.5">
                <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                <span className="text-xs font-medium text-yellow-600 dark:text-yellow-400">Not Set</span>
              </div>
            )}
          </div>
        </div>

        {/* Recommendations */}
        {securityScore < 100 && (
          <div className="rounded-lg bg-blue-500/10 border border-blue-500/20 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 flex-shrink-0">
                <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground mb-2">
                  🎯 Improve Your Security
                </p>
                <ul className="space-y-1.5 text-sm text-foreground-muted">
                  {!has2FA && (
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 dark:text-blue-400 mt-0.5">•</span>
                      <span>Enable Two-Factor Authentication to reach 100% security score</span>
                    </li>
                  )}
                  {!hasPassword && (
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 dark:text-blue-400 mt-0.5">•</span>
                      <span>Set up a password as a backup authentication method</span>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
