'use client'

import { useOnboarding } from '@/lib/hooks/use-onboarding'
import { RotateCcw } from 'lucide-react'

/**
 * Debug component to reset onboarding state
 * Only visible in development mode
 * Add to any page to test onboarding flow
 */
export function OnboardingDebug() {
  const { resetOnboarding } = useOnboarding()

  // Only show in development
  if (process.env.NODE_ENV !== 'development') {
    return null
  }

  return (
    <div className="fixed bottom-4 left-4 z-50">
      <button
        onClick={resetOnboarding}
        className="flex items-center gap-2 rounded-xl border-2 border-accent-warning bg-accent-warning/10 px-4 py-2 text-sm font-medium text-accent-warning shadow-lg transition hover:bg-accent-warning/20"
        title="Reset onboarding state (dev only)"
      >
        <RotateCcw size={16} />
        Reset Onboarding
      </button>
    </div>
  )
}
