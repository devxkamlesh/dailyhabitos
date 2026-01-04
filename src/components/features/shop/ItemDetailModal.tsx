'use client'

import { X, Coins, Clock, Sparkles, ShoppingCart, Lock } from 'lucide-react'
import { ItemPreview } from './ItemPreview'
import { rarityStyles, type ShopItem } from './types'

interface ItemDetailModalProps {
  item: ShopItem
  userCoins: number
  isPurchasing: boolean
  onClose: () => void
  onPurchase: () => void
}

export function ItemDetailModal({ item, userCoins, isPurchasing, onClose, onPurchase }: ItemDetailModalProps) {
  const canPurchase = item.can_purchase === true
  const rarity = (item.rarity || 'common') as keyof typeof rarityStyles
  const style = rarityStyles[rarity]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-foreground-muted transition hover:bg-surface hover:text-foreground"
        >
          <X size={20} />
        </button>

        <div className="mx-auto mb-6 flex h-40 w-40 items-center justify-center rounded-2xl bg-surface">
          <ItemPreview item={item} size={140} animate={true} />
        </div>

        <div className="text-center">
          <div className="mb-2 flex items-center justify-center gap-2">
            <span className={`rounded-full px-3 py-1 text-sm font-medium capitalize ${style.badge}`}>
              {rarity === 'legendary' && <Sparkles size={12} className="mr-1 inline" />}
              {rarity}
            </span>
            {item.is_limited && (
              <span className="flex items-center gap-1 rounded-full bg-accent-error/10 px-3 py-1 text-sm font-medium text-accent-error">
                <Clock size={12} />
                Limited
              </span>
            )}
          </div>
          
          <h2 className="mb-2 text-xl font-semibold text-foreground">{item.name}</h2>
          <p className="mb-6 text-foreground-muted">{item.description}</p>

          {item.config && (
            <div className="mb-6 rounded-xl bg-surface p-4">
              <h3 className="mb-3 text-sm font-medium text-foreground-muted">What&apos;s Included</h3>
              <div className="flex flex-wrap justify-center gap-3">
                {item.config.count && (
                  <div className="rounded-lg bg-primary/10 px-3 py-2">
                    <span className="text-lg font-semibold text-primary">{item.config.count}</span>
                    <span className="ml-1 text-sm text-foreground-muted">items</span>
                  </div>
                )}
                {item.config.duration_hours && (
                  <div className="rounded-lg bg-accent-warning/10 px-3 py-2">
                    <span className="text-lg font-semibold text-accent-warning">{item.config.duration_hours}h</span>
                    <span className="ml-1 text-sm text-foreground-muted">duration</span>
                  </div>
                )}
                {item.config.multiplier && (
                  <div className="rounded-lg bg-accent-purple/10 px-3 py-2">
                    <span className="text-lg font-semibold text-accent-purple">{item.config.multiplier}x</span>
                    <span className="ml-1 text-sm text-foreground-muted">boost</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mb-6 flex items-center justify-center gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-accent-warning/10 px-4 py-2">
              <Coins size={20} className="text-accent-warning" />
              <span className="text-xl font-semibold text-accent-warning">{item.price_coins.toLocaleString()}</span>
            </div>
            {!canPurchase && (
              <span className="text-sm text-accent-error">
                Need {(item.price_coins - userCoins).toLocaleString()} more
              </span>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 rounded-xl border border-border bg-surface px-6 py-3 font-medium text-foreground transition hover:bg-card"
            >
              Cancel
            </button>
            <button
              onClick={onPurchase}
              disabled={!canPurchase || isPurchasing}
              className={`flex-1 rounded-xl px-6 py-3 font-medium transition ${
                canPurchase
                  ? 'bg-primary text-white hover:opacity-90'
                  : 'cursor-not-allowed bg-surface text-foreground-muted'
              }`}
            >
              {isPurchasing ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Purchasing...
                </span>
              ) : canPurchase ? (
                <span className="flex items-center justify-center gap-2">
                  <ShoppingCart size={18} />
                  Buy Now
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Lock size={18} />
                  Not Enough Coins
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
