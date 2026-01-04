'use client'

import { useEffect, useState } from 'react'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import {
  Flame, Trophy, Gift, Calendar, Target, Zap, Check, Lock,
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
      day: date.toLocaleDateString('en', { weekday: 'short' }).charAt(0),
      date: date.getDate(),
      isToday: i === 6,
      completed: isCompleted,
    }
  })

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><LoadingSpinner /></div>
  }

  const currentStreak = streakData?.currentStreak || 0
  const longestStreak = streakData?.longestStreak || 0

  return (
    <div className="animate-fade-in space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Streaks</h1>
          <p className="text-foreground-muted">Keep the momentum going</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-accent-warning/30 bg-accent-warning/10 px-4 py-2">
          <Flame size={18} className="text-accent-warning" />
          <span className="font-semibold text-accent-warning">{currentStreak} days</span>
        </div>
      </div>

      {/* Current Streak Card */}
      <div className="rounded-2xl border border-border bg-card p-8 text-center">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-accent-warning/10">
          <Flame size={40} className="text-accent-warning" />
        </div>
        <p className="text-6xl font-bold text-foreground">{currentStreak}</p>
        <p className="mt-1 text-lg text-foreground-muted">day streak</p>
        {currentStreak > 0 && (
          <p className="mt-3 text-sm text-foreground-muted">
            {currentStreak >= longestStreak && longestStreak > 0
              ? "🔥 This is your best streak!"
              : "Keep going! Don't break the chain!"}
          </p>
        )}
        {currentStreak === 0 && (
          <p className="mt-3 text-sm text-foreground-muted">Complete a habit today to start your streak!</p>
        )}

        {/* Week View */}
        <div className="mt-8 flex justify-center gap-2">
          {last7Days.map((day, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <span className="text-xs text-foreground-muted">{day.day}</span>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all ${
                day.isToday
                  ? 'bg-primary text-white'
                  : day.completed
                    ? 'bg-accent-warning/20 text-accent-warning'
                    : 'bg-surface text-foreground-muted'
              }`}>
                {day.completed && !day.isToday ? (
                  <Flame size={16} />
                ) : day.isToday ? (
                  <Target size={16} />
                ) : (
                  <span className="text-xs">{day.date}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-warning/10">
            <Trophy size={20} className="text-accent-warning" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{longestStreak}</p>
          <p className="text-sm text-foreground-muted">Best Streak</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-purple/10">
            <Calendar size={20} className="text-accent-purple" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{streakData?.perfectDays || 0}</p>
          <p className="text-sm text-foreground-muted">Perfect Days</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-success/10">
            <Zap size={20} className="text-accent-success" />
          </div>
          <p className="text-2xl font-semibold text-foreground">
            {currentStreak > 0 ? Math.round((currentStreak / Math.max(longestStreak, 1)) * 100) : 0}%
          </p>
          <p className="text-sm text-foreground-muted">Of Best Streak</p>
        </div>
      </div>

      {/* Milestones */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Milestones</h2>
            <p className="text-sm text-foreground-muted">Earn rewards for maintaining your streak</p>
          </div>
        </div>

        <div className="space-y-3">
          {milestones.map((milestone) => {
            const isReached = currentStreak >= milestone.days
            const canClaim = isReached && !milestone.claimed
            const progress = Math.min(100, (currentStreak / milestone.days) * 100)

            return (
              <div key={milestone.days}
                className={`relative overflow-hidden rounded-xl border p-4 transition-all ${
                  milestone.claimed ? 'border-accent-success/30 bg-accent-success/5'
                  : canClaim ? 'border-accent-warning/50 bg-accent-warning/5'
                  : 'border-border bg-surface'
                }`}>
                {!milestone.claimed && !isReached && (
                  <div className="absolute inset-y-0 left-0 bg-accent-warning/10 transition-all" style={{ width: `${progress}%` }} />
                )}

                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                      milestone.claimed ? 'bg-accent-success/20' : isReached ? 'bg-accent-warning/20' : 'bg-card'
                    }`}>
                      {milestone.claimed ? <Check size={20} className="text-accent-success" />
                        : isReached ? <Gift size={20} className="text-accent-warning" />
                        : <Lock size={20} className="text-foreground-muted" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{milestone.days} Days</span>
                        <span className="text-sm text-foreground-muted">• {milestone.reward}</span>
                      </div>
                      <div className="mt-1 flex gap-2">
                        <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">+{milestone.xp} XP</span>
                        <span className="rounded-md bg-accent-warning/10 px-2 py-0.5 text-xs font-medium text-accent-warning">+{milestone.coins} Coins</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {!milestone.claimed && !isReached && (
                      <span className="text-sm text-foreground-muted">{milestone.days - currentStreak} days left</span>
                    )}
                    {canClaim && (
                      <button onClick={() => handleClaimMilestone(milestone.days)} disabled={claimingMilestone === milestone.days}
                        className="rounded-lg bg-accent-warning px-4 py-2 text-sm font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-50">
                        {claimingMilestone === milestone.days ? 'Claiming...' : 'Claim'}
                      </button>
                    )}
                    {milestone.claimed && <span className="text-sm font-medium text-accent-success">Claimed!</span>}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Tips */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <h3 className="mb-4 font-medium text-foreground">Streak Tips</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl bg-surface p-4">
            <Zap size={18} className="mt-0.5 text-primary" />
            <div>
              <p className="text-sm font-medium text-foreground">Complete at least 1 habit daily</p>
              <p className="text-xs text-foreground-muted">Any habit completion counts toward your streak</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl bg-surface p-4">
            <Trophy size={18} className="mt-0.5 text-accent-warning" />
            <div>
              <p className="text-sm font-medium text-foreground">Claim milestone rewards</p>
              <p className="text-xs text-foreground-muted">Earn XP and coins for reaching streak goals</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
