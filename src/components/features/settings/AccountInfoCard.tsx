'use client'

import { User, Crown, Calendar, Zap } from 'lucide-react'

interface AccountInfoCardProps {
  accountInfo: {
    email: string
    name: string | null
    plan: string
    created_at: string
    total_xp: number
    level: number
  } | null
}

export function AccountInfoCard({ accountInfo }: AccountInfoCardProps) {
  if (!accountInfo) return null

  const getPlanBadge = () => {
    switch (accountInfo.plan) {
      case 'premium':
        return { label: 'Premium', color: 'bg-amber-500/20 text-amber-500' }
      case 'pro':
        return { label: 'Pro', color: 'bg-primary/20 text-primary' }
      default:
        return { label: 'Free', color: 'bg-foreground-muted/20 text-foreground-muted' }
    }
  }

  const badge = getPlanBadge()
  const memberSince = new Date(accountInfo.created_at).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/20">
            <User className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h2 className="font-semibold text-foreground">{accountInfo.name || 'User'}</h2>
            <p className="text-sm text-foreground-muted">{accountInfo.email}</p>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-medium ${badge.color}`}>
          {badge.label}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4 border-t border-border pt-4">
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 text-purple-400" />
          <span className="text-sm text-foreground-muted">Level {accountInfo.level}</span>
        </div>
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-primary" />
          <span className="text-sm text-foreground-muted">{accountInfo.total_xp.toLocaleString()} XP</span>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-green-400" />
          <span className="text-sm text-foreground-muted">Since {memberSince}</span>
        </div>
      </div>
    </div>
  )
}
