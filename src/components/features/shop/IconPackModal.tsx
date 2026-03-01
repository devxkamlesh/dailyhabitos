'use client'

import { X, Coins, CheckCircle2, AlertCircle, Lock } from 'lucide-react'
import * as LucideIcons from 'lucide-react'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import type { ShopItem } from '@/lib/hooks/use-shop'

interface IconPackModalProps {
  item: ShopItem
  userCoins: number
  onClose: () => void
  onPurchase: (itemId: string) => void
  purchasing: boolean
  error: string | null
}

function getIconComponent(iconName: string) {
  const pascalCase = iconName
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
  return (LucideIcons as any)[pascalCase] || null
}

export function IconPackModal({
  item,
  userCoins,
  onClose,
  onPurchase,
  purchasing,
  error,
}: IconPackModalProps) {
  const canAfford = userCoins >= item.price.coins
  const shortage = item.price.coins - userCoins

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border p-5">
          <div>
            <h2 className="text-xl font-semibold text-foreground">{item.name}</h2>
            <p className="text-sm text-foreground-muted">{item.description}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 transition-colors hover:bg-surface"
            disabled={purchasing}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="max-h-[60vh] overflow-y-auto p-5">
          {/* Error Message */}
          {error && (
            <div className="mb-4 flex items-center gap-3 rounded-xl border border-accent-error/20 bg-accent-error/10 p-4 text-sm text-accent-error">
              <AlertCircle size={18} />
              <p>{error}</p>
            </div>
          )}

          {/* Icon Grid */}
          <div className="mb-6">
            <h3 className="mb-3 text-sm font-medium text-foreground-muted">
              Included Icons ({item.preview.icon_count})
            </h3>
            <div className="grid grid-cols-5 gap-3">
              {item.preview.icons.map((iconName, index) => {
                const Icon = getIconComponent(iconName)
                return (
                  <div key={index} className="flex flex-col items-center gap-2">
                    <div
                      className={`flex h-16 w-16 items-center justify-center rounded-xl ${
                        item.is_owned ? 'bg-accent-success/10' : 'bg-primary/10'
                      } transition-transform hover:scale-110`}
                    >
                      {Icon ? (
                        <Icon
                          size={28}
                          className={item.is_owned ? 'text-accent-success' : 'text-primary'}
                        />
                      ) : (
                        <div className="h-7 w-7 rounded bg-foreground-muted/20" />
                      )}
                    </div>
                    <span className="text-xs text-foreground-muted text-center line-clamp-1">
                      {iconName}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Price Info */}
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm text-foreground-muted">Price</span>
              <div className="flex items-center gap-2">
                <Coins size={18} className="text-accent-warning" />
                <span className="text-lg font-semibold text-foreground">{item.price.coins}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground-muted">Your Balance</span>
              <div className="flex items-center gap-2">
                <Coins size={18} className="text-accent-warning" />
                <span className="text-lg font-semibold text-foreground">{userCoins}</span>
              </div>
            </div>
            {!canAfford && !item.is_owned && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-accent-error/10 p-3 text-sm text-accent-error">
                <Lock size={16} />
                <span>You need {shortage} more coins to purchase this pack</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-border p-5">
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={purchasing}
              className="flex-1 rounded-xl border-2 border-border bg-background py-3 font-medium text-foreground transition hover:border-foreground-muted hover:bg-surface disabled:opacity-50"
            >
              {item.is_owned ? 'Close' : 'Cancel'}
            </button>
            {!item.is_owned && (
              <button
                onClick={() => onPurchase(item.id)}
                disabled={purchasing || !canAfford}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:opacity-90 disabled:opacity-50"
              >
                {purchasing ? (
                  <>
                    <LoadingSpinner />
                    <span>Processing...</span>
                  </>
                ) : item.is_owned ? (
                  <>
                    <CheckCircle2 size={18} />
                    <span>Owned</span>
                  </>
                ) : (
                  <>
                    <Coins size={18} />
                    <span>Purchase for {item.price.coins}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
