'use client'

import { memo, useEffect, useState } from 'react'
import { Gift, Clock, CheckCircle } from 'lucide-react'
import NumberFlow from '@number-flow/react'

interface DailyBonusTimerProps {
  lastClaimTime?: string | null
  onClaim?: () => void
  bonusXP?: number
  bonusCoins?: number
}

function getTimeUntilReset(): { hours: number; minutes: number; seconds: number } {
  const now = new Date()
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(0, 0, 0, 0)
  
  const diff = tomorrow.getTime() - now.getTime()
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((diff % (1000 * 60)) / 1000)
  
  return { hours, minutes, seconds }
}

function hasClaimedToday(lastClaimTime?: string | null): boolean {
  if (!lastClaimTime) return false
  const lastClaim = new Date(lastClaimTime)
  const today = new Date()
  return lastClaim.toDateString() === today.toDateString()
}

export const DailyBonusTimer = memo(function DailyBonusTimer({ 
  lastClaimTime,
  onClaim,
  bonusXP = 50,
  bonusCoins = 10
}: DailyBonusTimerProps) {
  const [timeLeft, setTimeLeft] = useState(getTimeUntilReset())
  const [claimed, setClaimed] = useState(hasClaimedToday(lastClaimTime))
  const [claiming, setClaiming] = useState(false)

  useEffect(() => {
    setClaimed(hasClaimedToday(lastClaimTime))
  }, [lastClaimTime])

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getTimeUntilReset())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const handleClaim = async () => {
    if (claimed || claiming) return
    setClaiming(true)
    try {
      onClaim?.()
      setClaimed(true)
    } finally {
      setClaiming(false)
    }
  }

  return (
    <div className={`p-3 rounded-xl border transition-all ${
      claimed 
        ? 'bg-surface border-border' 
        : 'bg-gradient-to-r from-accent-success/10 to-primary/10 border-accent-success/30 shadow-lg shadow-accent-success/5'
    }`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg ${claimed ? 'bg-surface-secondary' : 'bg-accent-success/20'}`}>
            {claimed ? (
              <CheckCircle size={16} className="text-accent-success" />
            ) : (
              <Gift size={16} className="text-accent-success animate-bounce" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold text-foreground">
              {claimed ? 'Bonus Claimed!' : 'Daily Bonus'}
            </p>
            {claimed ? (
              <p className="text-[10px] text-foreground-muted flex items-center gap-1">
                <Clock size={10} />
                Resets in {timeLeft.hours}h {timeLeft.minutes}m
              </p>
            ) : (
              <p className="text-[10px] text-accent-success font-medium">
                +{bonusXP} XP • +{bonusCoins} Coins
              </p>
            )}
          </div>
        </div>

        {!claimed && (
          <button
            onClick={handleClaim}
            disabled={claiming}
            className="px-3 py-1.5 bg-accent-success text-white text-xs font-semibold rounded-lg hover:bg-accent-success/90 transition-colors disabled:opacity-50"
          >
            {claiming ? '...' : 'Claim'}
          </button>
        )}
      </div>
    </div>
  )
})
