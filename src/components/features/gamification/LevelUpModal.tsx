'use client'

import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { Crown, Zap, Coins, Gift, Sparkles } from 'lucide-react'

interface LevelUpModalProps {
  isOpen: boolean
  onClose: () => void
  newLevel: number
  newTitle: string
  rewards?: {
    coins: number
    streakFreezes: number
    unlocks: { type: string; value: string }[]
  }
}

const titleIcons: Record<string, string> = {
  Beginner: '🌱',
  Apprentice: '🌿',
  Practitioner: '🌳',
  Expert: '⭐',
  Master: '🔥',
  Grandmaster: '💎',
  Legend: '👑',
}

export function LevelUpModal({ isOpen, onClose, newLevel, newTitle, rewards }: LevelUpModalProps) {
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setShowConfetti(true)
      const timer = setTimeout(() => setShowConfetti(false), 3000)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="" size="md">
      <div className="relative overflow-hidden py-8 text-center">
        {/* Confetti effect */}
        {showConfetti && (
          <div className="pointer-events-none absolute inset-0">
            {[...Array(20)].map((_, i) => (
              <div
                key={i}
                className="absolute animate-bounce"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 0.5}s`,
                  animationDuration: `${1 + Math.random()}s`,
                }}
              >
                <Sparkles
                  size={16}
                  className={`text-${['yellow', 'purple', 'blue', 'pink'][Math.floor(Math.random() * 4)]}-500`}
                />
              </div>
            ))}
          </div>
        )}

        {/* Level Up Badge */}
        <div className="relative mx-auto mb-6 w-fit">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-primary via-purple-500 to-pink-500 text-4xl font-bold text-white shadow-2xl shadow-primary/50">
            {newLevel}
          </div>
          <div className="absolute -right-2 -top-2 rounded-full bg-yellow-500 p-2 shadow-lg">
            <Crown size={20} className="text-white" />
          </div>
        </div>

        {/* Title */}
        <h2 className="mb-2 text-3xl font-bold">Level Up!</h2>
        <p className="mb-6 text-lg text-foreground-muted">
          You've reached Level {newLevel}
        </p>

        {/* New Title */}
        <div className="mx-auto mb-6 w-fit rounded-xl bg-gradient-to-r from-primary/20 to-purple-500/20 px-6 py-3">
          <p className="text-sm text-foreground-muted">New Title</p>
          <p className="text-xl font-bold">
            {titleIcons[newTitle] || '🏆'} {newTitle}
          </p>
        </div>

        {/* Rewards */}
        {rewards && (rewards.coins > 0 || rewards.streakFreezes > 0 || rewards.unlocks.length > 0) && (
          <div className="mb-6 rounded-xl border border-border bg-surface p-4">
            <p className="mb-3 flex items-center justify-center gap-2 font-semibold">
              <Gift size={18} className="text-primary" />
              Rewards Earned
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {rewards.coins > 0 && (
                <div className="flex items-center gap-2 rounded-lg bg-yellow-500/10 px-3 py-2">
                  <Coins size={16} className="text-yellow-500" />
                  <span className="font-medium text-yellow-500">+{rewards.coins} coins</span>
                </div>
              )}
              {rewards.streakFreezes > 0 && (
                <div className="flex items-center gap-2 rounded-lg bg-blue-500/10 px-3 py-2">
                  <Zap size={16} className="text-blue-500" />
                  <span className="font-medium text-blue-500">
                    +{rewards.streakFreezes} shield
                  </span>
                </div>
              )}
              {rewards.unlocks.map((unlock, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-lg bg-purple-500/10 px-3 py-2"
                >
                  <Sparkles size={16} className="text-purple-500" />
                  <span className="font-medium capitalize text-purple-500">
                    {unlock.type}: {unlock.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Motivational Quote */}
        <p className="mb-6 text-sm italic text-foreground-muted">
          "Every level is a step closer to your best self."
        </p>

        {/* Continue Button */}
        <button
          onClick={onClose}
          className="w-full rounded-xl bg-gradient-to-r from-primary to-purple-500 py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:opacity-90"
        >
          Continue
        </button>
      </div>
    </Modal>
  )
}
