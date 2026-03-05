'use client'

import { useState } from 'react'
import { ShoppingCart, Coins, Sparkles, Package, Lock } from 'lucide-react'
import { useShop } from '@/lib/hooks/use-shop'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { IconPackCard } from '@/components/features/shop/IconPackCard'
import { IconPackModal } from '@/components/features/shop/IconPackModal'
import { PurchaseSuccessModal } from '@/components/features/shop/PurchaseSuccessModal'
import type { ShopItem, PurchaseResult } from '@/lib/hooks/use-shop'

export default function ShopPage() {
  const { items, balance, loading, purchaseItem, refetch } = useShop()
  const [selectedItem, setSelectedItem] = useState<ShopItem | null>(null)
  const [purchaseResult, setPurchaseResult] = useState<PurchaseResult | null>(null)
  const [purchasing, setPurchasing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Debug logging
  console.log('Shop Debug:', { items, balance, loading })

  const handlePurchase = async (itemId: string) => {
    setPurchasing(true)
    setError(null)

    const result = await purchaseItem(itemId)

    if (result.success && result.data) {
      setPurchaseResult(result.data)
      setSelectedItem(null)
    } else {
      setError(result.error || 'Purchase failed')
    }

    setPurchasing(false)
  }

  const handleClosePurchaseSuccess = () => {
    setPurchaseResult(null)
    refetch()
  }

  const iconPacks = items.filter((item) => item.key.endsWith('_pack'))
  const ownedPacks = iconPacks.filter((item) => item.is_owned)
  const availablePacks = iconPacks.filter((item) => !item.is_owned)

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground flex items-center gap-2">
            <ShoppingCart size={24} className="text-primary" />
            Shop
          </h1>
          <p className="text-foreground-muted">Spend your hard-earned coins on rewards</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-accent-warning/30 bg-accent-warning/10 px-4 py-2">
          <Coins size={18} className="text-accent-warning" />
          <span className="font-semibold text-accent-warning">
            {balance.coins.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Available Icon Packs */}
      {availablePacks.length > 0 && (
        <div>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <Sparkles size={20} className="text-primary" />
            Icon Packs
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {availablePacks.map((item) => (
              <IconPackCard
                key={item.id}
                item={item}
                onSelect={() => setSelectedItem(item)}
                userCoins={balance.coins}
              />
            ))}
          </div>
        </div>
      )}

      {/* Owned Packs */}
      {ownedPacks.length > 0 && (
        <div>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <Package size={20} className="text-accent-success" />
            Your Icon Packs
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ownedPacks.map((item) => (
              <IconPackCard
                key={item.id}
                item={item}
                onSelect={() => setSelectedItem(item)}
                userCoins={balance.coins}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {availablePacks.length === 0 && ownedPacks.length === 0 && (
        <div className="rounded-2xl border border-border bg-card py-24 text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
            <Lock size={40} className="text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-2">No Items Available</h2>
          <p className="text-foreground-muted max-w-md mx-auto">
            Check back soon for new icon packs and items!
          </p>
        </div>
      )}

      {/* Icon Pack Modal */}
      {selectedItem && (
        <IconPackModal
          item={selectedItem}
          userCoins={balance.coins}
          onClose={() => setSelectedItem(null)}
          onPurchase={handlePurchase}
          purchasing={purchasing}
          error={error}
        />
      )}

      {/* Purchase Success Modal */}
      {purchaseResult && (
        <PurchaseSuccessModal
          result={purchaseResult}
          onClose={handleClosePurchaseSuccess}
        />
      )}
    </div>
  )
}
