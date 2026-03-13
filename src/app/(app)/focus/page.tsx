'use client'

import { useState, useEffect, useRef, Suspense, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '@/lib/api/client'
import * as LucideIcons from 'lucide-react'
import {
  Target, Play, Pause, RotateCcw, CheckCircle2, Zap, ArrowLeft,
  Timer, Settings, Clock, Flame, X, History, Coins,
  AlertCircle, Volume2, VolumeX, Maximize2, Minimize2, Sparkles,
} from 'lucide-react'
import { FocusPageSkeleton } from '@/components/features/focus/FocusPageSkeleton'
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

const QUICK_DURATIONS = [
  { minutes: 15, label: '15m' },
  { minutes: 25, label: '25m' },
  { minutes: 45, label: '45m' },
  { minutes: 60, label: '60m' },
]

function getCoinsForDuration(minutes: number): number {
  if (minutes >= 90) return 3
  if (minutes >= 60) return 2
  return 1
}

// Helper function to get Lucide icon component from string name
function getIconComponent(iconName: string | null): typeof Target | null {
  if (!iconName) return null
  const pascalCase = iconName
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
  return (LucideIcons as any)[pascalCase] || null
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
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [stats, setStats] = useState<FocusStats>({ total_sessions_today: 0, total_focus_minutes_today: 0, total_xp_today: 0 })
  const [recentSessions, setRecentSessions] = useState<FocusSession[]>([])
  const [settings, setSettings] = useState({ focus_duration: 25, notification_sound: true })
  const [completionResult, setCompletionResult] = useState<{ xp: number; coins: number; streak: number } | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // Load preferences from localStorage
  useEffect(() => {
    try {
      const savedMode = localStorage.getItem('focus_mode_preference')
      const savedDuration = localStorage.getItem('focus_duration_preference')
      
      if (savedDuration) {
        const duration = parseInt(savedDuration)
        if (duration > 0 && duration <= 120) {
          setSelectedDuration(duration)
        }
      }
      
      const modeParam = searchParams.get('mode')
      const durationParam = searchParams.get('duration')
      
      if (modeParam === 'free') {
        setIsFreeMode(true)
      } else if (savedMode === 'free') {
        setIsFreeMode(true)
      }
      
      if (durationParam) {
        const duration = parseInt(durationParam)
        if (duration > 0 && duration <= 120) {
          setSelectedDuration(duration)
        }
      }
    } catch (error) {
      console.error('Failed to load preferences:', error)
    }
  }, [searchParams])

  const savePreferences = useCallback(() => {
    try {
      localStorage.setItem('focus_mode_preference', isFreeMode ? 'free' : 'habit')
      localStorage.setItem('focus_duration_preference', selectedDuration.toString())
    } catch (error) {
      console.error('Failed to save preferences:', error)
    }
  }, [isFreeMode, selectedDuration])

  useEffect(() => {
    if (!loading) {
      savePreferences()
    }
  }, [isFreeMode, selectedDuration, loading, savePreferences])

  useEffect(() => { loadAllData() }, [])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return
      }

      if (e.key === 'f' || e.key === 'F') {
        if (timerState === 'idle' && !isSubmitting) {
          e.preventDefault()
          setIsFreeMode(true)
          setSelectedHabit(null)
          const secs = 25 * 60
          setSecondsLeft(secs)
          setTotalSeconds(secs)
          setSelectedDuration(25)
        }
      }

      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault()
        if (timerState === 'idle' && !isSubmitting) {
          startTimer()
        } else if (timerState === 'running') {
          pauseTimer()
        } else if (timerState === 'paused' && !isSubmitting) {
          resumeTimer()
        }
      }

      if (e.key === 'r' || e.key === 'R') {
        if (timerState !== 'idle') {
          e.preventDefault()
          resetTimer()
        }
      }

      if (e.key === 'Escape') {
        setShowHabitPicker(false)
        setShowSettings(false)
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [timerState, isSubmitting])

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
    
    setError('You have an active focus session. Continue or reset to start a new one.')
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
    setError(null)
  }, [])

  const startTimer = async () => {
    if (secondsLeft <= 0 || isSubmitting) return
    if (selectedHabit?.is_completed) {
      setError('This habit is already completed today!')
      return
    }
    
    if (currentSessionId && timerState !== 'paused') {
      setError('You already have an active focus session. Please complete or cancel it first.')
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
      } else {
        if (response.error?.includes('active') || response.error?.includes('session')) {
          setError('You have an active focus session on another device. Please complete or cancel it first.')
        } else {
          setError(response.error || 'Failed to start session')
        }
      }
    } catch (err) { 
      setError('Failed to start session. You may have an active session on another device.')
    }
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
  const incompleteHabits = habits.filter(h => !h.is_completed)

  if (loading) return <FocusPageSkeleton />

  // Completion Screen
  if (timerState === 'completed') {
    const result = completionResult || { xp: 0, coins: 0, streak: 0 }
    return (
      <div className="flex min-h-[calc(100vh-200px)] flex-col items-center justify-center px-4">
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <motion.div 
            className="mb-6 inline-flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-accent-success to-accent-success/60"
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          >
            <CheckCircle2 size={48} className="text-white" />
          </motion.div>
          
          <h1 className="mb-2 text-3xl font-bold text-foreground">Amazing Work!</h1>
          <p className="mb-8 text-lg text-foreground-muted">
            {selectedHabit ? `"${selectedHabit.name}" completed` : `${Math.ceil(totalSeconds / 60)} min focus session`}
          </p>

          <div className="mb-8 flex justify-center gap-4">
            <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/10 to-primary/5 p-6 min-w-[120px]">
              <Zap size={28} className="mx-auto mb-2 text-primary" />
              <p className="text-3xl font-bold text-foreground">+{result.xp}</p>
              <p className="text-sm text-foreground-muted">XP</p>
            </div>
            {result.coins > 0 && (
              <div className="rounded-2xl border border-border bg-gradient-to-br from-accent-warning/10 to-accent-warning/5 p-6 min-w-[120px]">
                <Coins size={28} className="mx-auto mb-2 text-accent-warning" />
                <p className="text-3xl font-bold text-foreground">+{result.coins}</p>
                <p className="text-sm text-foreground-muted">Coins</p>
              </div>
            )}
            {result.streak > 0 && (
              <div className="rounded-2xl border border-border bg-gradient-to-br from-accent-warning/10 to-accent-warning/5 p-6 min-w-[120px]">
                <Flame size={28} className="mx-auto mb-2 text-accent-warning" />
                <p className="text-3xl font-bold text-foreground">{result.streak}</p>
                <p className="text-sm text-foreground-muted">Streak</p>
              </div>
            )}
          </div>

          <div className="flex justify-center gap-3">
            <button onClick={handleStartAnother}
              className="flex items-center gap-2 rounded-xl bg-primary px-8 py-4 font-semibold text-white transition-opacity hover:opacity-90">
              <Timer size={20} /> Start Another
            </button>
            <button onClick={() => router.push('/dashboard')}
              className="flex items-center gap-2 rounded-xl border border-border bg-card px-8 py-4 font-semibold text-foreground transition-colors hover:bg-surface">
              <ArrowLeft size={20} /> Dashboard
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  // Main Timer UI - Redesigned
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Focus Timer</h1>
          <p className="mt-1 text-foreground-muted">Deep work sessions for maximum productivity</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggleFullscreen}
            className="rounded-xl border border-border bg-card p-3 transition-colors hover:bg-surface"
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>
            {isFullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
          </button>
          <button onClick={() => setShowSettings(true)} 
            className="rounded-xl border border-border bg-card p-3 transition-colors hover:bg-surface">
            <Settings size={20} />
          </button>
        </div>
      </div>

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

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-gradient-to-br from-card to-surface p-5">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Clock size={24} className="text-primary" />
          </div>
          <p className="text-2xl font-bold">{stats.total_focus_minutes_today}m</p>
          <p className="text-sm text-foreground-muted">Focus Time</p>
        </div>
        <div className="rounded-2xl border border-border bg-gradient-to-br from-card to-surface p-5">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-purple/10">
            <Timer size={24} className="text-accent-purple" />
          </div>
          <p className="text-2xl font-bold">{stats.total_sessions_today}</p>
          <p className="text-sm text-foreground-muted">Sessions</p>
        </div>
        <div className="rounded-2xl border border-border bg-gradient-to-br from-card to-surface p-5">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-success/10">
            <CheckCircle2 size={24} className="text-accent-success" />
          </div>
          <p className="text-2xl font-bold">{habits.filter(h => h.is_completed).length}/{habits.length}</p>
          <p className="text-sm text-foreground-muted">Completed</p>
        </div>
        <div className="rounded-2xl border border-border bg-gradient-to-br from-card to-surface p-5">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-warning/10">
            <Zap size={24} className="text-accent-warning" />
          </div>
          <p className="text-2xl font-bold">+{stats.total_xp_today}</p>
          <p className="text-sm text-foreground-muted">XP Today</p>
        </div>
      </div>

      {/* Main Timer Section */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Timer Card - Takes 2 columns */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-border bg-gradient-to-br from-card via-card to-surface p-8">
            {/* Current Selection */}
            <div className="mb-8 text-center">
              {selectedHabit ? (
                <div className="inline-flex items-center gap-3 rounded-full border border-primary/20 bg-primary/5 px-6 py-3">
                  <Target size={20} className="text-primary" />
                  <span className="font-semibold text-foreground">{selectedHabit.name}</span>
                  <span className="text-sm text-foreground-muted">• {selectedHabit.target_minutes}m</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-3 rounded-full border border-primary/20 bg-primary/5 px-6 py-3">
                  <Sparkles size={20} className="text-primary" />
                  <span className="font-semibold text-foreground">Free Focus</span>
                  <span className="text-sm text-foreground-muted">• {selectedDuration}m</span>
                </div>
              )}
            </div>

            {/* Timer Circle */}
            <div className="mb-8 flex justify-center">
              <div className="relative">
                <svg width="280" height="280" className="-rotate-90">
                  <circle cx="140" cy="140" r="130" fill="none" stroke="var(--border)" strokeWidth="12" opacity="0.2" />
                  <circle cx="140" cy="140" r="130" fill="none" stroke="var(--primary)" strokeWidth="12" strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 130} strokeDashoffset={2 * Math.PI * 130 * (1 - progress / 100)}
                    className="transition-all duration-1000 ease-linear" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`font-mono text-6xl font-bold tabular-nums ${timerState === 'running' ? 'text-primary' : 'text-foreground'}`}>
                    {formatTime(secondsLeft)}
                  </span>
                  <div className="mt-2 flex items-center gap-2 text-sm font-medium text-foreground-muted">
                    {timerState === 'running' ? (
                      <>
                        <Flame size={16} className="text-accent-warning" />
                        <span>Focusing...</span>
                      </>
                    ) : timerState === 'paused' ? (
                      <>
                        <Pause size={16} />
                        <span>Paused</span>
                      </>
                    ) : (
                      <>
                        <Clock size={16} />
                        <span>Ready to start</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-4">
              <button onClick={resetTimer} disabled={timerState === 'idle' || isSubmitting}
                className="rounded-xl border border-border bg-surface p-4 transition-all hover:bg-card hover:scale-105 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:scale-100">
                <RotateCcw size={22} />
              </button>

              {timerState === 'idle' && (
                <button onClick={startTimer} disabled={isSubmitting || (selectedHabit?.is_completed && !isFreeMode)}
                  className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg shadow-primary/30 transition-all hover:scale-105 hover:shadow-xl disabled:opacity-50 disabled:hover:scale-100">
                  {isSubmitting ? <div className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Play size={32} className="ml-1" />}
                </button>
              )}
              {timerState === 'running' && (
                <button onClick={pauseTimer}
                  className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-primary text-primary transition-all hover:scale-105 hover:bg-primary/10">
                  <Pause size={32} />
                </button>
              )}
              {timerState === 'paused' && (
                <button onClick={resumeTimer} disabled={isSubmitting}
                  className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg shadow-primary/30 transition-all hover:scale-105 hover:shadow-xl">
                  {isSubmitting ? <div className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Play size={32} className="ml-1" />}
                </button>
              )}

              <button onClick={() => handleUpdateSettings({ notification_sound: !settings.notification_sound })}
                className={`rounded-xl border p-4 transition-all hover:scale-105 ${settings.notification_sound ? 'border-primary/30 bg-primary/5 text-primary' : 'border-border bg-surface hover:bg-card'}`}>
                {settings.notification_sound ? <Volume2 size={22} /> : <VolumeX size={22} />}
              </button>
            </div>

            {/* Quick Duration Selector */}
            {timerState === 'idle' && (
              <div className="mt-8 pt-6 border-t border-border">
                <p className="mb-3 text-center text-sm text-foreground-muted">Quick durations</p>
                <div className="flex justify-center gap-2">
                  {QUICK_DURATIONS.map(({ minutes, label }) => (
                    <button
                      key={minutes}
                      onClick={() => selectDuration(minutes)}
                      className={`flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-medium transition-all hover:scale-105 ${
                        selectedDuration === minutes && isFreeMode
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-surface hover:border-primary/30'
                      }`}
                    >
                      <Timer size={14} />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar - Habits & History */}
        <div className="space-y-6">
          {/* Focus Habits */}
          {habits.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-semibold">
                  <Target size={18} className="text-primary" /> Habits
                </h3>
                <button
                  onClick={() => setShowHabitPicker(true)}
                  disabled={timerState !== 'idle'}
                  className="text-sm text-primary hover:underline disabled:opacity-50"
                >
                  View all
                </button>
              </div>
              <div className="space-y-2">
                {habits.slice(0, 4).map(habit => {
                  const HabitIcon = getIconComponent(habit.icon) || Timer
                  return (
                    <button
                      key={habit.id}
                      onClick={() => timerState === 'idle' && !habit.is_completed && selectHabit(habit)}
                      disabled={timerState !== 'idle' || habit.is_completed}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all hover:scale-[1.02] ${
                        habit.is_completed
                          ? 'border-accent-success/30 opacity-60'
                          : selectedHabit?.id === habit.id
                          ? 'border-primary bg-primary/5 shadow-sm'
                          : 'border-border hover:border-primary/30'
                      } disabled:cursor-not-allowed disabled:hover:scale-100`}
                    >
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                        habit.is_completed ? 'bg-accent-success/10' : 'bg-primary/10'
                      }`}>
                        {habit.is_completed ? (
                          <CheckCircle2 size={18} className="text-accent-success" />
                        ) : (
                          <HabitIcon size={18} className="text-primary" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`truncate text-sm font-medium ${habit.is_completed ? 'text-foreground-muted line-through' : ''}`}>
                          {habit.name}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
                            <div
                              className={`h-full rounded-full transition-all ${habit.is_completed ? 'bg-accent-success' : 'bg-primary'}`}
                              style={{ width: `${Math.min((habit.time_spent_today / habit.target_minutes) * 100, 100)}%` }}
                            />
                          </div>
                          <span className="whitespace-nowrap text-xs text-foreground-muted">
                            {habit.is_completed ? '✓' : `${habit.time_spent_today}/${habit.target_minutes}m`}
                          </span>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Recent Sessions */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="mb-4 flex items-center gap-2 font-semibold">
              <History size={18} className="text-primary" /> Recent
            </h3>
            {recentSessions.length > 0 ? (
              <div className="space-y-2">
                {recentSessions.slice(0, 4).map(session => (
                  <div key={session.id} className="flex items-center justify-between rounded-xl bg-surface p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                        <Timer size={16} className="text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{session.duration_minutes}m</p>
                        <p className="text-xs text-foreground-muted">
                          {session.ended_at
                            ? new Date(session.ended_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                            : 'Active'}
                        </p>
                      </div>
                    </div>
                    <CheckCircle2 size={16} className="text-accent-success" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-foreground-muted">
                <Timer size={32} className="mx-auto mb-2 opacity-40" />
                <p className="text-sm">No sessions yet</p>
                <p className="text-xs">Start your first focus session!</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Habit Picker Modal */}
      {showHabitPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setShowHabitPicker(false)}>
          <motion.div
            className="max-h-[70vh] w-full max-w-md overflow-hidden rounded-2xl border border-border bg-card p-6"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">Select Habit</h2>
              <button onClick={() => setShowHabitPicker(false)} className="rounded-lg p-2 hover:bg-surface">
                <X size={20} />
              </button>
            </div>

            <button
              onClick={() => {
                setIsFreeMode(true)
                setSelectedHabit(null)
                selectDuration(selectedDuration)
                setShowHabitPicker(false)
              }}
              className={`mb-4 flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-all ${
                isFreeMode ? 'border-primary bg-primary/5 shadow-sm' : 'border-border hover:border-primary/30'
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/10">
                <Sparkles size={22} className="text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-semibold">Free Focus Mode</p>
                <p className="text-sm text-foreground-muted">Focus without a specific habit</p>
              </div>
              {isFreeMode && <CheckCircle2 size={20} className="text-primary" />}
            </button>

            {incompleteHabits.length > 0 && (
              <p className="mb-3 px-1 text-xs font-medium text-foreground-muted">INCOMPLETE HABITS</p>
            )}

            <div className="max-h-[45vh] space-y-2 overflow-y-auto">
              {incompleteHabits.map(habit => {
                const HabitIcon = getIconComponent(habit.icon) || Target
                return (
                  <button
                    key={habit.id}
                    onClick={() => selectHabit(habit)}
                    className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-all hover:scale-[1.02] ${
                      selectedHabit?.id === habit.id ? 'border-primary bg-primary/5 shadow-sm' : 'border-border hover:border-primary/30'
                    }`}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                      <HabitIcon size={22} className="text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold">{habit.name}</p>
                      <p className="text-sm text-foreground-muted">{habit.target_minutes} min target</p>
                    </div>
                    {selectedHabit?.id === habit.id && <CheckCircle2 size={20} className="text-primary" />}
                  </button>
                )
              })}
              {incompleteHabits.length === 0 && (
                <div className="py-8 text-center text-foreground-muted">
                  <CheckCircle2 size={32} className="mx-auto mb-2 text-accent-success" />
                  <p className="font-medium">All habits completed!</p>
                  <p className="text-sm">Great job today!</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setShowSettings(false)}>
          <motion.div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">Settings</h2>
              <button onClick={() => setShowSettings(false)} className="rounded-lg p-2 hover:bg-surface">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground-muted">Default Duration (minutes)</label>
                <input
                  type="number"
                  value={settings.focus_duration}
                  min={1}
                  max={120}
                  onChange={e =>
                    handleUpdateSettings({ focus_duration: Math.max(1, Math.min(120, parseInt(e.target.value) || 25)) })
                  }
                  className="w-full rounded-xl border border-border bg-surface px-4 py-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex items-center justify-between rounded-xl bg-surface p-4">
                <div>
                  <p className="font-medium">Sound Notifications</p>
                  <p className="text-sm text-foreground-muted">Play sound when timer completes</p>
                </div>
                <button
                  onClick={() => handleUpdateSettings({ notification_sound: !settings.notification_sound })}
                  className={`relative h-7 w-12 rounded-full transition-colors ${
                    settings.notification_sound ? 'bg-primary' : 'bg-foreground-muted/30'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-all ${
                      settings.notification_sound ? 'left-5' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>
              <div className="rounded-xl bg-surface p-4">
                <p className="mb-2 text-sm font-medium">Keyboard Shortcuts</p>
                <div className="space-y-2 text-sm text-foreground-muted">
                  <div className="flex justify-between">
                    <span>Start/Pause</span>
                    <kbd className="rounded bg-card px-2 py-1 font-mono text-xs border border-border">Space</kbd>
                  </div>
                  <div className="flex justify-between">
                    <span>Reset</span>
                    <kbd className="rounded bg-card px-2 py-1 font-mono text-xs border border-border">R</kbd>
                  </div>
                  <div className="flex justify-between">
                    <span>Free Focus (25m)</span>
                    <kbd className="rounded bg-card px-2 py-1 font-mono text-xs border border-border">F</kbd>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default function FocusPage() {
  return (
    <Suspense fallback={<FocusLoading />}>
      <FocusTimerContent />
    </Suspense>
  )
}
