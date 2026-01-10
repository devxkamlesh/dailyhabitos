'use client'

import { useState, memo } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api/client'
import { CheckCircle, Target, Flame, Zap, Timer, Clock, RefreshCw, TrendingUp } from 'lucide-react'
import NumberFlow from '@number-flow/react'

interface Habit {
  id: string
  name: string
  category: string
  type: string
  target_value?: number
  target_unit?: string
  xp_reward?: number
  current_streak?: number
  completed_today: boolean
  current_value?: number | null
  requires_focus?: boolean
  start_time?: string
}

export function HabitsList({ initialHabits, percentage }: { initialHabits: Habit[]; percentage: number }) {
  const [habits, setHabits] = useState(initialHabits)
  const [processing, setProcessing] = useState<Set<string>>(new Set())
  const [syncing, setSyncing] = useState(false)
  const completed = habits.filter((h) => h.completed_today).length
  const total = habits.length

  const handleToggle = async (habit: Habit) => {
    if (processing.has(habit.id) || habit.requires_focus || habit.target_unit === 'minutes') return
    setProcessing((prev) => new Set(prev).add(habit.id))
    try {
      const response = await api.habits.toggle(habit.id)
      if (response.success) {
        setHabits((prev) => prev.map((h) => h.id === habit.id ? { ...h, completed_today: !h.completed_today } : h))
        window.dispatchEvent(new CustomEvent('habitUpdated'))
      }
    } catch (e) { console.error('Failed to toggle habit:', e) }
    finally { setProcessing((prev) => { const next = new Set(prev); next.delete(habit.id); return next }) }
  }

  const handleRefresh = async () => {
    setSyncing(true)
    try {
      const response = await api.habits.getAll()
      if (response.success && response.data) {
        setHabits(response.data as unknown as Habit[])
      }
    } catch (e) { console.error('Failed to refresh habits:', e) }
    finally { setSyncing(false) }
  }

  const formatTime = (timeStr?: string) => {
    if (!timeStr) return null
    const [hours, minutes] = timeStr.split(':').map(Number)
    const period = hours >= 12 ? 'PM' : 'AM'
    const displayHours = hours % 12 || 12
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 flex flex-col h-[500px]">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-primary/10">
            <Target size={18} className="text-primary" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">Today's Habits</h2>
            <p className="text-xs text-foreground-muted">{completed} of {total} completed</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleRefresh}
            disabled={syncing}
            className="p-1.5 rounded-lg hover:bg-surface transition-colors disabled:opacity-50"
            title="Refresh habits"
          >
            <RefreshCw size={14} className={`text-foreground-muted ${syncing ? 'animate-spin' : ''}`} />
          </button>
          <Link href="/habits" className="text-xs text-primary font-medium hover:underline">
            View all
          </Link>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-slim">
        {habits.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-surface flex items-center justify-center mb-3">
              <Target size={24} className="text-foreground-muted" />
            </div>
            <p className="text-sm font-medium text-foreground">No habits yet</p>
            <p className="text-xs text-foreground-muted">Start building your routine</p>
          </div>
        ) : (
          habits.map((habit) => (
            <HabitItem 
              key={habit.id} 
              habit={habit} 
              processing={processing.has(habit.id)} 
              onToggle={() => handleToggle(habit)}
              formatTime={formatTime}
            />
          ))
        )}
      </div>
    </div>
  )
}

