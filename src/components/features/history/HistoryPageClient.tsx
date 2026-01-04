'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { CheckCircle2, Timer, Target, TrendingUp, ArrowLeft } from 'lucide-react'
import { StatCard } from './StatCard'
import { HabitsHistoryTable } from './HabitsHistoryTable'
import { FocusHistoryList } from './FocusHistoryList'
import type { HistoryPageClientProps } from './types'

export function HistoryPageClient({ habits, habitLogs, focusSessions }: HistoryPageClientProps) {
  const [activeTab, setActiveTab] = useState<'habits' | 'focus'>('habits')

  const days = useMemo(() => {
    const result = []
    const today = new Date()
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(today.getDate() - i)
      result.push({
        date: date.toISOString().split('T')[0],
        dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: date.getDate(),
        isToday: i === 0,
      })
    }
    return result
  }, [])

  const habitsHistory = useMemo(() => {
    const map = new Map<string, Map<string, { completed: boolean; value?: number }>>()
    habits.forEach(habit => {
      const habitMap = new Map<string, { completed: boolean; value?: number }>()
      days.forEach(day => {
        const log = habitLogs.find(l => l.habit_id === habit.id && l.date === day.date)
        if (log) {
          const isCompleted = habit.type === 'numeric'
            ? (log.value || 0) >= (habit.target_value || 1)
            : log.completed
          habitMap.set(day.date, { completed: isCompleted, value: log.value })
        }
      })
      map.set(habit.id, habitMap)
    })
    return map
  }, [habits, habitLogs, days])

  const focusHistory = useMemo(() => {
    const map = new Map<string, { sessions: typeof focusSessions; totalMinutes: number }>()
    days.forEach(day => {
      const daySessions = focusSessions.filter(s => {
        const sessionDate = new Date(s.started_at).toISOString().split('T')[0]
        return sessionDate === day.date
      })
      const totalMinutes = daySessions.reduce((sum, s) => sum + Math.round(s.duration / 60), 0)
      map.set(day.date, { sessions: daySessions, totalMinutes })
    })
    return map
  }, [focusSessions, days])

  const stats = useMemo(() => {
    let totalCompleted = 0
    const totalPossible = habits.length * 7
    habits.forEach(habit => {
      const habitData = habitsHistory.get(habit.id)
      if (habitData) {
        habitData.forEach(log => {
          if (log.completed) totalCompleted++
        })
      }
    })
    const totalFocusMinutes = Array.from(focusHistory.values()).reduce((sum, d) => sum + d.totalMinutes, 0)
    const completedSessions = focusSessions.filter(s => s.status === 'completed').length
    return {
      completionRate: totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0,
      totalCompleted,
      totalFocusMinutes,
      completedSessions,
    }
  }, [habits, habitsHistory, focusHistory, focusSessions])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="p-2 rounded-lg bg-surface hover:bg-surface/80 transition">
            <ArrowLeft size={20} className="text-foreground-muted" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold">7-Day History</h1>
            <p className="text-sm text-foreground-muted">Track your progress over the last week</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Completion Rate" value={stats.completionRate} suffix="%" icon={TrendingUp} color="text-primary" bgColor="bg-primary/10" />
        <StatCard label="Habits Done" value={stats.totalCompleted} suffix={`/${habits.length * 7}`} icon={CheckCircle2} color="text-accent-success" bgColor="bg-accent-success/10" />
        <StatCard label="Focus Time" value={stats.totalFocusMinutes} suffix=" min" icon={Timer} color="text-blue-500" bgColor="bg-blue-500/10" />
        <StatCard label="Sessions" value={stats.completedSessions} suffix=" done" icon={Target} color="text-orange-500" bgColor="bg-orange-500/10" />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab('habits')}
          className={`px-4 py-2 rounded-lg font-medium transition ${
            activeTab === 'habits' ? 'bg-primary text-white' : 'text-foreground-muted hover:bg-surface'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            Habits
          </span>
        </button>
        <button
          onClick={() => setActiveTab('focus')}
          className={`px-4 py-2 rounded-lg font-medium transition ${
            activeTab === 'focus' ? 'bg-primary text-white' : 'text-foreground-muted hover:bg-surface'
          }`}
        >
          <span className="flex items-center gap-2">
            <Timer size={18} />
            Focus Sessions
          </span>
        </button>
      </div>

      {/* Content */}
      {activeTab === 'habits' ? (
        <HabitsHistoryTable habits={habits} days={days} habitsHistory={habitsHistory} />
      ) : (
        <FocusHistoryList days={days} focusHistory={focusHistory} habits={habits} />
      )}
    </div>
  )
}
