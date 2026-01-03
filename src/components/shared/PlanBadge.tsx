'use client'

import { Crown, Briefcase, Sparkles } from 'lucide-react'

export type PlanType = 'free' | 'pro' | 'premium'

interface PlanBadgeProps {
  plan: PlanType
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
  className?: string
}

const planConfig = {
  free: {
    label: 'Free',
    icon: null,
    bg: 'bg-gray-500/20',
    text: 'text-gray-400',
    border: 'border-gray-500/30',
    gradient: 'from-gray-400 to-gray-500',
  },
  pro: {
    label: 'Pro',
    icon: Briefcase,
    bg: 'bg-blue-500/20',
    text: 'text-blue-400',
    border: 'border-blue-500/30',
    gradient: 'from-blue-400 to-cyan-500',
  },
  premium: {
    label: 'Premium',
    icon: Crown,
    bg: 'bg-amber-500/20',
    text: 'text-amber-400',
    border: 'border-amber-500/30',
    gradient: 'from-amber-400 to-orange-500',
  },
}

const sizeConfig = {
  sm: {
    padding: 'px-1.5 py-0.5',
    text: 'text-[10px]',
    icon: 10,
    gap: 'gap-0.5',
  },
  md: {
    padding: 'px-2 py-1',
    text: 'text-xs',
    icon: 12,
    gap: 'gap-1',
  },
  lg: {
    padding: 'px-3 py-1.5',
    text: 'text-sm',
    icon: 14,
    gap: 'gap-1.5',
  },
}

export function PlanBadge({ plan, size = 'md', showLabel = true, className = '' }: PlanBadgeProps) {
  // Don't show badge for free users
  if (plan === 'free') return null

  const config = planConfig[plan]
  const sizeStyles = sizeConfig[size]
  const Icon = config.icon

  return (
    <span
      className={`inline-flex items-center ${sizeStyles.gap} ${sizeStyles.padding} rounded-full ${config.bg} ${config.text} border ${config.border} font-semibold ${sizeStyles.text} ${className}`}
      title={`${config.label} Member`}
    >
      {Icon && <Icon size={sizeStyles.icon} />}
      {showLabel && <span>{config.label}</span>}
    </span>
  )
}

// Compact version for leaderboard/lists - just shows icon with tooltip
export function PlanBadgeIcon({ plan, size = 12, className = '' }: { plan: PlanType; size?: number; className?: string }) {
  if (plan === 'free') return null

  const config = planConfig[plan]
  const Icon = config.icon

  if (!Icon) return null

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full ${config.bg} p-1 ${className}`}
      title={`${config.label} Member`}
    >
      <Icon size={size} className={config.text} />
    </span>
  )
}

// Animated premium badge for special displays
export function PlanBadgeAnimated({ plan, className = '' }: { plan: PlanType; className?: string }) {
  if (plan === 'free') return null

  const config = planConfig[plan]
  const Icon = config.icon

  return (
    <span
      className={`relative inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r ${config.gradient} px-3 py-1 text-xs font-bold text-white shadow-lg ${className}`}
    >
      {/* Glow effect */}
      <span className={`absolute inset-0 rounded-full bg-gradient-to-r ${config.gradient} opacity-50 blur-sm`} />
      <span className="relative flex items-center gap-1.5">
        {Icon && <Icon size={14} />}
        <span>{config.label}</span>
        {plan === 'premium' && <Sparkles size={12} className="animate-pulse" />}
      </span>
    </span>
  )
}
