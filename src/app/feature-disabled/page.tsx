'use client'

import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { 
  Lock, 
  Wrench, 
  Crown, 
  ArrowLeft,
  Sparkles
} from 'lucide-react'

export default function FeatureDisabledPage() {
  const searchParams = useSearchParams()
  
  const feature = searchParams.get('feature') || 'This feature'
  const status = searchParams.get('status') || 'disabled'
  const title = searchParams.get('title')
  const message = searchParams.get('message')
  const requiredPlan = searchParams.get('required_plan')

  // Determine icon and colors based on status
  const getStatusConfig = () => {
    switch (status) {
      case 'maintenance':
        return {
          icon: Wrench,
          color: 'text-amber-500',
          bgColor: 'bg-amber-500/10',
          borderColor: 'border-amber-500/20',
          defaultTitle: 'Under Maintenance',
          defaultMessage: 'This feature is temporarily unavailable while we make improvements.',
        }
      case 'plan_required':
        return {
          icon: Crown,
          color: 'text-amber-500',
          bgColor: 'bg-amber-500/10',
          borderColor: 'border-amber-500/20',
          defaultTitle: 'Upgrade Required',
          defaultMessage: `Upgrade your plan to access this feature.`,
        }
      case 'beta':
        return {
          icon: Sparkles,
          color: 'text-blue-500',
          bgColor: 'bg-blue-500/10',
          borderColor: 'border-blue-500/20',
          defaultTitle: 'Beta Feature',
          defaultMessage: 'This feature is in beta and not yet available to all users.',
        }
      default:
        return {
          icon: Lock,
          color: 'text-foreground-muted',
          bgColor: 'bg-surface',
          borderColor: 'border-border',
          defaultTitle: 'Feature Unavailable',
          defaultMessage: 'This feature is currently not available.',
        }
    }
  }

  const config = getStatusConfig()
  const Icon = config.icon
  const displayTitle = title || config.defaultTitle
  const displayMessage = message || config.defaultMessage

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className={`rounded-2xl border ${config.borderColor} ${config.bgColor} p-8 text-center`}>
          {/* Icon */}
          <div className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full ${config.bgColor} border ${config.borderColor}`}>
            <Icon size={32} className={config.color} />
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold text-foreground mb-2">
            {displayTitle}
          </h1>

          {/* Feature name */}
          <p className="text-sm text-foreground-muted mb-4">
            {feature}
          </p>

          {/* Message */}
          <p className="text-foreground-muted mb-6">
            {displayMessage}
          </p>

          {/* Action buttons */}
          <div className="space-y-3">
            {status === 'plan_required' && requiredPlan && (
              <Link
                href="/subscription"
                className="flex items-center justify-center gap-2 w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3 font-semibold text-white hover:opacity-90 transition"
              >
                <Crown size={18} />
                Upgrade to {requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)}
              </Link>
            )}
            
            <Link
              href="/dashboard"
              className="flex items-center justify-center gap-2 w-full rounded-xl border border-border bg-card px-6 py-3 font-medium text-foreground hover:bg-card-hover transition"
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Help text */}
        <p className="text-center text-xs text-foreground-muted mt-4">
          Need help? <Link href="/feedback" className="text-primary hover:underline">Contact support</Link>
        </p>
      </div>
    </div>
  )
}
