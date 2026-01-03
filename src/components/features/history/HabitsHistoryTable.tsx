'use client'

import Link from 'next/link'
import { CheckCircle2, Circle, Timer, Target, Flame } from 'lucide-react'
import type { Habit, DayInfo } from './types'

interface HabitsHistoryTableProps {
  habits: Habit[]
  days: DayInfo[]
  habitsHistory: Map<string, Map<string, { completed: boolean; value?: number }>>
}

function calculateStreak(
  habitData: Map<string, { completed: boolean; value?: number }> | undefined,
  days: { date: string }[]
): number {
  if (!habitData) return 0
  let streak = 0
  for (let i = days.length - 1; i >= 0; i--) {
    const log = habitData.get(days[i].date)
    if (log?.completed) {
      streak++
    } else {
      break
    }
  }
  return streak
}

export function HabitsHistoryTable({ habits, days, habitsHistory }: HabitsHistoryTableProps) {
  if (habits.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-12 text-center">
        <Target size={48} className="mx-auto mb-4 text-foreground-muted opacity-40" />
        <p className="text-foreground-muted">No habits to show</p>
        <Link href="/habits" className="text-primary hover:underline text-sm mt-2 inline-block">
          Create your first habit
        </Link>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-surface/50">
              <th className="text-left p-4 font-medium text-foreground-muted text-sm min-w-[200px]">Habit</th>
              {days.map(day => (
                <th key={day.date} className={`p-4 text-center min-w-[60px] ${day.isToday ? 'bg-primary/10' : ''}`}>
                  <div className="text-xs text-foreground-muted">{day.dayName}</div>
                  <div className={`text-sm font-semibold ${day.isToday ? 'text-primary' : ''}`}>{day.dayNum}</div>
                </th>
              ))}
              <th className="p-4 text-center min-w-[80px] font-medium text-foreground-muted text-sm">Streak</th>
            </tr>
          </thead>
          <tbody>
            {habits.map(habit => {
              const habitData = habitsHistory.get(habit.id)
              const streak = calculateStreak(habitData, days)
              
              return (
                <tr key={habit.id} className="border-b border-border/50 hover:bg-surface/30 transition">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${habit.requires_focus ? 'bg-blue-500/10' : 'bg-primary/10'}`}>
                        {habit.requires_focus ? (
                          <Timer size={16} className="text-blue-500" />
                        ) : (
                          <Target size={16} className="text-primary" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{habit.name}</p>
                        {habit.type === 'numeric' && (
                          <p className="text-xs text-foreground-muted">
                            {habit.target_value} {habit.target_unit}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  {days.map(day => {
                    const log = habitData?.get(day.date)
                    return (
                      <td key={day.date} className={`p-4 text-center ${day.isToday ? 'bg-primary/5' : ''}`}>
                        {log?.completed ? (
                          <CheckCircle2 size={20} className="mx-auto text-accent-success" />
                        ) : log ? (
                          <div className="mx-auto w-5 h-5 rounded-full border-2 border-orange-500 flex items-center justify-center">
                            <span className="text-[8px] text-orange-500 font-bold">
                              {Math.round(((log.value || 0) / (habit.target_value || 1)) * 100)}%
                            </span>
                          </div>
                        ) : (
                          <Circle size={20} className="mx-auto text-foreground-muted/30" />
                        )}
                      </td>
                    )
                  })}
                  <td className="p-4 text-center">
                    {streak > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-orange-500/10 rounded-lg">
                        <Flame size={14} className="text-orange-500" />
                        <span className="text-sm font-bold text-orange-500">{streak}</span>
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
