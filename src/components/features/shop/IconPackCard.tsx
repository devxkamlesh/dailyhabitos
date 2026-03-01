'use client'

import { CheckCircle2, Coins, Lock } from 'lucide-react'
import * as LucideIcons from 'lucide-react'
import type { ShopItem } from '@/lib/hooks/use-shop'

interface IconPackCardProps {
  item: ShopItem
  onSelect: () => void
  userCoins: number
}

function getIconComponent(iconName: string) {
  const pascalCase = iconName
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
  return (LucideIcons as any)[pascalCase] || null
}

export function IconPackCard({ item, onSelect, userCoins }: IconPackCardProps) {
  const canAfford = userCoins >= item.price.coins
  const previewIcons = item.preview.icons.slice(0, 4)

  return (
    <button
      onClick={onSelect}
      className={`group relative rounded-2xl border bg-card p-5 text-left transition-all hover:shadow-lg ${
        item.is_owned
          ? 'border-accent-success/30'
          : canAfford
          ? 'border-border hover:border-primary/30 hover:scale-[1.02]'
          : 'border-border opacity-75'
      }`}
    >
      {/* Owned Badge */}
      {item.is_owned && (
        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-accent-success/10 px-2 py-1 text-xs font-medium text-accent-success">
          <CheckCircle2 size={12} />
          Owned
        </div>
      )}

      {/* Icon Preview Grid */}
      <div className="mb-4 grid grid-cols-2 gap-2">
        {previewIcons.map((iconName, index) => {
          const Icon = getIconComponent(iconName)
          return (
            <div
              key={index}
              className={`flex h-14 w-14 items-center justify-center rounded-xl ${
                item.is_owned ? 'bg-accent-success/10' : 'bg-primary/10'
              } transition-transform group-hover:scale-110`}
            >
              {Icon ? (
                <Icon size={24} className={item.is_owned ? 'text-accent-success' : 'text-primary'} />
              ) : (
                <div className="h-6 w-6 rounded bg-foreground-muted/20" />
              )}
            </div>
          )
        })}
      </div>

      {/* Pack Info */}
      <h3 className="mb-1 font-semibold text-foreground">{item.name}</h3>
      <p className="mb-3 text-sm text-foreground-muted line-clamp-2">{item.description}</p>

      {/* Icon Count Badge */}
      <div className="mb-3 inline-flex items-center gap-1 rounded-md bg-surface px-2 py-1 text-xs font-medium text-foreground-muted">
        <span>{item.preview.icon_count} icons</span>
      </div>

      {/* Price / Status */}
      {!item.is_owned && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Coins size={16} className="text-accent-warning" />
            <span className="font-semibold text-foreground">{item.price.coins}</span>
          </div>
          {!canAfford && (
            <div className="flex items-center gap-1 text-xs text-accent-error">
              <Lock size={12} />
              <span>Need {item.price.coins - userCoins} more</span>
            </div>
          )}
        </div>
      )}
    </button>
  )
}
