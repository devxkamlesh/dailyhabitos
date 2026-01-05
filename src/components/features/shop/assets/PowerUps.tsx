'use client'

import { Snowflake, Zap, Coins, Shield, Flame } from 'lucide-react'

interface PowerUpProps {
  size?: number
  className?: string
}

// 1. STREAK FREEZE
export function StreakFreezeIcon({ size = 100, className = '' }: PowerUpProps) {
  return (
    <div className={`flex items-center justify-center rounded-xl bg-blue-500/20 ${className}`} style={{ width: size, height: size }}>
      <Snowflake size={size * 0.6} className="text-blue-400" />
    </div>
  )
}

// 2. XP BOOST
export function XpBoostIcon({ size = 100, className = '' }: PowerUpProps) {
  return (
    <div className={`flex items-center justify-center rounded-xl bg-purple-500/20 ${className}`} style={{ width: size, height: size }}>
      <Zap size={size * 0.6} className="text-purple-400" />
    </div>
  )
}

// 3. COIN BOOST
export function CoinBoostIcon({ size = 100, className = '' }: PowerUpProps) {
  return (
    <div className={`flex items-center justify-center rounded-xl bg-yellow-500/20 ${className}`} style={{ width: size, height: size }}>
      <Coins size={size * 0.6} className="text-yellow-400" />
    </div>
  )
}

// 4. PERFECT DAY SHIELD
export function PerfectDayShieldIcon({ size = 100, className = '' }: PowerUpProps) {
  return (
    <div className={`flex items-center justify-center rounded-xl bg-green-500/20 ${className}`} style={{ width: size, height: size }}>
      <Shield size={size * 0.6} className="text-green-400" />
    </div>
  )
}

// 5. STREAK RECOVERY
export function StreakRecoveryIcon({ size = 100, className = '' }: PowerUpProps) {
  return (
    <div className={`flex items-center justify-center rounded-xl bg-orange-500/20 ${className}`} style={{ width: size, height: size }}>
      <Flame size={size * 0.6} className="text-orange-400" />
    </div>
  )
}

export const PowerUpIcons = {
  StreakFreezeIcon,
  XpBoostIcon,
  CoinBoostIcon,
  PerfectDayShieldIcon,
  StreakRecoveryIcon,
}
