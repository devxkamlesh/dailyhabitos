'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

export interface FocusSettings {
  focus_duration: number
  short_break_duration: number
  long_break_duration: number
  sessions_until_long_break: number
  auto_start_breaks: boolean
  auto_start_focus: boolean
  notification_sound: boolean
}

export interface FocusStats {
  total_sessions_today: number
  total_focus_minutes_today: number
  total_xp_today: number
  total_sessions_week: number
  total_focus_minutes_week: number
}

export interface FocusSession {
  id: string
  type: 'focus' | 'short_break' | 'long_break'
  duration_minutes: number
  started_at: string
  completed_at: string | null
  xp_earned: number
}

export interface FocusGoals {
  daily_minutes_goal: number
  daily_sessions_goal: number
  weekly_minutes_goal: number
  weekly_sessions_goal: number
}

export interface FocusProgress {
  daily: {
    minutes: number
    sessions: number
    minutesGoal: number
    sessionsGoal: number
    minutesPercent: number
    sessionsPercent: number
  }
  weekly: {
    minutes: number
    sessions: number
    minutesGoal: number
    sessionsGoal: number
    minutesPercent: number
    sessionsPercent: number
  }
}

export interface FocusHistory {
  sessions: FocusSession[]
  dailySummary: Record<string, { sessions: number; minutes: number; xp: number }>
  totals: {
    sessions: number
    minutes: number
    xp: number
    days: number
  }
}

const DEFAULT_SETTINGS: FocusSettings = {
  focus_duration: 25,
  short_break_duration: 5,
  long_break_duration: 15,
  sessions_until_long_break: 4,
  auto_start_breaks: false,
  auto_start_focus: false,
  notification_sound: true,
}

export function useFocus() {
  const [stats, setStats] = useState<FocusStats | null>(null)
  const [settings, setSettings] = useState<FocusSettings>(DEFAULT_SETTINGS)
  const [recentSessions, setRecentSessions] = useState<FocusSession[]>([])
  const [goals, setGoals] = useState<FocusGoals | null>(null)
  const [progress, setProgress] = useState<FocusProgress | null>(null)
  const [history, setHistory] = useState<FocusHistory | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [loadingGoals, setLoadingGoals] = useState(false)

  // Fetch initial data
  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const result = await api.focus.getStats()
      if (result.success && result.data) {
        setStats(result.data.stats)
        // Map recentSessions to ensure proper typing
        const sessions = (result.data.recentSessions || []).map((s: Record<string, unknown>) => ({
          id: s.id as string,
          type: s.type as 'focus' | 'short_break' | 'long_break',
          duration_minutes: s.duration_minutes as number,
          started_at: (s.started_at as string) || '',
          completed_at: s.completed_at as string | null,
          xp_earned: (s.xp_earned as number) || 0,
        }))
        setRecentSessions(sessions)
        setSettings({ ...DEFAULT_SETTINGS, ...(result.data.settings || {}) })
      }
    } catch (error) {
      console.error('Failed to fetch focus data:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  // Fetch goals and progress
  const fetchGoals = useCallback(async () => {
    setLoadingGoals(true)
    try {
      const response = await fetch('/api/focus/goals')
      const result = await response.json()
      if (result.success && result.data) {
        setGoals(result.data.goals)
        setProgress(result.data.progress)
      }
    } catch (error) {
      console.error('Failed to fetch focus goals:', error)
    } finally {
      setLoadingGoals(false)
    }
  }, [])

  // Fetch history
  const fetchHistory = useCallback(async (days: number = 7) => {
    setLoadingHistory(true)
    try {
      const response = await fetch(`/api/focus/history?days=${days}`)
      const result = await response.json()
      if (result.success && result.data) {
        setHistory(result.data)
      }
    } catch (error) {
      console.error('Failed to fetch focus history:', error)
    } finally {
      setLoadingHistory(false)
    }
  }, [])

  // Update settings
  const updateSettings = useCallback(async (newSettings: Partial<FocusSettings>) => {
    try {
      const result = await api.focus.updateSettings(newSettings)
      if (result.success && result.data) {
        setSettings((prev) => ({ ...prev, ...newSettings }))
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to update settings:', error)
      return false
    }
  }, [])

  // Update goals
  const updateGoals = useCallback(async (newGoals: Partial<FocusGoals>) => {
    try {
      const response = await fetch('/api/focus/goals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newGoals),
      })
      const result = await response.json()
      if (result.success && result.data) {
        setGoals(result.data.goals)
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to update goals:', error)
      return false
    }
  }, [])

  // Start session
  const startSession = useCallback(async (type: 'focus' | 'short_break' | 'long_break', durationMinutes: number) => {
    try {
      const result = await api.focus.startSession(type, durationMinutes)
      if (result.success && result.data) {
        return result.data.session
      }
      return null
    } catch (error) {
      console.error('Failed to start session:', error)
      return null
    }
  }, [])

  // Complete session
  const completeSession = useCallback(async (sessionId: string) => {
    try {
      const result = await api.focus.completeSession(sessionId)
      if (result.success && result.data) {
        // Refresh data
        fetchData()
        fetchGoals()
        return result.data
      }
      return null
    } catch (error) {
      console.error('Failed to complete session:', error)
      return null
    }
  }, [fetchData, fetchGoals])

  // Play notification sound
  const playSound = useCallback(() => {
    if (settings.notification_sound) {
      try {
        const audio = new Audio('/sounds/timer-complete.mp3')
        audio.volume = 0.5
        audio.play().catch(() => {
          // Fallback: use Web Audio API beep
          const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
          const oscillator = audioContext.createOscillator()
          const gainNode = audioContext.createGain()
          oscillator.connect(gainNode)
          gainNode.connect(audioContext.destination)
          oscillator.frequency.value = 800
          oscillator.type = 'sine'
          gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
          oscillator.start(audioContext.currentTime)
          oscillator.stop(audioContext.currentTime + 0.5)
        })
      } catch {
        console.log('Sound not available')
      }
    }
  }, [settings.notification_sound])

  // Initial fetch
  useEffect(() => {
    fetchData()
    fetchGoals()
  }, [fetchData, fetchGoals])

  return {
    stats,
    settings,
    recentSessions,
    goals,
    progress,
    history,
    loading,
    loadingHistory,
    loadingGoals,
    fetchData,
    fetchGoals,
    fetchHistory,
    updateSettings,
    updateGoals,
    startSession,
    completeSession,
    playSound,
  }
}
