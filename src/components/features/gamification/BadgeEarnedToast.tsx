'use client'

import { useEffect, useState } from 'react'
import { X, Award, Trophy, Star, Flame, Target, Zap, Crown, Medal } from 'lucide-react'

interface Badge {
  id: string
  name: string
  description?: string
  icon: string
  rarity: string
  xp_reward: number
  coin_reward: number
}

interface BadgeEarnedToastProps {
  badge: Badge | null
  onClose: () => void
  autoClose?: number // ms
}

const iconMap: Record<string, typeof Trophy> = {
  trophy: Trophy,
  award: Award,
  star: Star,
  flame: Flame,
  target: Target,
  zap: Zap,
  crown: Crown,
  medal: Medal,
}

const rarityColors = {
  common: 'from-gray-500 to-gray-600',
  rare: 'from-blue-500 to-blue-600',
  epic: 'from-purple-500 to-purple-600',
  legendary: 'from-yellow-500 to-orange-500',
}

const rarityBg = {
  common: 'bg-gray-500/10 border-gray-500/30',
  rare: 'bg-blue-500/10 border-blue-500/30',
  epic: 'bg-purple-500/10 border-purple-500/30',
  legendary: 'bg-yellow-500/10 border-yellow-500/30',
}

export function BadgeEarnedToast({ badge, onClose, autoClose = 5000 }: BadgeEarnedToastProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)

  useEffect(() => {
    if (badge) {
      setIsVisible(true)
      setIsLeaving(false)

      const timer = setTimeout(() => {
        handleClose()
      }, autoClose)

      return () => clearTimeout(timer)
    }
  }, [badge, autoClose])

  const handleClose = () => {
    setIsLeaving(true)
    setTimeout(() => {
      setIsVisible(false)
      onClose()
    }, 300)
  }

  if (!badge || !isVisible) return null

  const IconComponent = iconMap[badge.icon] || Award
  const gradientClass = rarityColors[badge.rarity as keyof typeof rarityColors] || rarityColors.common
  const bgClass = rarityBg[badge.rarity as keyof typeof rarityBg] || rarityBg.common

  return (
    <div
      className={`fixed right-4 top-4 z-50 w-80 transform transition-all duration-300 ${
        isLeaving ? 'translate-x-full opacity-0' : 'translate-x-0 opacity-100'
      }`}
    >
      <div className={`rounded-2xl border ${bgClass} p-4 shadow-2xl backdrop-blur-sm`}>
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute right-2 top-2 rounded-lg p-1 text-foreground-muted transition hover:bg-background hover:text-foreground"
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div className="mb-3 flex items-center gap-3">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${gradientClass} text-white shadow-lg`}
          >
            <IconComponent size={24} />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-foreground-muted">
              Badge Unlocked!
            </p>
            <p className="font-bold">{badge.name}</p>
          </div>
        </div>

        {/* Description */}
        {badge.description && (
          <p className="mb-3 text-sm text-foreground-muted">{badge.description}</p>
        )}

        {/* Rewards */}
        <div className="flex gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
            <Zap size={12} />
            +{badge.xp_reward} XP
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-yellow-500/10 px-2 py-1 text-xs font-medium text-yellow-500">
            <span>🪙</span>
            +{badge.coin_reward}
          </div>
          <div className="ml-auto rounded-lg bg-background px-2 py-1 text-xs font-medium capitalize text-foreground-muted">
            {badge.rarity}
          </div>
        </div>

        {/* Progress bar for auto-close */}
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-background">
          <div
            className={`h-full bg-gradient-to-r ${gradientClass} animate-shrink`}
            style={{
              animationDuration: `${autoClose}ms`,
              animationTimingFunction: 'linear',
            }}
          />
        </div>
      </div>
    </div>
  )
}
