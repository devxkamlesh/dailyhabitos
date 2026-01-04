'use client'

import { Calendar, Timer, Clock } from 'lucide-react'
import type { Habit, FocusSession, DayInfo } from './types'

interface FocusHistoryListProps {
  days: DayInfo[]
  focusHistory: Map<string, { sessions: FocusSession[]; totalMinutes: number }>
  habits: Habit[]
}

export function FocusHistoryList({ days, focusHistory, habits }: FocusHistoryListProps) {
  const habitMap = new Map(habits.map(h => [h.id, h]))

  return (
    <div className="space-y-4">
      {days.map(day => {
        const dayData = focusHistory.get(day.date)
        const sessions = dayData?.sessions || []
        const totalMinutes = dayData?.totalMinutes || 0

        return (
          <div key={day.date} className={`rounded-2xl border bg-card overflow-hidden ${day.isToday ? 'border-primary/30' : 'border-border'}`}>
            <div className={`p-4 flex items-center justify-between ${day.isToday ? 'bg-primary/10' : 'bg-surface/50'}`}>
              <div className="flex items-center gap-3">
                <Calendar size={18} className={day.isToday ? 'text-primary' : 'text-foreground-muted'} />
                <div>
                  <span className={`font-semibold ${day.isToday ? 'text-primary' : ''}`}>
                    {day.dayName}, {day.dayNum}
                  </span>
                  {day.isToday && <span className="ml-2 text-xs text-primary">(Today)</span>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-foreground-muted" />
                <span className="text-sm font-medium">{totalMinutes} min</span>
                <span className="text-xs text-foreground-muted">({sessions.length} sessions)</span>
              </div>
            </div>
            
            {sessions.length > 0 ? (
              <div className="divide-y divide-border/50">
                {sessions.map(session => {
                  const habit = habitMap.get(session.habit_id)
                  const startTime = new Date(session.started_at).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })
                  const duration = Math.round(session.duration / 60)
                  
                  return (
                    <div key={session.id} className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${session.status === 'completed' ? 'bg-accent-success/10' : 'bg-orange-500/10'}`}>
                          <Timer size={16} className={session.status === 'completed' ? 'text-accent-success' : 'text-orange-500'} />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{habit?.name || 'Focus Session'}</p>
                          <p className="text-xs text-foreground-muted">{startTime}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium">{duration} min</span>
                        <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                          session.status === 'completed'
                            ? 'bg-accent-success/10 text-accent-success'
                            : 'bg-orange-500/10 text-orange-500'
                        }`}>
                          {session.status === 'completed' ? 'Completed' : 'Partial'}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-foreground-muted text-sm">
                No focus sessions
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
