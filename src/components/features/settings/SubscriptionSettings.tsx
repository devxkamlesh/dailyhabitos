'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Crown, Sparkles, Zap, Calendar, CreditCard, AlertCircle } from 'lucide-react'
import { api } from '@/lib/api/client'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'

interface PlanData {
  plan: 'free' | 'pro' | 'premium'
  status: 'active' | 'cancelled' | 'expired' | 'trial'
  startedAt: string
  expiresAt: string | null
  limits: {
    // All features are unlimited now
    xpMultiplier: number
    coinMultiplier: number
    has_ads: boolean
    has_analytics_weekly: boolean
    has_custom_icons: boolean
    has_export_csv: boolean
    has_export_json: boolean
    has_email_support: boolean
    has_priority_support: boolean
    shop_discount_percent: number
  }
}

const planIcons = {
  free: Zap,
  pro: Crown,
  premium: Sparkles,
}

const planColors = {
  free: 'text-foreground-muted',
  pro: 'text-primary',
  premium: 'text-amber-500',
}

export function SubscriptionSettings() {
  const [planData, setPlanData] = useState<PlanData | null>(null)
  const [loading, setLoading] = useState(true)
  const [cancelling, setCancelling] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchPlan()
  }, [])

  const fetchPlan = async () => {
    setLoading(true)
    const result = await api.billing.getPlan()
    if (result.success && result.data) {
      // Map API response to our interface
      const data = result.data as Record<string, unknown>
      setPlanData({
        plan: (data.plan as PlanData['plan']) || 'free',
        status: (data.status as PlanData['status']) || 'active',
        startedAt: (data.startedAt as string) || new Date().toISOString(),
        expiresAt: (data.expiresAt as string | null) || null,
        limits: data.limits as PlanData['limits'],
      })
    }
    setLoading(false)
  }

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your subscription? You will lose access to premium features at the end of your billing period.')) {
      return
    }

    setCancelling(true)
    setError(null)

    const result = await api.billing.cancelSubscription()
    if (result.success) {
      await fetchPlan()
    } else {
      setError(result.error || 'Failed to cancel subscription')
    }
    setCancelling(false)
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-center py-8">
          <LoadingSpinner />
        </div>
      </div>
    )
  }

  if (!planData) {
    return null
  }

  const Icon = planIcons[planData.plan]
  const iconColor = planColors[planData.plan]
  const isPaid = planData.plan !== 'free'
  const isCancelled = planData.status === 'cancelled'

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h2 className="mb-4 text-lg font-semibold text-foreground">Subscription</h2>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-accent-error/10 p-3 text-sm text-accent-error">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      {/* Current Plan */}
      <div className="mb-6 flex items-center justify-between rounded-lg bg-surface p-4">
        <div className="flex items-center gap-3">
          <div className={`rounded-lg bg-background p-2 ${iconColor}`}>
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground capitalize">{planData.plan} Plan</span>
              {isCancelled && (
                <span className="rounded-full bg-accent-warning/20 px-2 py-0.5 text-xs text-accent-warning">
                  Cancelled
                </span>
              )}
              {planData.status === 'trial' && (
                <span className="rounded-full bg-primary/20 px-2 py-0.5 text-xs text-primary">
                  Trial
                </span>
              )}
            </div>
            <p className="text-sm text-foreground-muted">
              {isPaid && planData.expiresAt
                ? isCancelled
                  ? `Access until ${new Date(planData.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
                  : `Renews on ${new Date(planData.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
                : 'Free forever'}
            </p>
          </div>
        </div>

        {planData.plan !== 'premium' && (
          <Link
            href="/pricing"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover transition-colors"
          >
            Upgrade
          </Link>
        )}
      </div>

      {/* Plan Limits */}
      <div className="mb-6">
        <h3 className="mb-3 text-sm font-medium text-foreground-muted">Your Plan Benefits</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-surface p-3 text-center">
            <div className="text-lg font-bold text-foreground">∞</div>
            <div className="text-xs text-foreground-muted">Habits</div>
          </div>
          <div className="rounded-lg bg-surface p-3 text-center">
            <div className="text-lg font-bold text-foreground">∞</div>
            <div className="text-xs text-foreground-muted">Focus Sessions</div>
          </div>
          <div className="rounded-lg bg-surface p-3 text-center">
            <div className="text-lg font-bold text-foreground">
              {planData.limits.xpMultiplier || 1}x
            </div>
            <div className="text-xs text-foreground-muted">XP Multiplier</div>
          </div>
          <div className="rounded-lg bg-surface p-3 text-center">
            <div className="text-lg font-bold text-foreground">
              {planData.limits.has_ads ? 'Yes' : 'No'}
            </div>
            <div className="text-xs text-foreground-muted">Ads</div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="mb-6">
        <h3 className="mb-3 text-sm font-medium text-foreground-muted">Features</h3>
        <div className="flex flex-wrap gap-2">
          {planData.limits.has_analytics_weekly && (
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs text-primary">Analytics</span>
          )}
          {planData.limits.has_custom_icons && (
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs text-primary">Custom Icons</span>
          )}
          {planData.limits.has_export_csv && (
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs text-primary">CSV Export</span>
          )}
          {planData.limits.has_export_json && (
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs text-primary">JSON Export</span>
          )}
          {!planData.limits.has_ads && (
            <span className="rounded-full bg-accent-success/10 px-3 py-1 text-xs text-accent-success">Ad-Free</span>
          )}
          <span className="rounded-full bg-surface px-3 py-1 text-xs text-foreground-muted capitalize">
            {planData.limits.has_priority_support ? 'Priority' : planData.limits.has_email_support ? 'Email' : 'Community'} Support
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 border-t border-border pt-4">
        <Link
          href="/pricing"
          className="flex items-center gap-2 text-sm text-primary hover:underline"
        >
          <CreditCard className="h-4 w-4" />
          View All Plans
        </Link>

        {isPaid && !isCancelled && (
          <button
            onClick={handleCancel}
            disabled={cancelling}
            className="flex items-center gap-2 text-sm text-accent-error hover:underline disabled:opacity-50"
          >
            <Calendar className="h-4 w-4" />
            {cancelling ? 'Cancelling...' : 'Cancel Subscription'}
          </button>
        )}
      </div>
    </div>
  )
}
