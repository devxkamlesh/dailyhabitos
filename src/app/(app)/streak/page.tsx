'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { StreakPageSkeleton } from '@/components/features/streak/StreakPageSkeleton'
import { SuccessAnimation } from '@/components/ui/success-animation'
import {
  Flame, Trophy, Gift, Calendar, Target, Zap, Check, Lock, TrendingUp, Award, Star,
} from 'lucide-react'

interface StreakData {
  currentStreak: number
  longestStreak: number
  perfectDays: number
  lastActivityDate: string | null
}

interface StreakMilestone {
  days: number
  reward: string
  xp: number
  coins: number
  claimed: boolean
}

const STREAK_MILESTONES = [
  { days: 7, reward: 'Week Warrior', xp: 50, coins: 25 },
  { days: 14, reward: 'Fortnight Fighter', xp: 100, coins: 50 },
  { days: 30, reward: 'Monthly Master', xp: 200, coins: 100 },
  { days: 60, reward: 'Discipline Warrior', xp: 400, coins: 200 },
  { days: 100, reward: 'Century Champion', xp: 750, coins: 400 },
  { days: 365, reward: 'Year Legend', xp: 2000, coins: 1000 },
]

export default function StreakPage() {
  const [loading, setLoading] = useState(true)
  const [streakData, setStreakData] = useState<StreakData | null>(null)
  const [milestones, setMilestones] = useState<StreakMilestone[]>([])
  const [claimingMilestone, setClaimingMilestone] = useState<number | null>(null)
  const [showSuccess, setShowSuccess] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    async function fetchData() {
      try {
        const [streakRes, statsRes] = await Promise.all([
          fetch('/api/streaks'),
          fetch('/api/habits/stats')
        ])
        
        if (streakRes.ok) {
          const data = await streakRes.json()
          let realPerfectDays = data.data?.perfectDays || data.data?.perfect_days || 0
          if (statsRes.ok) {
            const statsData = await statsRes.json()
            if (statsData.success && statsData.data?.perfectDays !== undefined) {
              realPerfectDays = statsData.data.perfectDays
            }
          }
          
          setStreakData({
            currentStreak: data.data?.globalStreak || data.data?.global_streak || data.data?.current_streak || 0,
            longestStreak: data.data?.longestStreak || data.data?.longest_streak || 0,
            perfectDays: realPerfectDays,
            lastActivityDate: data.data?.lastActivityDate || data.data?.last_activity_date || null,
          })

          const milestonesRes = await fetch('/api/streaks/milestones')
          if (milestonesRes.ok) {
            const milestonesData = await milestonesRes.json()
            if (milestonesData.success && milestonesData.data) {
              const apiMilestones = milestonesData.data as Array<{ milestone: number; xp: number; coins: number; claimed: boolean }>
              setMilestones(STREAK_MILESTONES.map((m) => {
                const apiMilestone = apiMilestones.find((am) => am.milestone === m.days)
                return { ...m, claimed: apiMilestone?.claimed || false }
              }))
            } else {
              setMilestones(STREAK_MILESTONES.map((m) => ({ ...m, claimed: false })))
            }
          } else {
            setMilestones(STREAK_MILESTONES.map((m) => ({ ...m, claimed: false })))
          }
        }
      } catch (error) {
        console.error('Failed to fetch streak data:', error)
        setMilestones(STREAK_MILESTONES.map((m) => ({ ...m, claimed: false })))
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleClaimMilestone = async (days: number) => {
    setClaimingMilestone(days)
    try {
      const res = await fetch('/api/streaks/milestones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ milestone: days }),
      })
      if (res.ok) {
        setMilestones((prev) => prev.map((m) => (m.days === days ? { ...m, claimed: true } : m)))
        const milestone = milestones.find(m => m.days === days)
        if (milestone) {
          setSuccessMessage(`${milestone.reward} unlocked! +${milestone.xp} XP`)
          setShowSuccess(true)
        }
      }
    } catch (error) {
      console.error('Failed to claim milestone:', error)
    } finally {
      setClaimingMilestone(null)
    }
  }

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - i))
    const daysFromToday = 6 - i
    const isCompleted = streakData && streakData.currentStreak > 0 && daysFromToday < streakData.currentStreak
    return {
      day: date.toLocaleDateString('en', { weekday: 'short' }),
      date: date.getDate(),
      isToday: i === 6,
      completed: isCompleted,
    }
  })

  if (loading) {
    return <StreakPageSkeleton />
  }

  const currentStreak = streakData?.currentStreak || 0
  const longestStreak = streakData?.longestStreak || 0
  const nextMilestone = milestones.find(m => !m.claimed && currentStreak < m.days)
  const progressToNext = nextMilestone ? (currentStreak / nextMilestone.days) * 100 : 100

  return (
    <>
      <SuccessAnimation 
        show={showSuccess} 
        type="trophy" 
        message={successMessage}
        onComplete={() => setShowSuccess(false)}
        duration={2000}
      />
      <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-foreground">Streak Tracker</h1>
          <p className="text-sm text-foreground-muted">Keep the fire burning</p>
        </div>
        <motion.div 
          whileHover={{ scale: 1.05 }}
          className="flex items-center gap-2 rounded-full border border-accent-warning/30 bg-gradient-to-r from-accent-warning/10 to-accent-warning/5 px-4 py-2"
        >
          <Flame size={20} className="text-accent-warning" />
          <span className="text-xl font-bold text-accent-warning">{currentStreak}</span>
          <span className="text-sm text-foreground-muted">days</span>
        </motion.div>
      </motion.div>

      {/* Hero Streak Card */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-accent-warning/5 p-6"
      >
        <div className="absolute right-0 top-0 h-48 w-48 rounded-full bg-accent-warning/5 blur-3xl" />
        
        <div className="relative grid gap-6 lg:grid-cols-2">
          {/* Left: Current Streak */}
          <div className="flex items-center gap-4 lg:gap-6">
            <motion.div 
              whileHover={{ scale: 1.1, rotate: 5 }}
              className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-warning/20 to-accent-warning/10"
            >
              <Flame size={48} className="text-accent-warning" />
            </motion.div>
            <div>
              <p className="text-5xl font-bold text-foreground">{currentStreak}</p>
              <p className="text-sm text-foreground-muted">day streak</p>
              {currentStreak > 0 && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-accent-success/30 bg-accent-success/10 px-3 py-1"
                >
                  {currentStreak >= longestStreak && longestStreak > 0 ? (
                    <>
                      <Star size={14} className="text-accent-success" />
                      <span className="text-xs font-medium text-accent-success">Personal Best!</span>
                    </>
                  ) : (
                    <>
                      <TrendingUp size={14} className="text-primary" />
                      <span className="text-xs font-medium text-primary">Keep going!</span>
                    </>
                  )}
                </motion.div>
              )}
            </div>
          </div>

          {/* Right: Week View */}
          <div>
            <h3 className="mb-3 text-xs font-semibold text-foreground-muted">THIS WEEK</h3>
            <div className="grid grid-cols-7 gap-2">
              {last7Days.map((day, i) => (
                <motion.div 
                  key={i} 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.05 }}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span className="text-xs font-medium text-foreground-muted">{day.day.slice(0, 3)}</span>
                  <motion.div 
                    whileHover={{ scale: 1.1 }}
                    className={`flex h-12 w-12 items-center justify-center rounded-xl transition-all ${
                      day.isToday
                        ? 'bg-gradient-to-br from-accent-warning to-accent-warning/80 text-white shadow-md'
                        : day.completed
                          ? 'bg-gradient-to-br from-accent-warning/20 to-accent-warning/10 text-accent-warning'
                          : 'bg-surface text-foreground-muted'
                    }`}
                  >
                    {day.completed || day.isToday ? (
                      <Flame size={20} />
                    ) : (
                      <span className="text-xs font-medium">{day.date}</span>
                    )}
                  </motion.div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid + Next Milestone Combined */}
      <div className="grid gap-4 lg:grid-cols-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          whileHover={{ scale: 1.02 }}
          className="rounded-xl border border-border bg-gradient-to-br from-card to-surface p-5"
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-accent-warning/10">
            <Trophy size={24} className="text-accent-warning" />
          </div>
          <p className="text-3xl font-bold text-foreground">{longestStreak}</p>
          <p className="text-sm text-foreground-muted">Best Streak</p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          whileHover={{ scale: 1.02 }}
          className="rounded-xl border border-border bg-gradient-to-br from-card to-surface p-5"
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-accent-purple/10">
            <Calendar size={24} className="text-accent-purple" />
          </div>
          <p className="text-3xl font-bold text-foreground">{streakData?.perfectDays || 0}</p>
          <p className="text-sm text-foreground-muted">Perfect Days</p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          whileHover={{ scale: 1.02 }}
          className="rounded-xl border border-border bg-gradient-to-br from-card to-surface p-5"
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
            <Award size={24} className="text-primary" />
          </div>
          <p className="text-3xl font-bold text-foreground">
            {milestones.filter(m => m.claimed).length}/{milestones.length}
          </p>
          <p className="text-sm text-foreground-muted">Milestones</p>
        </motion.div>

        {/* Next Milestone */}
        {nextMilestone && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            whileHover={{ scale: 1.02 }}
            className="rounded-xl border border-primary/30 bg-gradient-to-br from-primary/5 to-transparent p-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground-muted">NEXT MILESTONE</p>
              <p className="text-2xl font-bold text-primary">{nextMilestone.days - currentStreak}d</p>
            </div>
            <div className="mb-3 h-2 overflow-hidden rounded-full bg-surface">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progressToNext}%` }}
                transition={{ delay: 0.5, duration: 0.8 }}
                className="h-full rounded-full bg-gradient-to-r from-primary to-primary/60"
              />
            </div>
            <p className="text-sm text-foreground-muted">{nextMilestone.reward}</p>
          </motion.div>
        )}
      </div>

      {/* Milestones */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="rounded-xl border border-border bg-card p-6"
      >
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-foreground">Milestone Rewards</h2>
          <p className="text-sm text-foreground-muted">Earn XP and coins for maintaining your streak</p>
        </div>

        <div className="space-y-3">
          {milestones.map((milestone, index) => {
            const isReached = currentStreak >= milestone.days
            const canClaim = isReached && !milestone.claimed
            const progress = Math.min(100, (currentStreak / milestone.days) * 100)

            return (
              <motion.div 
                key={milestone.days}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.05 }}
                whileHover={{ scale: 1.01 }}
                className={`relative overflow-hidden rounded-xl border p-4 transition-all ${
                  milestone.claimed 
                    ? 'border-accent-success/30 bg-gradient-to-r from-accent-success/5 to-transparent'
                    : canClaim 
                    ? 'border-accent-warning/50 bg-gradient-to-r from-accent-warning/5 to-transparent'
                    : 'border-border bg-surface'
                }`}
              >
                {!milestone.claimed && !isReached && (
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ delay: 0.6 + index * 0.05, duration: 0.5 }}
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary/10 to-transparent" 
                  />
                )}

                <div className="relative flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <motion.div 
                      whileHover={{ scale: 1.1, rotate: 5 }}
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                        milestone.claimed 
                          ? 'bg-accent-success/20' 
                          : isReached 
                          ? 'bg-accent-warning/20' 
                          : 'bg-card'
                      }`}
                    >
                      {milestone.claimed ? (
                        <Check size={20} className="text-accent-success" />
                      ) : isReached ? (
                        <Gift size={20} className="text-accent-warning" />
                      ) : (
                        <Lock size={20} className="text-foreground-muted" />
                      )}
                    </motion.div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-foreground">{milestone.days}d</span>
                        <span className="text-sm text-foreground-muted">{milestone.reward}</span>
                      </div>
                      <div className="mt-1.5 flex gap-2">
                        <span className="flex items-center gap-1 rounded bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                          <Zap size={12} />
                          {milestone.xp}
                        </span>
                        <span className="flex items-center gap-1 rounded bg-accent-warning/10 px-2 py-1 text-xs font-semibold text-accent-warning">
                          <Trophy size={12} />
                          {milestone.coins}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center">
                    {!milestone.claimed && !isReached && (
                      <span className="text-sm font-medium text-foreground-muted">{milestone.days - currentStreak}d</span>
                    )}
                    {canClaim && (
                      <motion.button 
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleClaimMilestone(milestone.days)} 
                        disabled={claimingMilestone === milestone.days}
                        className="rounded-lg bg-gradient-to-r from-accent-warning to-accent-warning/80 px-5 py-2 text-sm font-semibold text-black transition-opacity hover:opacity-90 disabled:opacity-50"
                      >
                        {claimingMilestone === milestone.days ? 'Claiming...' : 'Claim'}
                      </motion.button>
                    )}
                    {milestone.claimed && (
                      <div className="flex items-center gap-1.5 rounded bg-accent-success/10 px-3 py-1.5">
                        <Check size={14} className="text-accent-success" />
                        <span className="text-sm font-semibold text-accent-success">Claimed</span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </motion.div>

      {/* Tips */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="rounded-xl border border-border bg-gradient-to-br from-primary/5 to-transparent p-5"
      >
        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-foreground">
          <Zap size={20} className="text-primary" />
          Streak Tips
        </h3>
        <div className="grid gap-3 md:grid-cols-2">
          <motion.div 
            whileHover={{ scale: 1.02 }}
            className="flex items-start gap-3 rounded-lg border border-border bg-card p-4"
          >
            <Target size={20} className="mt-0.5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-semibold text-foreground">Complete 1 habit daily</p>
              <p className="text-xs text-foreground-muted">Any habit counts</p>
            </div>
          </motion.div>
          <motion.div 
            whileHover={{ scale: 1.02 }}
            className="flex items-start gap-3 rounded-lg border border-border bg-card p-4"
          >
            <Trophy size={20} className="mt-0.5 shrink-0 text-accent-warning" />
            <div>
              <p className="text-sm font-semibold text-foreground">Claim rewards</p>
              <p className="text-xs text-foreground-muted">Don't forget XP & coins</p>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
    </>
  )
}
