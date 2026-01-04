'use client'

import { Star, Lock, Check, Award } from 'lucide-react'
import { iconConfig, rarityColors, rarityBg, type Badge, type FeaturedBadge } from './achievementsConfig'

interface BadgeCardProps {
  badge: Badge
  isSelected: boolean
  isFeatured: boolean
  featuredCount: number
  onSelect: () => void
  onToggleFeatured: (badgeId: string) => void
}

export function BadgeCard({ badge, isSelected, isFeatured, featuredCount, onSelect, onToggleFeatured }: BadgeCardProps) {
  const iconData = iconConfig[badge.icon] || { icon: Award, color: 'text-blue-500' }
  const IconComponent = iconData.icon
  const iconColor = iconData.color
  const badgeProgress = badge.is_earned
    ? 100
    : Math.min(100, Math.round(((badge.current_progress || 0) / badge.requirement_value) * 100))
  const rarity = badge.rarity || 'common'

  return (
    <div
      onClick={onSelect}
      className={`group relative cursor-pointer rounded-xl border-2 p-4 transition-all hover:scale-[1.02] ${
        badge.is_earned
          ? `${rarityColors[rarity as keyof typeof rarityColors]}`
          : 'border-border bg-surface/50 opacity-60 grayscale'
      }`}
    >
      {isFeatured && (
        <div className="absolute -right-1 -top-1 rounded-full bg-yellow-500 p-1 shadow-lg">
          <Star size={10} className="text-white" />
        </div>
      )}

      <div className="flex flex-col items-center">
        <div
          className={`mb-3 rounded-xl p-3 ${
            badge.is_earned ? `bg-gradient-to-br ${rarityBg[rarity as keyof typeof rarityBg]}` : 'bg-surface'
          }`}
        >
          {badge.is_earned ? (
            <IconComponent size={28} className={iconColor} />
          ) : (
            <Lock size={28} className="text-foreground-muted" />
          )}
        </div>

        <p className="text-center text-sm font-semibold text-foreground">{badge.name}</p>
        <p className="mt-0.5 text-xs capitalize text-foreground-muted">{rarity}</p>

        {!badge.is_earned && badgeProgress > 0 && (
          <div className="mt-3 w-full">
            <div className="h-1.5 overflow-hidden rounded-full bg-background">
              <div className="h-full bg-primary transition-all" style={{ width: `${badgeProgress}%` }} />
            </div>
            <p className="mt-1 text-center text-xs text-foreground-muted">{badgeProgress}%</p>
          </div>
        )}

        {badge.is_earned && (
          <div className="mt-2 flex items-center gap-1 text-xs text-green-500">
            <Check size={12} />
            Earned
          </div>
        )}
      </div>

      {/* Expanded Details */}
      {isSelected && (
        <div className="mt-4 border-t border-border/50 pt-4">
          <p className="mb-3 text-center text-xs text-foreground-muted">{badge.description}</p>
          <div className="flex justify-center gap-2">
            <span className="rounded bg-primary/20 px-2 py-1 text-xs font-medium text-primary">
              +{badge.xp_reward} XP
            </span>
            <span className="rounded bg-yellow-500/20 px-2 py-1 text-xs font-medium text-yellow-600">
              +{badge.coin_reward} Coins
            </span>
          </div>
          {badge.is_earned && (
            <div className="mt-3 flex justify-center">
              {!isFeatured && featuredCount < 3 ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onToggleFeatured(badge.id)
                  }}
                  className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white transition hover:opacity-90"
                >
                  Set as Featured
                </button>
              ) : isFeatured ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onToggleFeatured(badge.id)
                  }}
                  className="rounded-lg bg-red-500/20 px-3 py-1.5 text-xs font-medium text-red-400 transition hover:bg-red-500/30"
                >
                  Remove Featured
                </button>
              ) : null}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
