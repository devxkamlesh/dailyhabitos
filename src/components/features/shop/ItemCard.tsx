'use client'

import { Coins, Check, Clock, Sparkles } from 'lucide-react'
import { ItemPreview } from './ItemPreview'
import { rarityStyles, type ShopItem } from './types'

interface ItemCardProps {
  item: ShopItem
  onSelect: (item: ShopItem) => void
}

export function ItemCard({ item, onSelect }: ItemCardProps) {
  const canPurchase = item.can_purchase === true
  const isOwned = item.is_owned
  const isLimited = item.is_limited
  const rarity = (item.rarity || 'common') as keyof typeof rarityStyles
  const style = rarityStyles[rarity]

  return (
    <div
      onClick={() => !isOwned && onSelect(item)}
      className={`group relative cursor-pointer overflow-hidden rounded-2xl border transition-all hover:shadow-md ${
        isOwned ? 'border-accent-success/30 bg-accent-success/5' : `${style.border} ${style.bg}`
      }`}
    >
      {isLimited && (
        <div className="absolute left-2 top-2 z-10 flex items-center gap-1 rounded-full bg-accent-error px-2.5 py-1 text-xs font-medium text-white">
          <Clock size={12} />
          Limited
        </div>
      )}
      
      {isOwned && (
        <div className="absolute right-2 top-2 z-10 rounded-full bg-accent-success p-1.5">
          <Check size={14} className="text-white" />
        </div>
      )}

      <div className="p-4">
        <div className="mb-4 flex h-28 items-center justify-center rounded-xl bg-card transition-transform duration-300 group-hover:scale-105">
          <ItemPreview item={item} size={100} animate={true} />
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold text-foreground line-clamp-1">{item.name}</h3>
          <p className="text-sm text-foreground-muted line-clamp-2 h-10">{item.description}</p>
          
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${style.badge}`}>
              {rarity === 'legendary' && <Sparkles size={10} className="mr-1 inline" />}
              {item.rarity}
            </span>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-1.5">
              <div className="rounded-full bg-accent-warning/10 p-1">
                <Coins size={14} className="text-accent-warning" />
              </div>
              <span className="text-lg font-semibold text-accent-warning">{item.price_coins.toLocaleString()}</span>
            </div>
            {isOwned ? (
              <span className="flex items-center gap-1 rounded-full bg-accent-success/10 px-3 py-1 text-sm font-medium text-accent-success">
                <Check size={14} />
                Owned
              </span>
            ) : (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onSelect(item)
                }}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  canPurchase
                    ? 'bg-primary text-white hover:opacity-90'
                    : 'bg-surface text-foreground-muted'
                }`}
              >
                {canPurchase ? 'View' : 'Need more'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
