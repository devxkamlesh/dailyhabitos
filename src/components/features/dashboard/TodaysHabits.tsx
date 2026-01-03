'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { HabitWithStatus } from '@/types/database'
import { 
  CheckCircle2, Circle, Target, TrendingUp, 
  Sunrise, Briefcase, Moon, Heart, Zap,
  Plus, Minus, Timer, LucideIcon
} from 'lucide-react'

interface TodaysHabitsProps {
  habits: HabitWithStatus[]
  onComplete: (id: string) => Promise<boolean>
  onUpdateValue?: (id: string, delta: number) => Promise<void>
}

const categoryIcons: Record<string, LucideIcon> = {
  morning: Sunrise,
  work: Briefcase,
  night: Moon,
  health: Heart,
  focus: Zap,
}

const categoryColors: Record<string, string> = {
  morning: 'text-orange-500',
  work: 'text-blue-500',
  night: 'text-purple-500',
  health: 'text-green-500',
  focus: 'text-yellow-500',
}

export function TodaysHabits({ habits, onComplete, onUpdateValue }: TodaysHabitsProps) {
  const [processing, setProcessing] = useState<Set<string>>(new Set())

  const completedCount = habits.filter(h => h.completed_today).length
  const totalCount = habits.length
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

  const handleToggle = async (habit: HabitWithStatus) => {
    if (processing.has(habit.id)) return
    setProcessing(prev => new Set(prev).add(habit.id))
    await onComplete(habit.id)
    setProcessing(prev => {
      const next = new Set(prev)
      next.delete(habit.id)
      return next
    })
  }

  const handleUpdateValue = async (habitId: string, delta: number) => {
    if (processing.has(habitId) || !onUpdateValue) return
    setProcessing(prev => new Set(prev).add(habitId))
    await onUpdateValue(habitId, delta)
    setProcessing(prev => {
      const next = new Set(prev)
      next.delete(habitId)
      return next
    })
  }

  return (
    <div className="bg-card p-6 rounded-2xl border border-border h-[600px] flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Tab Header */}
      <div className="flex items-center gap-1 p-1 bg-surface rounded-xl mb-4">
        <button className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium bg-card text-foreground shadow-sm">
          <Target size={16} />
          <span>Today</span>
          <span className="text-xs opacity-70 bg-surface px-1.5 py-0.5 rounded-md">
            {completedCount}/{totalCount}
          </span>
        </button>
      </div>

      {/* Progress bar */}
      {habits.length > 0 && (
        <div className="h-1.5 bg-surface rounded-full overflow-hidden mb-4">
          <div 
            className="h-full bg-gradient-to-r from-primary to-green-500 transition-all duration-300" 
            style={{ width: `${percentage}%` }} 
          />
        </div>
      )}

      {/* Habits list */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-2">
        {habits.length === 0 ? (
          <div className="text-center py-8 text-foreground-muted">
            <Target size={40} className="mx-auto mb-3 opacity-40" />
            <p className="text-sm mb-2">No habits yet</p>
            <Link href="/habits" className="text-xs text-primary hover:underline">
              Create your first habit →
            </Link>
          </div>
        ) : (
          habits.map(habit => {
            const IconComponent = categoryIcons[habit.category] || Target
            const colorClass = categoryColors[habit.category] || 'text-gray-500'
            const isNumeric = habit.type === 'numeric'
            const currentValue = habit.current_value || 0
            const targetValue = habit.target_value || 1
            const isCompleted = habit.completed_today

            return (
              <div 
                key={habit.id} 
                className={`p-3 rounded-xl border transition-all ${
                  isCompleted 
                    ? 'bg-green-500/10 border-green-500/30' 
                    : 'bg-surface border-border hover:border-primary/30'
                }`}
              >
                <div className="flex items-center gap-3">
                  {/* Checkbox/Timer */}
                  <button
                    onClick={() => handleToggle(habit)}
                    disabled={processing.has(habit.id)}
                    className={`flex-shrink-0 transition-all ${
                      isCompleted ? 'text-green-500' : 'text-foreground-muted hover:text-primary'
                    } ${processing.has(habit.id) ? 'opacity-50' : ''}`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 size={22} strokeWidth={2.5} />
                    ) : isNumeric && habit.target_unit === 'minutes' ? (
                      <Timer size={22} strokeWidth={2} className="text-blue-500" />
                    ) : (
                      <Circle size={22} strokeWidth={2} />
                    )}
                  </button>

                  {/* Category icon */}
                  <div className={`flex-shrink-0 p-1.5 rounded-lg ${isCompleted ? 'bg-green-500/20' : 'bg-card'}`}>
                    <IconComponent size={14} className={colorClass} />
                  </div>

                  {/* Habit info */}
                  <div className="flex-1 min-w-0">
                    <h3 className={`text-sm font-medium truncate ${
                      isCompleted ? 'text-foreground-muted line-through' : 'text-foreground'
                    }`}>
                      {habit.name}
                    </h3>
                    {isNumeric && (
                      <div className="text-xs text-foreground-muted">
                        {currentValue} / {targetValue} {habit.target_unit || ''}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  {isNumeric ? (
                    habit.target_unit === 'minutes' ? (
                      !isCompleted && (
                        <Link 
                          href={`/focus?habit=${habit.id}`}
                          className="px-2 py-1 bg-blue-500/10 text-blue-500 rounded text-xs font-medium hover:bg-blue-500/20 transition flex items-center gap-1"
                        >
                          <Timer size={10} />Focus
                        </Link>
                      )
                    ) : (
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={() => handleUpdateValue(habit.id, -1)}
                          disabled={currentValue <= 0 || processing.has(habit.id)}
                          className="w-6 h-6 rounded-md bg-card border border-border flex items-center justify-center hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed text-xs"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-5 text-center text-xs font-medium">{currentValue}</span>
                        <button 
                          onClick={() => handleUpdateValue(habit.id, 1)}
                          disabled={processing.has(habit.id)}
                          className="w-6 h-6 rounded-md bg-card border border-border flex items-center justify-center hover:border-primary text-xs"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    )
                  ) : !isCompleted && (
                    <div className="px-2 py-0.5 bg-yellow-500/10 rounded text-xs font-bold text-yellow-500">
                      +{habit.xp_reward || 10} XP
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Footer */}
      {habits.length > 0 && (
        <Link 
          href="/habits" 
          className="flex items-center justify-center gap-1.5 mt-4 pt-3 border-t border-border text-xs text-primary hover:underline font-medium"
        >
          <TrendingUp size={14} />
          Manage All Habits
        </Link>
      )}
    </div>
  )
}
