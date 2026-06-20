'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Check, Plus, Lock, Timer, TrendingUp, Zap, CheckCircle, RefreshCw, Target, Flame, Star } from 'lucide-react'
import { motion } from 'framer-motion'
import * as LucideIcons from 'lucide-react'
import { api } from '@/lib/api/client'

// Helper to get Lucide icon component from icon name
function getIconComponent(iconName: string | null) {
  if (!iconName) return null
  // Convert kebab-case to PascalCase (e.g., "arrow-right" -> "ArrowRight")
  const pascalCase = iconName.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('')
  return (LucideIcons as any)[pascalCase] || null
}

interface HabitWithCompletions {
  id: string
  name: string
  icon: string | null
  color: string | null
  category: string
  type: string
  target_value: number
  target_unit: string | null
  xp_reward: number
  requires_focus?: boolean
  completions: Record<string, number>
  completedDays: number
  totalDays: number
  completionRate: number
}

interface MonthlyData {
  month: { year: number; month: number; startDate: string; endDate: string; totalDays: number }
  habits: HabitWithCompletions[]
  stats: { totalHabits: number; totalCompletions: number; overallRate: number; goalRate: number }
  dailyRates: { date: string; rate: number; completed: number; total: number }[]
}

interface Props {
  year: number
  month: number
  onRefresh?: () => void
}

