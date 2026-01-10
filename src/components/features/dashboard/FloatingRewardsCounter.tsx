'use client'

import { memo, useEffect, useState } from 'react'
import { Zap, Coins, Gem } from 'lucide-react'
import NumberFlow from '@number-flow/react'

interface FloatingRewardsCounterProps {
  xp: number
  coins: number
  gems?: number
  level: number
}

export const FloatingRewardsCounter = memo(function FloatingRewardsCounter({ 
  xp, 
  coins, 
  gems = 0,
  level 
}: FloatingRewardsCounterProps) {
  const [prevXP, setPrevXP] = useState(xp)
  const [prevCoins, setPrevCoins] = useState(coins)
  const [xpGlow, setXpGlow] = useState(false)
  const [coinGlow, setCoinGlow] = useState(false)

  useEffect(() => {
    if (xp > prevXP) {
      setXpGlow(true)
      setTimeout(() => setXpGlow(false), 1000)
    }
    setPrevXP(xp)
  }, [xp, prevXP])

  useEffect(() => {
    if (coins > prevCoins) {
      setCoinGlow(true)
      setTimeout(() => setCoinGlow(false), 1000)
    }
    setPrevCoins(coins)
  }, [coins, prevCoins])

  return (
    <div className="flex items-center gap-3 p-2 rounded-xl bg-card/80 backdrop-blur-sm border border-border shadow-lg">
      {/* Level Badge */}
      <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gradient-to-r from-primary/20 to-primary/10">
        <span className="text-[10px] font-bold text-primary uppercase">Lv</span>
        <NumberFlow value={level} className="text-sm font-bold text-primary" />
      </div>

      <div className="w-px h-6 bg-border" />

      {/* XP Counter */}
      <div 
        className={`flex items-center gap-1.5 px-2 py-1 rounded-lg transition-all duration-300 ${
          xpGlow ? 'bg-accent-warning/20 scale-105' : 'bg-surface'
        }`}
      >
        <Zap 
          size={14} 
          className={`transition-all duration-300 ${
            xpGlow ? 'text-accent-warning animate-pulse' : 'text-accent-warning'
          }`} 
        />
        <NumberFlow 
          value={xp} 
          className={`text-sm font-semibold transition-colors ${
            xpGlow ? 'text-accent-warning' : 'text-foreground'
          }`}
        />
        <span className="text-[10px] text-foreground-muted">XP</span>
      </div>

      {/* Coins Counter */}
      <div 
        className={`flex items-center gap-1.5 px-2 py-1 rounded-lg transition-all duration-300 ${
          coinGlow ? 'bg-yellow-500/20 scale-105' : 'bg-surface'
        }`}
      >
        <Coins 
          size={14} 
          className={`transition-all duration-300 ${
            coinGlow ? 'text-yellow-500 animate-pulse' : 'text-yellow-500'
          }`}
        />
        <NumberFlow 
          value={coins} 
          className={`text-sm font-semibold transition-colors ${
            coinGlow ? 'text-yellow-500' : 'text-foreground'
          }`}
        />
      </div>

      {/* Gems Counter (if any) */}
      {gems > 0 && (
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-surface">
          <Gem size={14} className="text-accent-purple" />
          <NumberFlow value={gems} className="text-sm font-semibold text-foreground" />
        </div>
      )}
    </div>
  )
})
