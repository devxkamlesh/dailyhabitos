'use client'

import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api/client'
import type { HabitResponse, HabitLogResponse } from '@/types/api'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import {
  ArrowLeft,
  Flame,
  Zap,
  Calendar,
  Target,
  Timer,
  Edit2,
  Trash2,
  Archive,
  TrendingUp,
  CheckCircle2,
  XCircle,
} from 'lucide-react'

interface PageProps {
  params: Promise<{ id: string }>
}

export default function HabitDetailPage({ params }: PageProps) {
  const { id } = use(params)
  const router = useRouter()
  const [habit, setHabit] = useState<HabitResponse | null>(null)
  const [logs, setLogs] = useState<HabitLogResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      setError(null)

      const [habitRes, historyRes] = await Promise.all([
        api.habits.getById(id),
        api.habits.getHistory(id),
      ])

      if (habitRes.success && habitRes.data) {
        setHabit(habitRes.data)
      } else {
        setError(habitRes.error || 'Failed to load habit')
      }

      if (historyRes.success && historyRes.data) {
        setLogs(historyRes.data.logs as HabitLogResponse[])
      }

      setLoading(false)
    }

    fetchData()
  }, [id])

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this habit?')) return
    const res = await api.habits.delete(id)
    if (res.success) {
      router.push('/habits')
    }
  }

  const handleArchive = async () => {
    const res = await api.habits.archive(id)
    if (res.success) {
      router.push('/habits')
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  if (error || !habit) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-foreground-muted hover:text-foreground"
        >
          <ArrowLeft size={20} />
          Back
        </button>
        <div className="rounded-lg bg-accent-error/10 p-4 text-accent-error">
          {error || 'Habit not found'}
        </div>
      </div>
    )
  }

  const completionRate = habit.total_completions > 0
    ? Math.round((logs.filter((l) => l.completed).length / logs.length) * 100)
    : 0

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-foreground-muted hover:text-foreground"
        >
          <ArrowLeft size={20} />
          Back to Habits
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push(`/habits/${id}/edit`)}
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground hover:bg-surface"
          >
            <Edit2 size={16} />
            Edit
          </button>
          <button
            onClick={handleArchive}
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground hover:bg-surface"
          >
            <Archive size={16} />
            Archive
          </button>
          <button
            onClick={handleDelete}
            className="flex items-center gap-2 rounded-lg border border-accent-error/30 px-3 py-2 text-sm text-accent-error hover:bg-accent-error/10"
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </div>

      {/* Habit Info */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-foreground">{habit.name}</h1>
              {habit.requires_focus && (
                <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">
                  <Timer size={12} />
                  Focus
                </span>
              )}
            </div>
            {habit.description && (
              <p className="mt-2 text-foreground-muted">{habit.description}</p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-foreground-muted">
              <span className="flex items-center gap-1">
                <Target size={16} />
                {habit.category}
              </span>
              <span className="flex items-center gap-1">
                <Calendar size={16} />
                {habit.frequency}
              </span>
              <span className="flex items-center gap-1">
                <Zap size={16} className="text-primary" />
                {habit.requires_focus ? 20 : habit.xp_reward} XP
              </span>
              {habit.requires_focus && (
                <span className="flex items-center gap-1">
                  <span className="text-yellow-500">🪙</span>
                  +{habit.focus_coins_reward} coins
                </span>
              )}
            </div>
            {habit.tags && habit.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {habit.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-surface px-2 py-1 text-xs text-foreground-muted"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-foreground-muted">
            <Flame size={16} className="text-orange-500" />
            Current Streak
          </div>
          <div className="mt-2 text-2xl font-bold text-orange-500">{habit.current_streak}</div>
          <div className="text-xs text-foreground-muted">days</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-foreground-muted">
            <TrendingUp size={16} className="text-accent-success" />
            Longest Streak
          </div>
          <div className="mt-2 text-2xl font-bold text-accent-success">{habit.longest_streak}</div>
          <div className="text-xs text-foreground-muted">days</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-foreground-muted">
            <CheckCircle2 size={16} className="text-primary" />
            Total Completions
          </div>
          <div className="mt-2 text-2xl font-bold text-primary">{habit.total_completions}</div>
          <div className="text-xs text-foreground-muted">times</div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-foreground-muted">
            <Zap size={16} className="text-yellow-500" />
            Total XP
          </div>
          <div className="mt-2 text-2xl font-bold text-yellow-500">{habit.total_xp_earned}</div>
          <div className="text-xs text-foreground-muted">XP earned</div>
        </div>
      </div>

      {/* Recent History */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="mb-4 text-lg font-semibold text-foreground">Recent History</h2>
        {logs.length === 0 ? (
          <p className="text-foreground-muted">No completion history yet</p>
        ) : (
          <div className="space-y-2">
            {logs.slice(0, 14).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-lg border border-border bg-surface p-3"
              >
                <div className="flex items-center gap-3">
                  {log.completed ? (
                    <CheckCircle2 size={20} className="text-accent-success" />
                  ) : (
                    <XCircle size={20} className="text-foreground-muted" />
                  )}
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      {new Date(log.date).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </div>
                    {log.notes && (
                      <div className="text-xs text-foreground-muted">{log.notes}</div>
                    )}
                  </div>
                </div>
                {log.completed && (
                  <div className="flex items-center gap-2 text-xs text-foreground-muted">
                    <span className="flex items-center gap-1">
                      <Zap size={12} className="text-primary" />
                      +{log.xp_earned} XP
                    </span>
                    {log.coins_earned > 0 && (
                      <span className="flex items-center gap-1">
                        <span className="text-yellow-500">🪙</span>
                        +{log.coins_earned}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
