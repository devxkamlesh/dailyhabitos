'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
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
    .slice(0, 6)

  const handleClaimLevel = async (level: number) => {
    setClaimingLevel(level)
    const result = await api.levels.claimReward(level)
    if (result.success) {
      setRewards((prev) => prev.map((r) => (r.level === level ? { ...r, is_claimed: true } : r)))
    }
    setClaimingLevel(null)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-8">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-foreground">Progress</h1>
          <p className="text-sm text-foreground-muted">Track your growth and achievements</p>
        </div>
        <motion.div 
          whileHover={{ scale: 1.05 }}
          className="flex items-center gap-2 rounded-xl border border-primary/30 bg-gradient-to-r from-primary/10 to-primary/5 px-4 py-2"
        >
          <Star size={20} className="text-primary" />
          <span className="text-xl font-bold text-primary">Level {levelProgress.level}</span>
        </motion.div>
      </motion.div>

      {/* Hero Section - Level Card Only */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/5 p-8"
      >
        <div className="absolute right-0 top-0 h-48 w-48 rounded-full bg-primary/5 blur-3xl" />
        
        <div className="relative flex items-center gap-6">
          <motion.div 
            whileHover={{ scale: 1.1, rotate: 5 }}
            className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/10"
          >
            <span className="text-5xl font-bold text-primary">{levelProgress.level}</span>
          </motion.div>
          
          <div className="flex-1">
            <h2 className="text-3xl font-bold text-foreground">{levelProgress.title}</h2>
            <p className="mt-1 text-sm text-foreground-muted">
              {levelProgress.totalXp.toLocaleString()} Total XP
            </p>

            {/* XP Progress */}
            <div className="mt-4">
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-foreground-muted">Level {levelProgress.level + 1}</span>
                <span className="font-semibold text-foreground">
                  {levelProgress.currentXp.toLocaleString()} / {levelProgress.nextLevelXp.toLocaleString()}
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-surface">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${levelProgress.progress}%` }}
                  transition={{ delay: 0.3, duration: 0.8 }}
                  className="h-full rounded-full bg-gradient-to-r from-primary to-primary/60"
                />
              </div>
              <p className="mt-2 text-xs text-foreground-muted">
                {(levelProgress.nextLevelXp - levelProgress.currentXp).toLocaleString()} XP to next level
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-3">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          whileHover={{ scale: 1.02 }}
          className="rounded-xl border border-border bg-gradient-to-br from-card to-surface p-5"
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Zap size={24} className="text-primary" />
          </div>
          <p className="text-3xl font-bold text-foreground">{levelProgress.totalXp.toLocaleString()}</p>
          <p className="text-sm text-foreground-muted">Total XP</p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          whileHover={{ scale: 1.02 }}
          className="rounded-xl border border-border bg-gradient-to-br from-card to-surface p-5"
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-warning/10">
            <Trophy size={24} className="text-accent-warning" />
          </div>
          <p className="text-3xl font-bold text-foreground">{earnedCount}</p>
          <p className="text-sm text-foreground-muted">Badges Earned</p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          whileHover={{ scale: 1.02 }}
          className="rounded-xl border border-border bg-gradient-to-br from-card to-surface p-5"
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-purple/10">
            <Gift size={24} className="text-accent-purple" />
          </div>
          <p className="text-3xl font-bold text-foreground">
            {rewards.filter((r) => r.is_claimed).length}
          </p>
          <p className="text-sm text-foreground-muted">Rewards Claimed</p>
        </motion.div>
      </div>

      {/* Claimable Rewards Alert */}
      {claimableLevelRewards.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex items-center gap-3 rounded-xl border border-accent-warning/30 bg-gradient-to-r from-accent-warning/10 to-accent-warning/5 p-4"
        >
          <motion.div 
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-warning/20"
          >
            <Gift size={24} className="text-accent-warning" />
          </motion.div>
          <div>
            <p className="font-semibold text-foreground">
              {claimableLevelRewards.length} reward{claimableLevelRewards.length > 1 ? 's' : ''} available!
            </p>
            <p className="text-sm text-foreground-muted">Scroll down to claim your rewards</p>
          </div>
        </motion.div>
      )}

      {/* Level Rewards */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="rounded-2xl border border-border bg-card p-6"
      >
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground">Level Rewards</h2>
            <p className="text-sm text-foreground-muted">Unlock rewards as you level up</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-2">
            <Star size={16} className="text-primary" />
            <span className="text-sm font-semibold text-primary">Level {levelProgress.level}</span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rewards.slice(0, 20).map((reward, index) => {
            const isUnlocked = levelProgress.level >= reward.level
            const canClaim = isUnlocked && !reward.is_claimed

            return (
              <motion.div
                key={reward.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + index * 0.02 }}
                whileHover={{ scale: 1.02 }}
                className={`rounded-xl border p-4 transition-all ${
                  reward.is_claimed
                    ? 'border-accent-success/30 bg-gradient-to-br from-accent-success/5 to-transparent'
                    : canClaim
                      ? 'border-accent-warning/50 bg-gradient-to-br from-accent-warning/5 to-transparent'
                      : 'border-border bg-surface'
                } ${!isUnlocked ? 'opacity-50' : ''}`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <motion.div 
                      whileHover={{ scale: 1.1, rotate: 5 }}
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        reward.is_claimed
                          ? 'bg-accent-success/20'
                          : canClaim
                            ? 'bg-accent-warning/20'
                            : 'bg-card'
                      }`}
                    >
                      {reward.is_claimed ? (
                        <Check size={20} className="text-accent-success" />
                      ) : isUnlocked ? (
                        <Gift size={20} className="text-accent-warning" />
                      ) : (
                        <Lock size={20} className="text-foreground-muted" />
                      )}
                    </motion.div>
                    <span className="text-lg font-bold text-foreground">Lv. {reward.level}</span>
                  </div>
                </div>

                <div className="mb-3 flex flex-wrap gap-1.5">
                  {reward.coin_reward > 0 && (
                    <span className="rounded-md bg-accent-warning/10 px-2 py-1 text-xs font-semibold text-accent-warning">
                      +{reward.coin_reward} Coins
                    </span>
                  )}
                  {reward.unlock_type && (
                    <span className="rounded-md bg-accent-purple/10 px-2 py-1 text-xs font-semibold capitalize text-accent-purple">
                      {reward.unlock_type}
                    </span>
                  )}
                </div>

                {canClaim && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleClaimLevel(reward.level)}
                    disabled={claimingLevel === reward.level}
                    className="w-full rounded-lg bg-gradient-to-r from-accent-warning to-accent-warning/80 px-4 py-2 text-sm font-semibold text-black transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {claimingLevel === reward.level ? 'Claiming...' : 'Claim'}
                  </motion.button>
                )}
              </motion.div>
            )
          })}
        </div>
      </motion.div>

      {/* Recent Badges */}
      {recentBadges.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="rounded-2xl border border-border bg-card p-6"
        >
          <div className="mb-5 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
              <Award size={20} className="text-accent-warning" />
              Recent Badges
            </h2>
            <Link
              href="/achievements"
              className="flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-primary/80"
            >
              View All ({earnedCount}/{totalCount}) <ChevronRight size={16} />
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
            {recentBadges.map((badge, index) => {
              const iconData = iconConfig[badge.icon || 'award'] || { icon: Award, color: 'text-blue-500' }
              const IconComponent = iconData.icon
              return (
                <motion.div
                  key={badge.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 + index * 0.05 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                  className="flex flex-col items-center rounded-xl border border-border bg-surface p-4"
                >
                  <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
                    <IconComponent size={28} className={iconData.color} />
                  </div>
                  <p className="text-center text-xs font-medium text-foreground">{badge.name}</p>
                  <p className="text-[10px] capitalize text-foreground-muted">{badge.rarity}</p>
                </motion.div>
              )
            })}
          </div>
        </motion.div>
      )}

      {/* How to Earn XP */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-transparent p-6"
      >
        <h3 className="mb-5 flex items-center gap-2 text-lg font-bold text-foreground">
          <Zap size={20} className="text-primary" />
          How to Earn XP
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { action: 'Complete a habit', xp: '+10 XP', icon: Target },
            { action: 'Perfect day (all habits)', xp: '+50 XP', icon: Star },
            { action: 'Complete focus session', xp: '+25 XP', icon: Zap },
            { action: 'Maintain weekly streak', xp: '+100 XP', icon: TrendingUp },
          ].map((item, i) => {
            const Icon = item.icon
            return (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.65 + i * 0.05 }}
                whileHover={{ scale: 1.02 }}
                className="flex items-center justify-between rounded-xl border border-border bg-card p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <Icon size={20} className="text-primary" />
                  </div>
                  <span className="text-sm font-medium text-foreground">{item.action}</span>
                </div>
                <span className="text-sm font-bold text-primary">{item.xp}</span>
              </motion.div>
            )
          })}
        </div>
      </motion.div>
    </div>
  )
}
