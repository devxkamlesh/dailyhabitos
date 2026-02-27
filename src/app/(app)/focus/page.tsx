'use client'

import { useState, useEffect, useRef, Suspense, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '@/lib/api/client'
import {
  Target, Play, Pause, RotateCcw, CheckCircle2, Zap, ArrowLeft,
  Timer, Settings, Clock, Flame, X, ChevronDown, History, Coins,
  AlertCircle, Volume2, VolumeX, Maximize2, Minimize2,
} from 'lucide-react'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import FocusLoading from './loading'
import type { HabitWithStatus } from '@/types/database'

type TimerState = 'idle' | 'running' | 'paused' | 'completed'

interface FocusHabit {
  id: string
  name: string
  icon: string | null
  category: string
  target_minutes: number
  time_spent_today: number
  is_completed: boolean
}

interface FocusSession {
  id: string
  type: string
  duration_minutes: number
  ended_at: string | null
}

interface FocusStats {
  total_sessions_today: number
  total_focus_minutes_today: number
  total_xp_today: number
}

const DEFAULT_FOCUS_OPTIONS = [
  { minutes: 25, label: '25 min', coins: 1, xp: 12 },
  { minutes: 45, label: '45 min', coins: 1, xp: 22 },
  { minutes: 60, label: '60 min', coins: 2, xp: 30 },
  { minutes: 90, label: '90 min', coins: 3, xp: 45 },
]

function getCoinsForDuration(minutes: number): number {
  if (minutes >= 90) return 3
  if (minutes >= 60) return 2
  return 1
}

function FocusTimerContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const habitIdFromUrl = searchParams.get('habit')

  const [habits, setHabits] = useState<FocusHabit[]>([])
  const [selectedHabit, setSelectedHabit] = useState<FocusHabit | null>(null)
  const [selectedDuration, setSelectedDuration] = useState<number>(25)
  const [isFreeMode, setIsFreeMode] = useState(false)
  const [loading, setLoading] = useState(true)

  const [timerState, setTimerState] = useState<TimerState>('idle')
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [totalSeconds, setTotalSeconds] = useState(0)
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const completionTriggeredRef = useRef(false)

  const [showHabitPicker, setShowHabitPicker] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showDurationPicker, setShowDurationPicker] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [stats, setStats] = useState<FocusStats>({ total_sessions_today: 0, total_focus_minutes_today: 0, total_xp_today: 0 })
  const [recentSessions, setRecentSessions] = useState<FocusSession[]>([])
  const [settings, setSettings] = useState({ focus_duration: 25, notification_sound: true })
  const [completionResult, setCompletionResult] = useState<{ xp: number; coins: number; streak: number } | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => { loadAllData() }, [])

  // Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch (err) {
      console.error('Fullscreen error:', err)
    }
  }

  const loadAllData = async () => {
    setLoading(true)
    setError(null)
    try {
      await Promise.all([loadHabits(), loadFocusStats()])
    } catch { setError('Failed to load data. Please refresh.') }
    setLoading(false)
  }

  const loadHabits = async () => {
    const response = await api.habits.getAll()
    if (response.success && response.data) {
      const allHabits = response.data as HabitWithStatus[]
      const focusHabits: FocusHabit[] = allHabits
        .filter(h => (h.type === 'numeric' && h.target_unit === 'minutes') || h.requires_focus)
        .map(h => ({
          id: h.id, name: h.name, icon: h.icon || null, category: h.category,
          target_minutes: h.target_value || h.min_focus_minutes || 25,
          time_spent_today: h.current_value || 0, is_completed: h.completed_today || false,
        }))
      setHabits(focusHabits)

      const incompleteHabits = focusHabits.filter(h => !h.is_completed)
      let habitToSelect: FocusHabit | null = null
      
      if (habitIdFromUrl) {
        const urlHabit = focusHabits.find(h => h.id === habitIdFromUrl)
        if (urlHabit && !urlHabit.is_completed) habitToSelect = urlHabit
      }
      if (!habitToSelect && incompleteHabits.length > 0) habitToSelect = incompleteHabits[0]

      if (habitToSelect) {
        setSelectedHabit(habitToSelect)
        setIsFreeMode(false)
        const secs = Math.max(habitToSelect.target_minutes, 1) * 60
        setSecondsLeft(secs)
        setTotalSeconds(secs)
      } else {
        setSelectedHabit(null)
        setIsFreeMode(true)
        const secs = selectedDuration * 60
        setSecondsLeft(secs)
        setTotalSeconds(secs)
      }
    } else {
      setIsFreeMode(true)
      const secs = selectedDuration * 60
      setSecondsLeft(secs)
      setTotalSeconds(secs)
    }
  }

  const loadFocusStats = async () => {
    const response = await api.focus.getStats()
    if (response.success && response.data) {
      const data = response.data
      setStats(data.stats || { total_sessions_today: 0, total_focus_minutes_today: 0, total_xp_today: 0 })
      setRecentSessions(data.recentSessions || [])
      if (data.settings) setSettings(prev => ({ ...prev, focus_duration: data.settings?.focus_duration || 25 }))
      if (data.activeSession && !currentSessionId) handleResumeSession(data.activeSession)
    }
  }

  const handleResumeSession = (session: { id: string; duration_minutes: number; started_at: string }) => {
    if (!session.started_at) return
    const startTime = new Date(session.started_at)
    const elapsedSeconds = Math.floor((Date.now() - startTime.getTime()) / 1000)
    const totalSecs = session.duration_minutes * 60
    const remaining = Math.max(0, totalSecs - elapsedSeconds)
    setCurrentSessionId(session.id)
    setTotalSeconds(totalSecs)
    setSecondsLeft(remaining)
    setTimerState(remaining > 0 ? 'paused' : 'running')
    if (remaining <= 0) completionTriggeredRef.current = false
  }

  const selectHabit = useCallback((habit: FocusHabit) => {
    if (habit.is_completed) { setError('This habit is already completed today!'); return }
    setSelectedHabit(habit)
    setIsFreeMode(false)
    const secs = Math.max(habit.target_minutes, 1) * 60
    setSecondsLeft(secs)
    setTotalSeconds(secs)
    setTimerState('idle')
    setShowHabitPicker(false)
    setError(null)
  }, [])

  const selectDuration = useCallback((minutes: number) => {
    setSelectedDuration(minutes)
    setSelectedHabit(null)
    setIsFreeMode(true)
    const secs = minutes * 60
    setSecondsLeft(secs)
    setTotalSeconds(secs)
    setTimerState('idle')
    setShowDurationPicker(false)
    setError(null)
  }, [])

  const startTimer = async () => {
    if (secondsLeft <= 0 || isSubmitting) return
    if (selectedHabit?.is_completed) {
      setError('This habit is already completed today!')
      return
    }
    setError(null)
    setIsSubmitting(true)
    try {
      completionTriggeredRef.current = false
      const response = await api.focus.startSession('focus', Math.ceil(totalSeconds / 60))
      if (response.success && response.data?.session) {
        setCurrentSessionId(response.data.session.id)
        setTimerState('running')
      } else setError(response.error || 'Failed to start session')
    } catch { setError('Failed to start session') }
    finally { setIsSubmitting(false) }
  }

  const pauseTimer = () => setTimerState('paused')
  const resumeTimer = () => setTimerState('running')

  const resetTimer = async () => {
    if (currentSessionId) {
      try { 
        await api.focus.cancelSession(currentSessionId) 
      } catch (error) {
        console.error('Failed to cancel session:', error)
      }
    }
    setTimerState('idle')
    setSecondsLeft(totalSeconds)
    setCurrentSessionId(null)
    completionTriggeredRef.current = false
    setError(null)
  }

  useEffect(() => {
    if (timerState === 'running' && secondsLeft > 0) {
      timerRef.current = setInterval(() => setSecondsLeft(prev => Math.max(0, prev - 1)), 1000)
    } else if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    return () => { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null } }
  }, [timerState, secondsLeft > 0])

  useEffect(() => {
    if (secondsLeft === 0 && timerState === 'running' && !completionTriggeredRef.current) {
      completionTriggeredRef.current = true
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
      setTimerState('paused')
      handleTimerComplete()
    }
  }, [secondsLeft, timerState])

  const handleTimerComplete = async () => {
    setError(null)
    setIsSubmitting(true)

    if (settings.notification_sound) {
      try { 
        const audio = new Audio('/sounds/timer-complete.mp3')
        audio.volume = 0.5
        audio.play().catch((error) => console.error('Failed to play sound:', error))
      } catch (error) {
        console.error('Failed to load sound:', error)
      }
    }

    const durationMinutes = Math.ceil(totalSeconds / 60)
    const coinsForSession = getCoinsForDuration(durationMinutes)
    let result = { xp: 0, coins: coinsForSession, streak: 0 }
    let success = false

    if (currentSessionId) {
      try {
        const res = await api.focus.completeSession(currentSessionId)
        if (!res.success) {
          setError(res.error || 'Session completion failed')
          setIsSubmitting(false)
          completionTriggeredRef.current = false
          setTimerState('paused')
          return
        }
      } catch {
        setError('Failed to complete session')
        setIsSubmitting(false)
        completionTriggeredRef.current = false
        setTimerState('paused')
        return
      }
    }

    if (selectedHabit && !isFreeMode) {
      try {
        const res = await api.habits.complete(selectedHabit.id, { value: selectedHabit.target_minutes, source: 'focus_timer' })
        if (res.success && res.data) {
          result = { xp: res.data.xp_earned || 0, coins: (res.data.coins_earned || 0) + coinsForSession, streak: res.data.new_streak || 0 }
          success = true
          setSelectedHabit(prev => prev ? { ...prev, is_completed: true, time_spent_today: prev.target_minutes } : null)
          setHabits(prev => prev.map(h => h.id === selectedHabit.id ? { ...h, is_completed: true, time_spent_today: h.target_minutes } : h))
        } else setError(res.error || 'Habit completion failed')
      } catch (error) { 
        console.error('Failed to complete habit:', error)
        setError('Failed to complete habit') 
      }
    } else {
      const xpForSession = Math.floor(durationMinutes / 2)
      result = { xp: xpForSession, coins: coinsForSession, streak: 0 }
      try { 
        await api.focus.awardFreeSessionRewards(durationMinutes, xpForSession, coinsForSession) 
      } catch (error) {
        console.error('Failed to award free session rewards:', error)
      }
      success = true
    }

    setIsSubmitting(false)
    if (success) { setCompletionResult(result); setTimerState('completed') }
    else { completionTriggeredRef.current = false; setTimerState('paused') }
  }

  const handleStartAnother = async () => {
    setCompletionResult(null)
    setTimerState('idle')
    setCurrentSessionId(null)
    completionTriggeredRef.current = false
    setError(null)
    await loadAllData()
  }

  const handleUpdateSettings = async (newSettings: Partial<typeof settings>) => {
    const updated = { ...settings, ...newSettings }
    setSettings(updated)
    try { await api.focus.updateSettings(newSettings) } catch { setSettings(settings) }
  }

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const progress = totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds) * 100 : 0
  const circumference = 2 * Math.PI * 120
  const incompleteHabits = habits.filter(h => !h.is_completed)

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20, filter: 'blur(8px)' },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: {
        type: 'spring' as const,
        stiffness: 100,
        damping: 15,
      },
    },
  }

  if (loading) return <div className="flex h-[60vh] items-center justify-center"><LoadingSpinner /></div>

  // Completion Screen
  if (timerState === 'completed') {
    const result = completionResult || { xp: 0, coins: 0, streak: 0 }
    return (
      <motion.div 
        className="flex min-h-[60vh] flex-col items-center justify-center px-4"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        {isFullscreen && (
          <button onClick={toggleFullscreen}
            className="absolute right-4 top-4 rounded-xl border border-border bg-card p-2.5 transition-colors hover:bg-surface"
            title="Exit fullscreen">
            <Minimize2 size={18} />
          </button>
        )}
        <motion.div 
          className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-accent-success/10"
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        >
          <CheckCircle2 size={40} className="text-accent-success" />
        </motion.div>
        <h1 className="mb-2 text-2xl font-semibold text-foreground">Session Complete!</h1>
        <p className="mb-8 text-foreground-muted">
          {selectedHabit ? `"${selectedHabit.name}" completed` : `${Math.ceil(totalSeconds / 60)} min focus session`}
        </p>

        <motion.div 
          className="mb-8 flex gap-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="rounded-2xl border border-border bg-card p-5 text-center">
            <Zap size={24} className="mx-auto mb-2 text-primary" />
            <p className="text-2xl font-semibold text-foreground">+{result.xp}</p>
            <p className="text-sm text-foreground-muted">XP</p>
          </div>
          {result.coins > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5 text-center">
              <Coins size={24} className="mx-auto mb-2 text-accent-warning" />
              <p className="text-2xl font-semibold text-foreground">+{result.coins}</p>
              <p className="text-sm text-foreground-muted">Coins</p>
            </div>
          )}
          {result.streak > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5 text-center">
              <Flame size={24} className="mx-auto mb-2 text-accent-warning" />
              <p className="text-2xl font-semibold text-foreground">{result.streak}</p>
              <p className="text-sm text-foreground-muted">Streak</p>
            </div>
          )}
        </motion.div>

        <motion.div 
          className="flex gap-3"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <button onClick={handleStartAnother}
            className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-medium text-white transition-opacity hover:opacity-90">
            <Timer size={18} /> Start Another
          </button>
          <button onClick={() => router.push('/habits')}
            className="flex items-center gap-2 rounded-xl border border-border bg-card px-6 py-3 font-medium text-foreground transition-colors hover:bg-surface">
            <ArrowLeft size={18} /> Back to Habits
          </button>
        </motion.div>
      </motion.div>
    )
  }

  // Main Timer UI
  return (
    <motion.div 
      className="mx-auto max-w-4xl space-y-6 pb-8"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Focus Timer</h1>
          <p className="text-foreground-muted">
            {isFreeMode ? 'Free focus mode' : 'Complete habits with deep focus'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggleFullscreen}
            className="rounded-xl border border-border bg-card p-2.5 transition-colors hover:bg-surface"
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
          <button onClick={() => setShowSettings(true)} 
            className="rounded-xl border border-border bg-card p-2.5 transition-colors hover:bg-surface">
            <Settings size={18} />
          </button>
        </div>
      </motion.div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div 
            className="flex items-center gap-3 rounded-xl border border-accent-error/20 bg-accent-error/10 p-4 text-sm text-accent-error"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
          <AlertCircle size={18} />
          <p className="flex-1">{error}</p>
          <button onClick={() => setError(null)} className="rounded-lg p-1 hover:bg-accent-error/20"><X size={16} /></button>
        </motion.div>
        )}
      </AnimatePresence>

      {/* Stats */}
      <motion.div variants={itemVariants} className="grid grid-cols-4 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <Clock size={18} className="text-primary" />
          </div>
          <p className="text-xl font-semibold">{stats.total_focus_minutes_today}m</p>
          <p className="text-xs text-foreground-muted">Focus Time</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-accent-purple/10">
            <Timer size={18} className="text-accent-purple" />
          </div>
          <p className="text-xl font-semibold">{stats.total_sessions_today}</p>
          <p className="text-xs text-foreground-muted">Sessions</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-accent-success/10">
            <CheckCircle2 size={18} className="text-accent-success" />
          </div>
          <p className="text-xl font-semibold">{habits.filter(h => h.is_completed).length}</p>
          <p className="text-xs text-foreground-muted">Completed</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-accent-warning/10">
            <Zap size={18} className="text-accent-warning" />
          </div>
          <p className="text-xl font-semibold">+{stats.total_xp_today}</p>
          <p className="text-xs text-foreground-muted">XP Today</p>
        </div>
      </motion.div>

      {/* Timer Card */}
      <motion.div variants={itemVariants} className="rounded-2xl border border-border bg-card p-8">
        {/* Habit/Duration Selector */}
        {isFreeMode || !selectedHabit ? (
          <div className="mx-auto mb-8 max-w-md">
            <button onClick={() => timerState === 'idle' && setShowDurationPicker(true)}
              disabled={timerState !== 'idle'}
              className="flex w-full items-center gap-4 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/30 disabled:cursor-not-allowed disabled:opacity-60">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                <Timer size={20} className="text-primary" />
              </div>
              <div className="flex-1 text-left">
                <p className="font-medium">Free Focus: {selectedDuration} minutes</p>
                <p className="text-sm text-foreground-muted">+{getCoinsForDuration(selectedDuration)} coin • XP reward</p>
              </div>
              <ChevronDown size={18} className="text-foreground-muted" />
            </button>
            {incompleteHabits.length > 0 && timerState === 'idle' && (
              <button onClick={() => setShowHabitPicker(true)} className="mt-2 w-full text-sm text-primary hover:underline">
                Or select a habit to complete →
              </button>
            )}
          </div>
        ) : (
          <button onClick={() => timerState === 'idle' && setShowHabitPicker(true)}
            disabled={timerState !== 'idle'}
            className="mx-auto mb-8 flex w-full max-w-md items-center gap-4 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/30 disabled:cursor-not-allowed disabled:opacity-60">
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${selectedHabit?.is_completed ? 'bg-accent-success/10' : 'bg-primary/10'}`}>
              {selectedHabit?.is_completed ? <CheckCircle2 size={20} className="text-accent-success" /> : <Target size={20} className="text-primary" />}
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium">{selectedHabit?.name || 'Select a habit'}</p>
              <p className="text-sm text-foreground-muted">
                {selectedHabit ? `${selectedHabit.time_spent_today}/${selectedHabit.target_minutes} min` : 'Tap to choose'}
              </p>
            </div>
            <ChevronDown size={18} className="text-foreground-muted" />
          </button>
        )}

        {/* Timer Circle */}
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <svg width="260" height="260" className="-rotate-90">
              <circle cx="130" cy="130" r="120" fill="none" stroke="var(--border)" strokeWidth="8" />
              <circle cx="130" cy="130" r="120" fill="none" stroke="var(--primary)" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress / 100)}
                className="transition-all duration-1000 ease-linear" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`font-mono text-5xl font-semibold tabular-nums ${timerState === 'running' ? 'text-primary' : 'text-foreground'}`}>
                {formatTime(secondsLeft)}
              </span>
              <span className="mt-1 text-sm text-foreground-muted">
                {timerState === 'running' ? 'Focusing...' : timerState === 'paused' ? 'Paused' : 'Ready'}
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4">
          <button onClick={resetTimer} disabled={timerState === 'idle' || isSubmitting}
            className="rounded-xl border border-border bg-surface p-3.5 transition-colors hover:bg-card disabled:cursor-not-allowed disabled:opacity-30">
            <RotateCcw size={20} />
          </button>

          {timerState === 'idle' && (
            <button onClick={startTimer} disabled={isSubmitting || (selectedHabit?.is_completed && !isFreeMode)}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-white transition-opacity hover:opacity-90 disabled:opacity-50">
              {isSubmitting ? <LoadingSpinner /> : <Play size={28} className="ml-1" />}
            </button>
          )}
          {timerState === 'running' && (
            <button onClick={pauseTimer}
              className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-primary text-primary transition-colors hover:bg-primary/10">
              <Pause size={28} />
            </button>
          )}
          {timerState === 'paused' && (
            <button onClick={resumeTimer} disabled={isSubmitting}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-white transition-opacity hover:opacity-90">
              {isSubmitting ? <LoadingSpinner /> : <Play size={28} className="ml-1" />}
            </button>
          )}

          <button onClick={() => handleUpdateSettings({ notification_sound: !settings.notification_sound })}
            className={`rounded-xl border p-3.5 transition-colors ${settings.notification_sound ? 'border-primary/30 bg-primary/5 text-primary' : 'border-border bg-surface hover:bg-card'}`}>
            {settings.notification_sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
        </div>
      </motion.div>

      {/* Bottom Section */}
      <motion.div variants={itemVariants} className="grid gap-6 lg:grid-cols-2">
        {/* Focus Habits */}
        {habits.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="mb-4 flex items-center gap-2 font-medium">
              <Target size={18} className="text-primary" /> Focus Habits
            </h3>
            <div className="space-y-2">
              {habits.slice(0, 5).map(habit => (
                <button key={habit.id} onClick={() => timerState === 'idle' && !habit.is_completed && selectHabit(habit)}
                  disabled={timerState !== 'idle' || habit.is_completed}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                    habit.is_completed ? 'border-accent-success/30 opacity-60' 
                    : selectedHabit?.id === habit.id ? 'border-primary bg-primary/5' 
                    : 'border-border hover:border-primary/30'
                  } disabled:cursor-not-allowed`}>
                  <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${habit.is_completed ? 'bg-accent-success/10' : 'bg-primary/10'}`}>
                    {habit.is_completed ? <CheckCircle2 size={16} className="text-accent-success" /> : <Timer size={16} className="text-primary" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-medium ${habit.is_completed ? 'text-foreground-muted line-through' : ''}`}>{habit.name}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface">
                        <div className={`h-full rounded-full ${habit.is_completed ? 'bg-accent-success' : 'bg-primary'}`}
                          style={{ width: `${Math.min((habit.time_spent_today / habit.target_minutes) * 100, 100)}%` }} />
                      </div>
                      <span className="whitespace-nowrap text-xs text-foreground-muted">
                        {habit.is_completed ? '✓' : `${habit.time_spent_today}/${habit.target_minutes}m`}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Recent Sessions */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-4 flex items-center gap-2 font-medium">
            <History size={18} className="text-primary" /> Recent Sessions
          </h3>
          {recentSessions.length > 0 ? (
            <div className="space-y-2">
              {recentSessions.slice(0, 5).map(session => (
                <div key={session.id} className="flex items-center justify-between rounded-xl bg-surface p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                      <Timer size={14} className="text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{session.duration_minutes} min</p>
                      <p className="text-xs text-foreground-muted">
                        {session.ended_at ? new Date(session.ended_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'In progress'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-accent-success">✓ Done</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-foreground-muted">
              <History size={32} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm">No sessions yet</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Duration Picker Modal */}
      {showDurationPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowDurationPicker(false)}>
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-5" onClick={e => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Select Duration</h2>
              <button onClick={() => setShowDurationPicker(false)} className="rounded-lg p-2 hover:bg-surface"><X size={18} /></button>
            </div>
            <div className="space-y-2">
              {DEFAULT_FOCUS_OPTIONS.map(option => (
                <button key={option.minutes} onClick={() => selectDuration(option.minutes)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                    selectedDuration === option.minutes ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30'
                  }`}>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                    <Timer size={18} className="text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{option.label}</p>
                    <p className="text-sm text-foreground-muted">+{option.xp} XP • +{option.coins} coin{option.coins > 1 ? 's' : ''}</p>
                  </div>
                  {selectedDuration === option.minutes && <CheckCircle2 size={20} className="text-primary" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Habit Picker Modal */}
      {showHabitPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowHabitPicker(false)}>
          <div className="max-h-[70vh] w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-card p-5" onClick={e => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Select Habit</h2>
              <button onClick={() => setShowHabitPicker(false)} className="rounded-lg p-2 hover:bg-surface"><X size={18} /></button>
            </div>
            
            <button onClick={() => { setIsFreeMode(true); setSelectedHabit(null); selectDuration(selectedDuration); setShowHabitPicker(false) }}
              className={`mb-3 flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                isFreeMode ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30'
              }`}>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Timer size={18} className="text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium">Free Focus Mode</p>
                <p className="text-sm text-foreground-muted">Focus without a specific habit</p>
              </div>
            </button>
            
            {incompleteHabits.length > 0 && <p className="mb-2 px-1 text-xs text-foreground-muted">Incomplete habits:</p>}
            
            <div className="max-h-[40vh] space-y-2 overflow-y-auto">
              {incompleteHabits.map(habit => (
                <button key={habit.id} onClick={() => selectHabit(habit)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                    selectedHabit?.id === habit.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30'
                  }`}>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                    <Target size={18} className="text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{habit.name}</p>
                    <p className="text-sm text-foreground-muted">{habit.target_minutes} min</p>
                  </div>
                </button>
              ))}
              {incompleteHabits.length === 0 && (
                <div className="py-4 text-center text-foreground-muted">
                  <CheckCircle2 size={24} className="mx-auto mb-2 text-accent-success" />
                  <p className="text-sm">All habits completed! 🎉</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowSettings(false)}>
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6" onClick={e => e.stopPropagation()}>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Settings</h2>
              <button onClick={() => setShowSettings(false)} className="rounded-lg p-2 hover:bg-surface"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm text-foreground-muted">Default Duration (min)</label>
                <input type="number" value={settings.focus_duration} min={1} max={120}
                  onChange={e => handleUpdateSettings({ focus_duration: Math.max(1, Math.min(120, parseInt(e.target.value) || 25)) })}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-3 focus:border-primary focus:outline-none" />
              </div>
              <div className="flex items-center justify-between rounded-xl bg-surface p-4">
                <span className="text-sm">Sound Notifications</span>
                <button onClick={() => handleUpdateSettings({ notification_sound: !settings.notification_sound })}
                  className={`relative h-6 w-11 rounded-full transition-colors ${settings.notification_sound ? 'bg-primary' : 'bg-foreground-muted/30'}`}>
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${settings.notification_sound ? 'left-5' : 'left-0.5'}`} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}

export default function FocusPage() {
  return (
    <Suspense fallback={<FocusLoading />}>
      <FocusTimerContent />
    </Suspense>
  )
}
