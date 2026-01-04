'use client'

import { useEffect, useState } from 'react'
import { ShoppingCart, Coins, Sparkles, Clock } from 'lucide-react'
import { api } from '@/lib/api/client'

export default function ShopPage() {
  const [coins, setCoins] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.rewards.get().then(res => {
      if (res.success && res.data) {
        setCoins(res.data.coins || 0)
      }
      setLoading(false)
    })
  }, [])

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
            {loading ? '...' : coins.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Coming Soon */}
      <div className="rounded-2xl border border-border bg-card py-24 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
          <Sparkles size={40} className="text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Shop Coming Soon!</h2>
        <p className="text-foreground-muted max-w-md mx-auto mb-6">
          We're working on amazing items, power-ups, and customizations for you. 
          Keep earning coins and stay tuned!
        </p>
        <div className="inline-flex items-center gap-2 rounded-xl bg-surface px-4 py-2 text-sm text-foreground-muted">
          <Clock size={16} />
          Expected: Q2 2026
        </div>
      </div>

      {/* Your Coins Info */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="font-semibold text-foreground mb-4">Your Balance</h3>
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent-warning/10">
            <Coins size={28} className="text-accent-warning" />
          </div>
          <div>
            <p className="text-3xl font-bold text-foreground">
              {loading ? '...' : coins.toLocaleString()}
            </p>
            <p className="text-sm text-foreground-muted">Coins available</p>
          </div>
        </div>
      </div>
    </div>
  )
}
