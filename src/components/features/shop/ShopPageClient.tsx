'use client'

import { useState } from 'react'
import { api } from '@/lib/api/client'
import { ShoppingCart, Coins, Check, Crown, ArrowRight, Star, Flame, Zap } from 'lucide-react'
import Link from 'next/link'
import { ItemCard } from './ItemCard'
import { ItemDetailModal } from './ItemDetailModal'
import { categories, type CategoryTab, type ShopItem, type ShopPageClientProps } from './types'

export function ShopPageClient({ initialItems, initialRewards, plan }: ShopPageClientProps) {
  const [items, setItems] = useState<ShopItem[]>(initialItems)
  const [rewards, setRewards] = useState(initialRewards)
  const [activeCategory, setActiveCategory] = useState<CategoryTab>('all')
  const [purchasingId, setPurchasingId] = useState<string | null>(null)
  const [purchaseSuccess, setPurchaseSuccess] = useState<string | null>(null)
  const [selectedItem, setSelectedItem] = useState<ShopItem | null>(null)

  const showUpgradeBanner = plan === 'free' || plan === 'pro'
  const upgradeBannerText = plan === 'free' 
    ? { title: 'Upgrade to Pro', desc: 'Get 10% shop discount + 1.1x XP & coins!' }
    : { title: 'Upgrade to Premium', desc: 'Get 25% shop discount + 1.3x XP & coins!' }
  const userCoins = rewards.coins || 0

  const filteredItems = activeCategory === 'all' 
    ? items 
    : items.filter((item) => item.category === activeCategory)

  const groupedItems = activeCategory === 'all' 
    ? categories.slice(1).map(cat => ({
        ...cat,
        items: items.filter(item => item.category === cat.id)
      })).filter(group => group.items.length > 0)
    : null

  const handlePurchase = async (itemId: string, itemName: string) => {
    setPurchasingId(itemId)
    const response = await api.shop.purchase(itemId)
    setPurchasingId(null)

    if (response.success) {
      setPurchaseSuccess(itemName)
      setSelectedItem(null)
      setTimeout(() => setPurchaseSuccess(null), 3000)
      setItems((prev) => prev.map((item) => 
        item.id === itemId ? { ...item, is_owned: true } : item
      ))
      const rewardsResponse = await api.rewards.get()
      if (rewardsResponse.success && rewardsResponse.data) {
        setRewards(rewardsResponse.data)
      }
    }
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Shop</h1>
          <p className="text-foreground-muted">Spend your hard-earned coins on rewards</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-accent-warning/30 bg-accent-warning/10 px-4 py-2">
          <Coins size={18} className="text-accent-warning" />
          <span className="font-semibold text-accent-warning">{userCoins.toLocaleString()}</span>
        </div>
      </div>

      {/* Upgrade Banner */}
      {showUpgradeBanner && (
        <div className="flex items-center justify-between rounded-2xl border border-primary/30 bg-primary/5 p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Crown size={24} className="text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">{upgradeBannerText.title}</h3>
              <p className="text-sm text-foreground-muted">{upgradeBannerText.desc}</p>
            </div>
          </div>
          <Link
            href="/pricing"
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 font-medium text-white transition hover:opacity-90"
          >
            View Plans
            <ArrowRight size={16} />
          </Link>
        </div>
      )}

      {/* Purchase Success Toast */}
      {purchaseSuccess && (
        <div className="fixed right-4 top-4 z-50 rounded-xl border border-accent-success/30 bg-card p-4 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-success/10">
              <Check size={20} className="text-accent-success" />
            </div>
            <div>
              <p className="font-medium text-accent-success">Purchase Successful!</p>
              <p className="text-sm text-foreground-muted">You now own {purchaseSuccess}</p>
            </div>
          </div>
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {categories.map((cat) => {
          const Icon = cat.icon
          const count = cat.id === 'all' ? items.length : items.filter(i => i.category === cat.id).length
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                activeCategory === cat.id
                  ? 'bg-primary text-white'
                  : 'border border-border bg-card text-foreground-muted hover:bg-surface hover:text-foreground'
              }`}
            >
              <Icon size={16} />
              {cat.label}
              <span className={`rounded-full px-2 py-0.5 text-xs ${
                activeCategory === cat.id ? 'bg-white/20' : 'bg-foreground-muted/10'
              }`}>
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Items Display */}
      {activeCategory === 'all' && groupedItems ? (
        <div className="space-y-8">
          {groupedItems.map((group) => {
            const GroupIcon = group.icon
            return (
              <div key={group.id}>
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                    <GroupIcon size={18} className="text-primary" />
                  </div>
                  <h2 className="text-lg font-semibold text-foreground">{group.label}</h2>
                  <span className="rounded-full bg-foreground-muted/10 px-2.5 py-0.5 text-sm text-foreground-muted">
                    {group.items.length}
                  </span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {group.items.map((item) => (
                    <ItemCard key={item.id} item={item} onSelect={setSelectedItem} />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => (
            <ItemCard key={item.id} item={item} onSelect={setSelectedItem} />
          ))}
        </div>
      )}

      {/* Empty State */}
      {filteredItems.length === 0 && (
        <div className="rounded-2xl border border-border bg-card py-16 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface">
            <ShoppingCart size={32} className="text-foreground-muted" />
          </div>
          <h3 className="font-semibold text-foreground">No items found</h3>
          <p className="mt-1 text-sm text-foreground-muted">
            {activeCategory === 'seasonal' ? 'Check back during special events!' : 'Try a different category'}
          </p>
        </div>
      )}

      {/* How to Earn Coins */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
          <Star size={18} className="text-accent-warning" />
          How to Earn Coins
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Check, color: 'text-accent-success', bg: 'bg-accent-success/10', title: 'Complete Habits', desc: '5-15 coins per habit' },
            { icon: Flame, color: 'text-accent-warning', bg: 'bg-accent-warning/10', title: 'Maintain Streaks', desc: 'Bonus at milestones' },
            { icon: Zap, color: 'text-accent-purple', bg: 'bg-accent-purple/10', title: 'Level Up', desc: 'Claim level rewards' },
            { icon: Star, color: 'text-accent-warning', bg: 'bg-accent-warning/10', title: 'Earn Badges', desc: 'Badges give coins' },
          ].map((item, i) => (
            <div key={i} className="rounded-xl bg-surface p-4">
              <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${item.bg}`}>
                <item.icon size={18} className={item.color} />
              </div>
              <h3 className="font-medium text-foreground">{item.title}</h3>
              <p className="text-sm text-foreground-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Item Detail Modal */}
      {selectedItem && (
        <ItemDetailModal
          item={selectedItem}
          userCoins={userCoins}
          isPurchasing={purchasingId === selectedItem.id}
          onClose={() => setSelectedItem(null)}
          onPurchase={() => handlePurchase(selectedItem.id, selectedItem.name)}
        />
      )}
    </div>
  )
}
