'use client'

import { useState } from 'react'
import { api } from '@/lib/api/client'
import {
  Zap,
  Trophy,
  Star,
  Gift,
  Target,
  ChevronRight,
  Award,
  Lock,
  Check,
  TrendingUp,
  Flame,
  Sparkles,
  Brain,
  Briefcase,
  Crown,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'

// Icon config matching achievements page
const iconConfig: Record<string, { icon: LucideIcon; color: string }> = {
  flame: { icon: Flame, color: 'text-orange-500' },
  star: { icon: Star, color: 'text-yellow-500' },
  target: { icon: Target, color: 'text-green-500' },
  sparkles: { icon: Sparkles, color: 'text-pink-500' },
  brain: { icon: Brain, color: 'text-cyan-500' },
  briefcase: { icon: Briefcase, color: 'text-purple-500' },
  crown: { icon: Crown, color: 'text-amber-500' },
  trophy: { icon: Trophy, color: 'text-yellow-500' },
  award: { icon: Award, color: 'text-blue-500' },
  zap: { icon: Zap, color: 'text-primary' },
}

interface LevelProgress {
  level: number
  title: string
  currentXp: number
  nextLevelXp: number
  progress: number
  totalXp: number
}

interface LevelReward {
  id: string
  level: number
  coin_reward: number
  streak_freeze_reward: number
  unlock_type: string | null
  unlock_value: string | null
  is_claimed: boolean
}

interface Badge {
  id: string
  name: string
  icon?: string
  rarity: string
  is_earned: boolean
  earned_at?: string
}

interface ProgressPageClientProps {
  initialLevelProgress: LevelProgress
  initialRewards: LevelReward[]
  initialStreakProgress: unknown
  initialMilestones: unknown[]
  initialBadges: Badge[]
  earnedCount: number
  totalCount: number
}

export function ProgressPageClient({
  initialLevelProgress,
  initialRewards,
  initialBadges,
  earnedCount,
  totalCount,
}: ProgressPageClientProps) {
  const [levelProgress] = useState(initialLevelProgress)
  const [rewards, setRewards] = useState(initialRewards)
  const [badges] = useState(initialBadges)
  const [claimingLevel, setClaimingLevel] = useState<number | null>(null)

  const claimableLevelRewards = rewards.filter(
    (r) => !r.is_claimed && levelProgress && r.level <= levelProgress.level
  )

  const recentBadges = badges
    .filter((b) => b.is_earned)
    .sort((a, b) => new Date(b.earned_at || 0).getTime() - new Date(a.earned_at || 0).getTime())
    .slice(0, 5)

  const handleClaimLevel = async (level: number) => {
    setClaimingLevel(level)
    const result = await api.levels.claimReward(level)
    if (result.success) {
      setRewards((prev) => prev.map((r) => (r.level === level ? { ...r, is_claimed: true } : r)))
    }
    setClaimingLevel(null)
  }

  return (
    <div className="animate-fade-in space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Progress</h1>
          <p className="text-foreground-muted">Track your growth and achievements</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2">
          <Star size={18} className="text-primary" />
          <span className="font-semibold text-primary">Level {levelProgress.level}</span>
        </div>
      </div>

      {/* Level Card */}
      <div className="rounded-2xl border border-border bg-card p-8 text-center">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
          <span className="text-4xl font-bold text-primary">{levelProgress.level}</span>
        </div>
        <h2 className="text-2xl font-semibold text-foreground">{levelProgress.title}</h2>
        <p className="mt-1 text-foreground-muted">{levelProgress.totalXp.toLocaleString()} Total XP</p>

        {/* XP Progress */}
        <div className="mx-auto mt-6 max-w-md">
          <div className="mb-2 flex justify-between text-sm">
            <span className="text-foreground-muted">Progress to Level {levelProgress.level + 1}</span>
            <span className="font-medium text-foreground">
              {levelProgress.currentXp.toLocaleString()} / {levelProgress.nextLevelXp.toLocaleString()}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${levelProgress.progress}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-foreground-muted">
            {(levelProgress.nextLevelXp - levelProgress.currentXp).toLocaleString()} XP to next level
          </p>
        </div>
      </div>

      {/* Claimable Rewards Alert */}
      {claimableLevelRewards.length > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-accent-warning/30 bg-accent-warning/10 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-warning/20">
            <Gift size={20} className="text-accent-warning" />
          </div>
          <div>
            <p className="font-medium text-foreground">
              {claimableLevelRewards.length} reward{claimableLevelRewards.length > 1 ? 's' : ''} available
            </p>
            <p className="text-sm text-foreground-muted">Scroll down to claim your rewards</p>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Zap size={20} className="text-primary" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{levelProgress.totalXp.toLocaleString()}</p>
          <p className="text-sm text-foreground-muted">Total XP</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-warning/10">
            <Trophy size={20} className="text-accent-warning" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{earnedCount}</p>
          <p className="text-sm text-foreground-muted">Badges Earned</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-purple/10">
            <Gift size={20} className="text-accent-purple" />
          </div>
          <p className="text-2xl font-semibold text-foreground">
            {rewards.filter((r) => r.is_claimed).length}
          </p>
          <p className="text-sm text-foreground-muted">Rewards Claimed</p>
        </div>
      </div>

      {/* Level Rewards */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Level Rewards</h2>
            <p className="text-sm text-foreground-muted">Unlock rewards as you level up</p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-1.5">
            <Star size={14} className="text-primary" />
            <span className="text-sm font-medium text-primary">Level {levelProgress.level}</span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rewards.slice(0, 18).map((reward) => {
            const isUnlocked = levelProgress.level >= reward.level
            const canClaim = isUnlocked && !reward.is_claimed

            return (
              <div
                key={reward.id}
                className={`rounded-xl border p-4 transition-all ${
                  reward.is_claimed
                    ? 'border-accent-success/30 bg-accent-success/5'
                    : canClaim
                      ? 'border-accent-warning/50 bg-accent-warning/5'
                      : 'border-border bg-surface'
                } ${!isUnlocked ? 'opacity-50' : ''}`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        reward.is_claimed
                          ? 'bg-accent-success/20'
                          : canClaim
                            ? 'bg-accent-warning/20'
                            : 'bg-card'
                      }`}
                    >
                      {reward.is_claimed ? (
                        <Check size={18} className="text-accent-success" />
                      ) : isUnlocked ? (
                        <Gift size={18} className="text-accent-warning" />
                      ) : (
                        <Lock size={18} className="text-foreground-muted" />
                      )}
                    </div>
                    <span className="text-lg font-semibold text-foreground">Lv. {reward.level}</span>
                  </div>
                </div>

                <div className="mb-3 flex flex-wrap gap-2">
                  {reward.coin_reward > 0 && (
                    <span className="rounded-md bg-accent-warning/10 px-2 py-1 text-xs font-medium text-accent-warning">
                      +{reward.coin_reward} Coins
                    </span>
                  )}
                  {reward.streak_freeze_reward > 0 && (
                    <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                      +{reward.streak_freeze_reward} Shield
                    </span>
                  )}
                  {reward.unlock_type && (
                    <span className="rounded-md bg-accent-purple/10 px-2 py-1 text-xs font-medium capitalize text-accent-purple">
                      {reward.unlock_type}
                    </span>
                  )}
                </div>

                {canClaim && (
                  <button
                    onClick={() => handleClaimLevel(reward.level)}
                    disabled={claimingLevel === reward.level}
                    className="w-full rounded-lg bg-accent-warning px-4 py-2 text-sm font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {claimingLevel === reward.level ? 'Claiming...' : 'Claim Reward'}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Recent Badges */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-semibold text-foreground">
            <Award size={18} className="text-accent-warning" />
            Recent Badges
          </h2>
          <Link
            href="/achievements"
            className="flex items-center gap-1 text-sm text-primary hover:underline"
          >
            View All ({earnedCount}/{totalCount}) <ChevronRight size={14} />
          </Link>
        </div>

        {recentBadges.length > 0 ? (
          <div className="flex gap-4 overflow-x-auto pb-2">
            {recentBadges.map((badge) => {
              const iconData = iconConfig[badge.icon || 'award'] || { icon: Award, color: 'text-blue-500' }
              const IconComponent = iconData.icon
              return (
                <div
                  key={badge.id}
                  className="flex min-w-[120px] flex-col items-center rounded-xl border border-border bg-surface p-4"
                >
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                    <IconComponent size={24} className={iconData.color} />
                  </div>
                  <p className="text-center text-sm font-medium text-foreground">{badge.name}</p>
                  <p className="text-xs capitalize text-foreground-muted">{badge.rarity}</p>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="rounded-xl bg-surface py-8 text-center">
            <Trophy size={32} className="mx-auto mb-2 text-foreground-muted" />
            <p className="text-foreground-muted">Complete habits to earn badges!</p>
          </div>
        )}
      </div>

      {/* How to Earn XP */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <h3 className="mb-4 font-medium text-foreground">How to Earn XP</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { action: 'Complete a habit', xp: '+10 XP', icon: Target },
            { action: 'Perfect day (all habits)', xp: '+50 XP', icon: Star },
            { action: 'Complete focus session', xp: '+25 XP', icon: Zap },
            { action: 'Maintain weekly streak', xp: '+100 XP', icon: TrendingUp },
          ].map((item, i) => {
            const Icon = item.icon
            return (
              <div key={i} className="flex items-center justify-between rounded-xl bg-surface p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                    <Icon size={18} className="text-primary" />
                  </div>
                  <span className="text-sm text-foreground">{item.action}</span>
                </div>
                <span className="text-sm font-semibold text-primary">{item.xp}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