const HabitItem = memo(function HabitItem({ 
  habit, 
  processing, 
  onToggle,
  formatTime 
}: { 
  habit: Habit
  processing: boolean
  onToggle: () => void
  formatTime: (time?: string) => string | null
}) {
  const [showXPPreview, setShowXPPreview] = useState(false)
  const isCompleted = habit.completed_today
  const isFocusHabit = habit.requires_focus || habit.target_unit === 'minutes'
  const isNumeric = habit.type === 'numeric'
  const currentValue = habit.current_value || 0
  const targetValue = habit.target_value || 1
  const progressPercent = isNumeric ? Math.min(100, Math.round((currentValue / targetValue) * 100)) : 0
  const streak = habit.current_streak ?? 0
  const xpReward = habit.xp_reward || 10

  return (
    <div 
      className={`p-3 rounded-xl transition-all group ${
        isCompleted 
          ? 'bg-accent-success/10 border border-accent-success/20' 
          : 'bg-surface hover:bg-surface-secondary hover:shadow-md'
      }`}
      onMouseEnter={() => setShowXPPreview(true)}
      onMouseLeave={() => setShowXPPreview(false)}
    >
      <div className="flex items-start gap-3">
        {/* Status indicator line */}
        <div className={`w-1 self-stretch rounded-full transition-all ${
          isCompleted ? 'bg-accent-success' : 
          isFocusHabit ? 'bg-accent-warning' : 
          'bg-primary'
        }`} />
        
        <div className="flex-1 min-w-0">
          {/* Time & Category & Streak */}
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            {habit.start_time && (
              <>
                <Clock size={10} className="text-foreground-muted" />
                <span className="text-[10px] font-medium text-foreground-muted">
                  {formatTime(habit.start_time)}
                </span>
              </>
            )}
            <span className="text-[10px] font-medium text-foreground-muted uppercase tracking-wide">
              {habit.category}
            </span>
            
            {/* Enhanced Streak Flame */}
            {streak > 0 && (
              <div className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-full ${
                streak >= 7 ? 'bg-gradient-to-r from-orange-500/20 to-red-500/20' : 'bg-accent-warning/10'
              }`}>
                <Flame 
                  size={10} 
                  className={`${
                    streak >= 7 ? 'text-orange-500 animate-pulse' : 'text-accent-warning'
                  }`}
                />
                <span className={`text-[10px] font-bold ${
                  streak >= 7 ? 'text-orange-500' : 'text-accent-warning'
                }`}>
                  {streak}
                </span>
              </div>
            )}
            
            {isCompleted && (
              <span className="px-1.5 py-0.5 bg-accent-success/20 text-accent-success text-[8px] font-bold rounded uppercase">
                Done
              </span>
            )}
            
            {/* XP Preview on hover */}
            {showXPPreview && !isCompleted && (
              <span className="flex items-center gap-0.5 px-1.5 py-0.5 bg-primary/10 rounded-full text-[10px] font-medium text-primary animate-fade-in">
                <Zap size={8} />+{xpReward} XP
              </span>
            )}
          </div>
          
          {/* Habit Name */}
          <h3 className={`text-sm font-medium truncate ${
            isCompleted ? 'text-foreground-muted line-through' : 'text-foreground'
          }`}>
            {habit.name}
          </h3>
          
          {/* Progress bar for numeric habits */}
          {isNumeric && !isCompleted && (
            <div className="mt-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-foreground-muted">
                  {currentValue}/{targetValue} {habit.target_unit || ''}
                </span>
                <span className="text-[10px] font-medium text-primary">{progressPercent}%</span>
              </div>
              <div className="h-1.5 bg-surface-secondary rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-primary to-primary/70 rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="flex-shrink-0">
          {isFocusHabit && !isCompleted ? (
            <Link 
              href={`/focus?habit=${habit.id}`} 
              className="flex items-center gap-1 px-2.5 py-1.5 bg-accent-warning/10 text-accent-warning rounded-lg text-[10px] font-semibold hover:bg-accent-warning/20 hover:scale-105 transition-all"
            >
              <Timer size={12} />
              Start
            </Link>
          ) : !isCompleted ? (
            <button
              onClick={onToggle}
              disabled={processing}
              className={`flex items-center gap-1 px-2.5 py-1.5 bg-primary/10 text-primary rounded-lg text-[10px] font-semibold hover:bg-primary/20 hover:scale-105 transition-all ${processing ? 'opacity-50 scale-95' : ''}`}
            >
              <Zap size={12} className={processing ? 'animate-pulse' : ''} />
              +{xpReward}
            </button>
          ) : (
            <div className="flex items-center gap-1 px-2.5 py-1.5 bg-accent-success/10 rounded-lg">
              <CheckCircle size={12} className="text-accent-success" />
              <span className="text-[10px] font-medium text-accent-success">+{xpReward}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
})
