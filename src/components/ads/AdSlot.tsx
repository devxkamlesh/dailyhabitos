'use client'

import { Crown, Sparkles, ArrowRight } from 'lucide-react'
import Link from 'next/link'

export type AdFormat = 'auto' | 'horizontal' | 'vertical' | 'rectangle'
export type AdPlacement = 'dashboard' | 'habits' | 'analytics' | 'shop' | 'sidebar'

interface AdSlotProps {
  placement: AdPlacement
  format?: AdFormat
  className?: string
  lazy?: boolean
}

// Sample banner - shows upgrade prompt for free users
export function AdSlot({ placement, className = '' }: AdSlotProps) {
  return (
    <div className={`overflow-hidden rounded-xl border border-border bg-card ${className}`}>
      <Link 
        href="/subscription" 
        className="flex items-center justify-between gap-4 p-4 transition-colors hover:bg-surface/50"
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-2.5">
            <Crown className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Upgrade to Pro</p>
            <p className="text-xs text-foreground-muted">Remove ads & unlock all features</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-accent-success/10 px-2.5 py-1 text-xs font-medium text-accent-success">
            <Sparkles className="h-3 w-3" />
            33% off yearly
          </span>
          <ArrowRight className="h-4 w-4 text-foreground-muted" />
        </div>
      </Link>
    </div>
  )
}
