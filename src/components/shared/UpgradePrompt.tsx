'use client'

import Link from 'next/link'
import { Crown, Sparkles, X } from 'lucide-react'

interface UpgradePromptProps {
  feature: string
  currentPlan?: 'free' | 'pro'
  requiredPlan?: 'pro' | 'premium'
  limit?: { current: number; max: number }
  variant?: 'inline' | 'modal' | 'banner'
  onClose?: () => void
}

export function UpgradePrompt({
  feature,
  currentPlan = 'free',
  requiredPlan = 'pro',
  limit,
  variant = 'inline',
  onClose,
}: UpgradePromptProps) {
  const Icon = requiredPlan === 'premium' ? Sparkles : Crown
  const planName = requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)
  const planColor = requiredPlan === 'premium' ? 'text-amber-500' : 'text-primary'
  const bgColor = requiredPlan === 'premium' ? 'bg-amber-500/10 border-amber-500/20' : 'bg-primary/10 border-primary/20'

  if (variant === 'banner') {
    return (
      <div className={`relative rounded-lg border p-4 ${bgColor}`}>
        {onClose && (
          <button
            onClick={onClose}
            className="absolute right-2 top-2 text-foreground-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <div className="flex items-center gap-3">
          <div className={`rounded-lg bg-background p-2 ${planColor}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="font-medium text-foreground">
              {limit
                ? `You've used ${limit.current}/${limit.max} ${feature}`
                : `Unlock ${feature}`}
            </p>
            <p className="text-sm text-foreground-muted">
              Upgrade to {planName} to {limit ? 'increase your limit' : 'access this feature'}
            </p>
          </div>
          <Link
            href="/pricing"
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors ${
              requiredPlan === 'premium' ? 'bg-amber-500 hover:bg-amber-600' : 'bg-primary hover:bg-primary-hover'
            }`}
          >
            Upgrade
          </Link>
        </div>
      </div>
    )
  }

  if (variant === 'modal') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="relative w-full max-w-md rounded-2xl bg-card p-6 shadow-xl">
          {onClose && (
            <button
              onClick={onClose}
              className="absolute right-4 top-4 text-foreground-muted hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          )}
          
          <div className={`mx-auto mb-4 w-fit rounded-full p-3 ${bgColor}`}>
            <Icon className={`h-8 w-8 ${planColor}`} />
          </div>
          
          <h3 className="mb-2 text-center text-xl font-bold text-foreground">
            {limit ? 'Limit Reached' : 'Upgrade Required'}
          </h3>
          
          <p className="mb-6 text-center text-foreground-muted">
            {limit
              ? `You've reached your limit of ${limit.max} ${feature}. Upgrade to ${planName} to get more.`
              : `${feature} is a ${planName} feature. Upgrade to unlock it.`}
          </p>
          
          <div className="flex gap-3">
            {onClose && (
              <button
                onClick={onClose}
                className="flex-1 rounded-lg border border-border py-2.5 text-sm font-medium text-foreground hover:bg-surface transition-colors"
              >
                Maybe Later
              </button>
            )}
            <Link
              href="/pricing"
              className={`flex-1 rounded-lg py-2.5 text-center text-sm font-medium text-white transition-colors ${
                requiredPlan === 'premium' ? 'bg-amber-500 hover:bg-amber-600' : 'bg-primary hover:bg-primary-hover'
              }`}
            >
              View Plans
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Inline variant (default)
  return (
    <div className={`flex items-center gap-2 rounded-lg border p-3 ${bgColor}`}>
      <Icon className={`h-4 w-4 ${planColor}`} />
      <span className="flex-1 text-sm text-foreground">
        {limit
          ? `${limit.current}/${limit.max} ${feature} used`
          : `${feature} requires ${planName}`}
      </span>
      <Link
        href="/pricing"
        className={`text-sm font-medium ${planColor} hover:underline`}
      >
        Upgrade
      </Link>
    </div>
  )
}

// Feature gate component - shows children only if user has access
interface FeatureGateProps {
  feature: string
  hasAccess: boolean
  requiredPlan?: 'pro' | 'premium'
  children: React.ReactNode
  fallback?: React.ReactNode
}

export function FeatureGate({
  feature,
  hasAccess,
  requiredPlan = 'pro',
  children,
  fallback,
}: FeatureGateProps) {
  if (hasAccess) {
    return <>{children}</>
  }

  if (fallback) {
    return <>{fallback}</>
  }

  return <UpgradePrompt feature={feature} requiredPlan={requiredPlan} variant="inline" />
}
