'use client'

import { memo } from 'react'
import { Star, Zap } from 'lucide-react'
import NumberFlow from '@number-flow/react'

interface LevelProgressProps {
  level: number
  totalXP: number
}

// XP formula: XP_BASE * level * (1 + level * XP_MULTIPLIER)
// XP_BASE = 500, XP_MULTIPLIER = 0.1
function calculateXPForLevel(level: number): number {
  return Math.floor(500 * level * (1 + level * 0.1))
}

function calculateXPProgress(totalXP: number, level: number): { current: number; needed: number; percentage: number } {
  // Calculate XP spent on previous levels
  let xpSpent = 0
  for (let i = 1; i < level; i++) {
    xpSpent += calculateXPForLevel(i)
  }
  
  const currentLevelXP = totalXP - xpSpent
  const neededForNextLevel = calculateXPForLevel(level)
  const percentage = Math.min(100, Math.round((currentLevelXP / neededForNextLevel) * 100))
  
  return {
    current: currentLevelXP,
    needed: neededForNextLevel,
    percentage
  }
}

export const LevelProgress = memo(function LevelProgress({ level, totalXP }: LevelProgressProps) {
  const { current, needed, percentage } = calculateXPProgress(totalXP, level)
  const remaining = needed - current

  return (
    <div className="p-4 rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-primary/20">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary/20">
            <Star size={14} className="text-primary" />
          </div>
          <span className="text-sm font-medium text-foreground">Level Progress</span>
        </div>
        <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/20">
          <span className="text-xs font-bold text-primary">Lv.</span>
          <NumberFlow value={level} className="text-xs font-bold text-primary" />
        </div>
      </div>
      
      {/* Progress bar */}
      <div className="relative h-3 bg-surface rounded-full overflow-hidden mb-2">
        <div 
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary to-primary/70 rounded-full transition-all duration-1000 ease-out"
          style={{ width: `${percentage}%` }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent" />
        </div>
        {/* Animated shine effect */}
        <div 
          className="absolute inset-y-0 w-20 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shine"
          style={{ left: `${percentage - 10}%` }}
        />
      </div>
      
      {/* XP info */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-foreground-muted">
          <NumberFlow value={current} /> / <NumberFlow value={needed} /> XP
        </span>
        <span className="flex items-center gap-1 text-primary font-medium">
          <Zap size={10} />
          <NumberFlow value={remaining} /> to level up
        </span>
      </div>
    </div>
  )
})
