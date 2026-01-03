'use client'

import Image from 'next/image'

interface PowerUpProps {
  size?: number
  className?: string
}

// 1. STREAK FREEZE
export function StreakFreezeIcon({ size = 100, className = '' }: PowerUpProps) {
  return (
    <div className={className} style={{ width: size, height: size }}>
      <Image
        src="/icons/powerups/streak-freeze.svg"
        alt="Streak Freeze"
        width={size}
        height={size}
      />
    </div>
  )
}

// 2. XP BOOST
export function XpBoostIcon({ size = 100, className = '' }: PowerUpProps) {
  return (
    <div className={className} style={{ width: size, height: size }}>
      <Image
        src="/icons/powerups/xp-boost.svg"
        alt="XP Boost"
        width={size}
        height={size}
      />
    </div>
  )
}

// 3. COIN BOOST
export function CoinBoostIcon({ size = 100, className = '' }: PowerUpProps) {
  return (
    <div className={className} style={{ width: size, height: size }}>
      <Image
        src="/icons/powerups/coin-boost.svg"
        alt="Coin Boost"
        width={size}
        height={size}
      />
    </div>
  )
}

// 4. PERFECT DAY SHIELD
export function PerfectDayShieldIcon({ size = 100, className = '' }: PowerUpProps) {
  return (
    <div className={className} style={{ width: size, height: size }}>
      <Image
        src="/icons/powerups/perfect-day-shield.svg"
        alt="Perfect Day Shield"
        width={size}
        height={size}
      />
    </div>
  )
}

// 5. STREAK RECOVERY
export function StreakRecoveryIcon({ size = 100, className = '' }: PowerUpProps) {
  return (
    <div className={className} style={{ width: size, height: size }}>
      <Image
        src="/icons/powerups/streak-recovery.svg"
        alt="Streak Recovery"
        width={size}
        height={size}
      />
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
