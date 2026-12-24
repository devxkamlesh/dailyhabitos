'use client'

import { motion } from 'framer-motion'
import { useHabits } from '@/components/providers/HabitsProvider'
import { STREAK_BADGES } from '@/lib/badges'
import { addDays } from '@/lib/habits/day'
import { daySummary, fullDays } from '@/lib/habits/rules'
import { weekdayName } from '@/lib/habits/words'
import {
  Flame, Trophy, Calendar, Target, Zap, Check, Lock, TrendingUp, Award, Star,
} from 'lucide-react'

export default function StreakPage() {
  const { habits, today, streak, badges } = useHabits()
  const { current: currentStreak, longest: longestStreak } = streak
  const milestones = STREAK_BADGES.map((badge) => ({ ...badge, earned: badges.has(badge.days) }))
  const nextMilestone = milestones.find((m) => !m.earned)
  const progressToNext = nextMilestone ? (currentStreak / nextMilestone.days) * 100 : 100
  const last7Days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((date) => ({
    day: weekdayName(date), date: Number(date.slice(8)), isToday: date === today, result: daySummary(habits, date),
  }))

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-foreground">Streak</h1>
          <p className="text-sm text-foreground-muted">Days in a row on which everything due was done. Rest days are skipped.</p>
        </div>
        <motion.div 
          whileHover={{ scale: 1.05 }}
          className="flex items-center gap-2 rounded-full border border-accent-warning/30 bg-gradient-to-r from-accent-warning/10 to-accent-warning/5 px-4 py-2"
        >
          <Flame size={20} className="text-accent-warning" />
          <span className="text-xl font-bold text-accent-warning">{currentStreak}</span>
          <span className="text-sm text-foreground-muted">{currentStreak === 1 ? 'day' : 'days'}</span>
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
              <p className="text-sm text-foreground-muted">{currentStreak === 1 ? 'day' : 'days'} in a row</p>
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
                      <span className="text-xs font-medium text-accent-success">Your best so far</span>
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
            <h3 className="mb-3 text-xs font-semibold text-foreground-muted">LAST 7 DAYS</h3>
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
                      day.result === 'kept'
                        ? 'bg-gradient-to-br from-accent-warning to-accent-warning/80 text-white shadow-md'
                        : `bg-surface text-foreground-muted ${day.isToday ? 'ring-2 ring-accent-warning/50' : ''}`
                    }`}
                  >
                    {day.result === 'kept' ? (
                      <Flame size={20} />
                    ) : (
                      <span className="text-xs font-medium">{day.result === 'rest' ? 'Rest' : day.date}</span>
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
          <p className="text-sm text-foreground-muted">Longest streak</p>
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
          <p className="text-3xl font-bold text-foreground">{fullDays(habits, today)}</p>
          <p className="text-sm text-foreground-muted">Full days</p>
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
            {milestones.filter(m => m.earned).length}/{milestones.length}
          </p>
          <p className="text-sm text-foreground-muted">Badges</p>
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
              <p className="text-xs font-semibold text-foreground-muted">NEXT BADGE</p>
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
            <p className="text-sm text-foreground-muted">{nextMilestone.name}</p>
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
          <h2 className="text-2xl font-bold text-foreground">Streak badges</h2>
          <p className="text-sm text-foreground-muted">You keep a badge once you earn it, even if the streak ends</p>
        </div>

        <div className="space-y-3">
          {milestones.map((milestone, index) => {
            const isReached = milestone.earned
            const progress = Math.min(100, (currentStreak / milestone.days) * 100)

            return (
              <motion.div 
                key={milestone.days}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.05 }}
                whileHover={{ scale: 1.01 }}
                className={`relative overflow-hidden rounded-xl border p-4 transition-all ${
                  isReached 
                    ? 'border-accent-success/30 bg-gradient-to-r from-accent-success/5 to-transparent'
                    : 'border-border bg-surface'
                }`}
              >
                {!isReached && (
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
                        isReached 
                          ? 'bg-accent-success/20' 
                          : 'bg-card'
                      }`}
                    >
                      {isReached ? (
                        <Check size={20} className="text-accent-success" />
                      ) : (
                        <Lock size={20} className="text-foreground-muted" />
                      )}
                    </motion.div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-foreground">{milestone.days}d</span>
                        <span className="text-sm text-foreground-muted">{milestone.name}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center">
                    {isReached ? (
                      <div className="flex items-center gap-1.5 rounded bg-accent-success/10 px-3 py-1.5">
                        <Check size={14} className="text-accent-success" />
                        <span className="text-sm font-semibold text-accent-success">Earned</span>
                      </div>
                    ) : (
                      <span className="text-sm font-medium text-foreground-muted">{Math.max(0, milestone.days - currentStreak)}d</span>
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
          Good to know
        </h3>
        <div className="grid gap-3 md:grid-cols-2">
          <motion.div 
            whileHover={{ scale: 1.02 }}
            className="flex items-start gap-3 rounded-lg border border-border bg-card p-4"
          >
            <Target size={20} className="mt-0.5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-semibold text-foreground">Finish what is due</p>
              <p className="text-xs text-foreground-muted">A day counts once every habit due that day is done</p>
            </div>
          </motion.div>
          <motion.div 
            whileHover={{ scale: 1.02 }}
            className="flex items-start gap-3 rounded-lg border border-border bg-card p-4"
          >
            <Trophy size={20} className="mt-0.5 shrink-0 text-accent-warning" />
            <div>
              <p className="text-sm font-semibold text-foreground">Come back after a miss</p>
              <p className="text-xs text-foreground-muted">Your longest streak and your badges stay</p>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}