export function MonthlyHabitTracker({ year, month }: Props) {
  const router = useRouter()
  const [data, setData] = useState<MonthlyData | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [processing, setProcessing] = useState<Set<string>>(new Set())
  const [xpToast, setXpToast] = useState<{ habitId: string; xp: number; isUndo: boolean } | null>(null)
  const [hoveredCell, setHoveredCell] = useState<string | null>(null)

  // Guards against the rapid undo/redo race: only the most recent fetch is
  // allowed to write state, so a slow/stale response can't clobber newer data.
  const fetchSeqRef = useRef(0)
  const refetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchData = useCallback(async (showSyncing = false) => {
    const seq = ++fetchSeqRef.current
    if (showSyncing) setSyncing(true)
    else setLoading(true)
    try {
      const monthStr = `${year}-${String(month).padStart(2, '0')}`
      const res = await fetch(`/api/habits/monthly?month=${monthStr}`)
      const json = await res.json()
      // Ignore out-of-order responses
      if (json.success && seq === fetchSeqRef.current) setData(json.data)
    } catch (error) {
      console.error('Failed to fetch monthly data:', error)
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoading(false)
        setSyncing(false)
      }
    }
  }, [year, month])

  const handleRefresh = () => {
    fetchData(true)
  }

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Listen for habit updates from other components (like HabitsList).
  // Debounced so a burst of rapid toggles collapses into a single refetch
  // after the server writes settle (prevents duplicate/flicker glitch).
  useEffect(() => {
    const handleHabitUpdate = () => {
      if (refetchTimerRef.current) clearTimeout(refetchTimerRef.current)
      refetchTimerRef.current = setTimeout(() => fetchData(), 600)
    }
    window.addEventListener('habitUpdated', handleHabitUpdate)
    return () => {
      if (refetchTimerRef.current) clearTimeout(refetchTimerRef.current)
      window.removeEventListener('habitUpdated', handleHabitUpdate)
    }
  }, [fetchData])

  const today = useMemo(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  }, [])

  const handleToggle = async (habit: HabitWithCompletions, date: string) => {
    if (!data || date !== today) return
    
    // Focus habits - redirect to focus page
    const isFocusHabit = habit.requires_focus || habit.target_unit === 'minutes'
    if (isFocusHabit) {
      router.push(`/focus?habit=${habit.id}`)
      return
    }

    // Prevent double-click
    if (processing.has(habit.id)) return
    setProcessing(prev => new Set(prev).add(habit.id))

    const isCompleted = !!habit.completions[date]
    const xpAmount = habit.xp_reward || 10

    // Show XP toast
    setXpToast({ habitId: habit.id, xp: xpAmount, isUndo: isCompleted })
    setTimeout(() => setXpToast(null), 1500)

    // Optimistic update
    setData(prev => {
      if (!prev) return prev
      return {
        ...prev,
        habits: prev.habits.map(h => {
          if (h.id !== habit.id) return h
          const newCompletions = { ...h.completions }
          if (isCompleted) delete newCompletions[date]
          else newCompletions[date] = 1
          const completedDays = Object.keys(newCompletions).length
          return { ...h, completions: newCompletions, completedDays, completionRate: h.totalDays > 0 ? Math.round((completedDays / h.totalDays) * 100) : 0 }
        })
      }
    })

    try {
      // Use the same API as HabitsList for consistency
      const response = await api.habits.toggle(habit.id)
      if (response.success) {
        // Dispatch event to sync other components (like HabitsList)
        window.dispatchEvent(new CustomEvent('habitUpdated'))
      } else {
        // Revert on error
        fetchData()
      }
    } catch (error) {
      console.error('Failed to toggle habit:', error)
      fetchData()
    } finally {
      setProcessing(prev => {
        const next = new Set(prev)
        next.delete(habit.id)
        return next
      })
    }
  }

  const days = useMemo(() => {
    if (!data) return []
    const now = new Date()
    return Array.from({ length: data.month.totalDays }, (_, i) => {
      const day = i + 1
      const date = `${data.month.year}-${String(data.month.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const dayDate = new Date(data.month.year, data.month.month - 1, day)
      return {
        day, date,
        isToday: date === today,
        isFuture: dayDate > now,
        isPast: dayDate < new Date(now.getFullYear(), now.getMonth(), now.getDate()),
      }
    })
  }, [data, today])

  // Creative month summary: perfect days, best day, longest "on-track" run
  const monthStats = useMemo(() => {
    const rates = data?.dailyRates || []
    const perfectDays = rates.filter(d => d.total > 0 && d.completed >= d.total).length
    const bestDay = rates.reduce((max, d) => Math.max(max, d.rate), 0)
    let bestStreak = 0, run = 0
    for (const d of rates) {
      if (d.rate >= 80) { run++; bestStreak = Math.max(bestStreak, run) } else { run = 0 }
    }
    return {
      overallRate: data?.stats.overallRate || 0,
      totalCompletions: data?.stats.totalCompletions || 0,
      perfectDays,
      bestDay,
      bestStreak,
    }
  }, [data])

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    )
  }

  if (!data) return null

  const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-primary/10">
            <Target size={18} className="text-primary" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">Monthly Habit Tracker</h2>
            <p className="text-xs text-foreground-muted">{monthName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleRefresh}
            disabled={syncing}
            className="p-1.5 rounded-lg hover:bg-surface transition-colors disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw size={14} className={`text-foreground-muted ${syncing ? 'animate-spin' : ''}`} />
          </button>
          <Link href="/habits" className="text-xs text-primary font-medium hover:underline">
            View all
          </Link>
        </div>
      </div>

      {/* Creative month summary */}
      {data.habits.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {/* Overall completion ring */}
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-gradient-to-br from-primary/10 to-transparent p-3">
            <div className="relative h-11 w-11 flex-shrink-0">
              <svg className="h-11 w-11 -rotate-90">
                <circle cx="22" cy="22" r="18" fill="none" stroke="currentColor" strokeWidth="4" className="text-surface" />
                <motion.circle
                  cx="22" cy="22" r="18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"
                  className="text-primary"
                  strokeDasharray={113}
                  initial={{ strokeDashoffset: 113 }}
                  animate={{ strokeDashoffset: 113 - (113 * monthStats.overallRate) / 100 }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-foreground">{monthStats.overallRate}%</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-none text-foreground">Overall</p>
              <p className="mt-0.5 text-[10px] text-foreground-muted">this month</p>
            </div>
          </div>

          {/* Total completions */}
          <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-card p-3">
            <div className="rounded-lg bg-accent-success/10 p-1.5"><CheckCircle size={16} className="text-accent-success" /></div>
            <div>
              <p className="text-lg font-bold leading-none text-foreground">{monthStats.totalCompletions}</p>
              <p className="mt-0.5 text-[10px] text-foreground-muted">completions</p>
            </div>
          </div>

          {/* Perfect days */}
          <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-card p-3">
            <div className="rounded-lg bg-accent-warning/10 p-1.5"><Flame size={16} className="text-accent-warning" /></div>
            <div>
              <p className="text-lg font-bold leading-none text-foreground">{monthStats.perfectDays}</p>
              <p className="mt-0.5 text-[10px] text-foreground-muted">perfect day{monthStats.perfectDays === 1 ? '' : 's'}</p>
            </div>
          </div>

          {/* Best day */}
          <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-card p-3">
            <div className="rounded-lg bg-primary/10 p-1.5"><Star size={16} className="text-primary" /></div>
            <div>
              <p className="text-lg font-bold leading-none text-foreground">{monthStats.bestDay}%</p>
              <p className="mt-0.5 text-[10px] text-foreground-muted">best day</p>
            </div>
          </div>
        </div>
      )}

      {/* Habit Grid */}
      <div className="overflow-hidden">
        {/* Header */}
        <div className="flex items-center mb-3">
          <div className="w-[120px] sm:w-[160px] flex-shrink-0 text-xs font-medium text-foreground-muted uppercase tracking-wide">
            Habit
          </div>
          <div className="flex-1 flex gap-[2px]">
            {days.map(({ day, isToday }) => (
              <div 
                key={day} 
                className={`flex-1 text-center text-[10px] font-medium ${
                  isToday ? 'text-primary font-bold' : 'text-foreground-muted/60'
                }`}
              >
                {day}
              </div>
            ))}
          </div>
          <div className="w-[70px] flex-shrink-0 text-right text-xs font-medium text-foreground-muted pl-2">
            
          </div>
        </div>

        {/* Habits */}
        <div className="space-y-2">
          {data.habits.map((habit) => {
            // Check completion status from the current state
            const isCompletedToday = habit.completions && habit.completions[today] !== undefined
            const isFocusHabit = habit.requires_focus || habit.target_unit === 'minutes'
            const isProcessing = processing.has(habit.id)
            const HabitIcon = getIconComponent(habit.icon) || Target
            
            return (
              <div key={habit.id} className="flex items-center group">
                {/* Habit Info */}
                <div className="w-[120px] sm:w-[160px] flex-shrink-0 flex items-center gap-2 pr-3">
                  <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <HabitIcon size={14} className="text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-foreground truncate">{habit.name}</p>
                    {isFocusHabit && (
                      <p className="text-[9px] text-accent-purple flex items-center gap-0.5">
                        <Timer size={8} /> Focus
                      </p>
                    )}
                  </div>
                </div>
                
                {/* Day Cells */}
                <div className="flex-1 flex items-center gap-[2px]">
                  {days.map(({ day, date, isToday, isFuture, isPast }) => {
                    const isCompleted = habit.completions && habit.completions[date] !== undefined
                    const isDisabled = isFuture || isPast
                    const cellKey = `${habit.id}-${date}`
                    const isHovered = hoveredCell === cellKey && isDisabled
                    const showXp = xpToast?.habitId === habit.id && isToday
                    
                    return (
                      <div 
                        key={day} 
                        className={`flex-1 flex justify-center relative py-1 ${
                          isToday ? 'bg-primary/5 rounded' : ''
                        }`}
                        onMouseEnter={() => isDisabled && setHoveredCell(cellKey)}
                        onMouseLeave={() => setHoveredCell(null)}
                      >
                        <button
                          onClick={() => handleToggle(habit, date)}
                          disabled={isProcessing}
                          className={`
                            w-5 h-5 sm:w-6 sm:h-6 rounded-md flex items-center justify-center transition-all duration-150
                            ${isDisabled 
                              ? 'border border-white/[0.06] cursor-default' 
                              : isCompleted 
                                ? 'bg-accent-success text-white cursor-pointer hover:bg-accent-success/90 hover:scale-105' 
                                : isToday
                                  ? isFocusHabit
                                    ? 'border-2 border-accent-purple cursor-pointer hover:bg-accent-purple/10 hover:scale-105'
                                    : 'border-2 border-primary cursor-pointer hover:bg-primary/10 hover:scale-105'
                                  : 'border border-white/[0.08] cursor-default'
                            }
                            ${isProcessing && isToday ? 'animate-pulse scale-90' : ''}
                          `}
                        >
                          {isHovered ? (
                            <Lock className="h-2.5 w-2.5 text-foreground-muted/40" />
                          ) : isCompleted ? (
                            <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={2.5} />
                          ) : isFocusHabit && isToday ? (
                            <Timer className="h-2.5 w-2.5 text-accent-purple" />
                          ) : null}
                        </button>
                        
                        {/* XP Toast */}
                        {showXp && (
                          <div className={`absolute -top-4 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded text-[9px] font-bold z-20 animate-bounce ${
                            xpToast.isUndo ? 'bg-red-500/20 text-red-400' : 'bg-accent-success/20 text-accent-success'
                          }`}>
                            {xpToast.isUndo ? '−' : '+'}{xpToast.xp}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
                
                {/* Right side - XP or Done badge */}
                <div className="w-[70px] flex-shrink-0 pl-2 flex justify-end">
                  {isCompletedToday ? (
                    <div className="flex items-center gap-1 px-2 py-1 bg-accent-success/10 rounded-md">
                      <CheckCircle size={10} className="text-accent-success" />
                      <span className="text-[10px] font-medium text-accent-success">Done</span>
                    </div>
                  ) : isFocusHabit ? (
                    <Link 
                      href={`/focus?habit=${habit.id}`}
                      className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-[10px] font-semibold hover:bg-primary/20 transition-colors"
                    >
                      <Timer size={10} />
                      Start
                    </Link>
                  ) : (
                    <div className="flex items-center gap-1 px-2 py-1 bg-accent-warning/10 rounded-md">
                      <Zap size={10} className="text-accent-warning" />
                      <span className="text-[10px] font-bold text-accent-warning">+{habit.xp_reward || 10}</span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
        
        {/* Empty State */}
        {data.habits.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-foreground-muted text-sm mb-3">No habits yet</p>
            <Link href="/habits/new" className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm rounded-xl hover:bg-primary/90 transition-colors">
              <Plus className="h-4 w-4" />
              Create Habit
            </Link>
          </div>
        )}
      </div>

      {/* Daily Progress Bar Chart */}
      {data.dailyRates.length > 0 && (
        <div className="pt-5 border-t border-border/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <span className="text-xs font-medium text-foreground">Daily Progress</span>
              <span className="text-[10px] text-foreground-muted">({monthName})</span>
            </div>
            <div className="flex items-center gap-4 text-[10px] text-foreground-muted">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent-success" /> ≥80%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent-warning" /> ≥50%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary/50" /> &lt;50%
              </span>
            </div>
          </div>
          
          {/* Show message if only 1-2 days of data */}
          {data.dailyRates.length <= 2 && (
            <div className="mb-3 px-3 py-2 bg-primary/5 rounded-lg text-xs text-foreground-muted text-center">
              📊 More data will appear as you track habits throughout the month
            </div>
          )}
          
          <div className="relative flex items-end gap-1 h-28 bg-surface/30 rounded-xl p-3 pt-6">
            {/* Goal line at 80% */}
            <div className="absolute left-3 right-3 top-[26%] border-t border-dashed border-accent-success/30" />
            <div className="absolute right-3 top-[22%] text-[8px] text-accent-success/50">80%</div>
            
            {/* If only a few days, add empty placeholder bars for visual balance */}
            {data.dailyRates.length < 7 && Array.from({ length: Math.min(7 - data.dailyRates.length, 6) }).map((_, i) => (
              <div key={`placeholder-${i}`} className="flex-1 group relative flex flex-col justify-end h-full">
                <div className="w-full h-[2%] rounded-t-sm bg-white/5" />
              </div>
            ))}
            
            {data.dailyRates.map((day, i) => {
              const height = Math.max(day.rate, 2)
              const isToday = day.date === today
              const meetsGoal = day.rate >= 80
              const isGood = day.rate >= 50
              
              return (
                <div key={i} className="flex-1 group relative flex flex-col justify-end h-full">
                  <div
                    className={`w-full rounded-t-sm transition-all duration-300 cursor-pointer ${
                      isToday 
                        ? 'bg-primary shadow-lg shadow-primary/30' 
                        : meetsGoal 
                          ? 'bg-accent-success hover:bg-accent-success/90' 
                          : isGood
                            ? 'bg-accent-warning hover:bg-accent-warning/90'
                            : 'bg-primary/40 hover:bg-primary/50'
                    }`}
                    style={{ height: `${height}%` }}
                  />
                  
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20 pointer-events-none">
                    <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-xl min-w-[90px]">
                      <p className="text-[10px] text-foreground-muted mb-1">Day {i + 1}</p>
                      <p className={`text-sm font-bold ${meetsGoal ? 'text-accent-success' : isGood ? 'text-accent-warning' : 'text-primary'}`}>
                        {day.rate}%
                      </p>
                      <p className="text-[10px] text-foreground-muted mt-0.5">
                        {day.completed}/{day.total} habits
                      </p>
                      {/* Arrow */}
                      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-card border-r border-b border-border rotate-45" />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          
          {/* X-axis labels */}
          <div className="flex justify-between mt-2 px-3 text-[9px] text-foreground-muted">
            <span>1</span>
            <span className="text-primary font-medium">Today</span>
            <span>{data.month.totalDays}</span>
          </div>
        </div>
      )}
    </div>
  )
}
