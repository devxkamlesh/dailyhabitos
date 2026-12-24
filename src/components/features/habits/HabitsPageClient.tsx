'use client'

import { useState, useMemo, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { api } from '@/lib/api/client'
import {
  HabitList,
  HabitForm,
  HabitFilters,
  type HabitFilter,
  type CategoryFilter,
} from '@/components/features/habits'
import { HabitsEmptyState } from './HabitsEmptyState'
import { Modal } from '@/components/ui/modal'
import type { HabitWithStatus } from '@/types/database'
import type { CreateHabitRequest, UpdateHabitRequest } from '@/types/api'
import { 
  Plus, 
  Target, 
  CheckCircle2, 
  Flame,
  TrendingUp,
  X
} from 'lucide-react'

interface HabitsPageClientProps {
  initialHabits: HabitWithStatus[]
  globalStreak: number
  longestStreak: number
}

export function HabitsPageClient({ initialHabits, globalStreak, longestStreak }: HabitsPageClientProps) {
  const router = useRouter()
  // /habits?edit=<id> opens the edit form, for the Edit button on a habit's own page
  const editId = useSearchParams().get('edit')
  const habitToEdit = initialHabits.find((h) => h.id === editId) ?? null
  const [habits, setHabits] = useState<HabitWithStatus[]>(initialHabits)
  const [currentStreak, setCurrentStreak] = useState(globalStreak)
  const [filter, setFilter] = useState<HabitFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all')
  const [showEditForm, setShowEditForm] = useState(habitToEdit !== null)
  const [editingHabit, setEditingHabit] = useState<HabitWithStatus | null>(habitToEdit)
  const [error, setError] = useState<string | null>(null)

  // Refresh habits when page becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshHabits()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  // Calculate stats
  const stats = useMemo(() => {
    const completedToday = habits.filter((h) => h.completed_today).length
    const completionRate = habits.length > 0 ? Math.round((completedToday / habits.length) * 100) : 0

    return { 
      totalHabits: habits.length, 
      completedToday, 
      currentStreak, 
      completionRate
    }
  }, [habits, currentStreak])

  const counts = useMemo(() => ({
    all: habits.length,
    completed: habits.filter((h) => h.completed_today).length,
    pending: habits.filter((h) => !h.completed_today).length,
  }), [habits])

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    habits.forEach((h) => { counts[h.category] = (counts[h.category] || 0) + 1 })
    return counts
  }, [habits])

  const refreshHabits = async () => {
    const [habitsResponse, statsResponse] = await Promise.all([
      api.habits.getAll(),
      api.profile.getStats()
    ])
    
    if (habitsResponse.success && habitsResponse.data) {
      setHabits(habitsResponse.data as HabitWithStatus[])
    }
    
    if (statsResponse.success && statsResponse.data) {
      const newStreak = statsResponse.data.current_streak || 0
      if (newStreak > 0 || currentStreak === 0) setCurrentStreak(newStreak)
    }
  }

  const handleSubmit = async (data: CreateHabitRequest | UpdateHabitRequest) => {
    if (editingHabit) {
      const response = await api.habits.update(editingHabit.id, data)
      if (response.success) {
        setEditingHabit(null)
        setShowEditForm(false)
        await refreshHabits()
        return true
      }
      setError(response.error || 'Failed to update habit')
      return false
    }
    return false
  }

  const handleComplete = async (id: string, value?: number) => {
    const response = await api.habits.complete(id, { value })
    if (response.success) {
      await refreshHabits()
      return true
    }
    setError(response.error || 'Failed to complete habit')
    return false
  }

  const handleDelete = async (id: string) => {
    const response = await api.habits.delete(id)
    if (response.success) {
      setHabits((prev) => prev.filter((h) => h.id !== id))
      return true
    }
    return false
  }

  const handleArchive = async (id: string) => {
    const response = await api.habits.archive(id)
    if (response.success) {
      setHabits((prev) => prev.filter((h) => h.id !== id))
      return true
    }
    return false
  }

  const handleDuplicate = async (habit: HabitWithStatus) => {
    const duplicateData: CreateHabitRequest = {
      name: `${habit.name} (Copy)`,
      description: habit.description || undefined,
      category: habit.category,
      type: habit.type,
      target_value: habit.target_value || undefined,
      target_unit: habit.target_unit || undefined,
      frequency: habit.frequency,
      days_of_week: habit.days_of_week,
      start_time: habit.start_time || undefined,
      end_time: habit.end_time || undefined,
      reminder_time: habit.reminder_time || undefined,
      start_date: habit.start_date || undefined,
      end_date: habit.end_date || undefined,
      color: habit.color || undefined,
      icon: habit.icon || undefined,
      tags: habit.tags || undefined,
    }

    const response = await api.habits.create(duplicateData)
    if (response.success) {
      await refreshHabits()
      setShowEditForm(false)
      setEditingHabit(null)
      return true
    }
    setError(response.error || 'Failed to duplicate habit')
    return false
  }

  const handleToggle = async (id: string) => {
    const response = await api.habits.toggle(id)
    if (response.success) {
      await refreshHabits()
      return true
    }
    setError(response.error || 'Failed to toggle habit')
    return false
  }

  // Show empty state if no habits
  if (habits.length === 0) {
    return (
      <div className="space-y-6 pb-8">
        <HabitsEmptyState />
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Simplified Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">My Habits</h1>
          <p className="text-sm text-foreground-muted mt-1">
            {stats.completedToday} of {stats.totalHabits} completed today
          </p>
        </div>
        <button 
          onClick={() => router.push('/habits/new')} 
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          <Plus size={18} />
          New Habit
        </button>
      </div>

      {/* Compact Stats - Single Row */}
      <div className="grid grid-cols-3 gap-3">
        {/* Total Habits */}
        <div className="rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:border-primary/30 hover:shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 transition-colors">
              <Target size={18} className="text-primary" />
            </div>
            <div>
              <p className="text-xl font-semibold text-foreground transition-all">{stats.totalHabits}</p>
              <p className="text-xs text-foreground-muted">Active</p>
            </div>
          </div>
        </div>

        {/* Completed Today */}
        <div className="rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:border-accent-success/30 hover:shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-success/10 transition-colors">
              <CheckCircle2 size={18} className="text-accent-success" />
            </div>
            <div>
              <p className="text-xl font-semibold text-foreground transition-all">{stats.completedToday}</p>
              <p className="text-xs text-foreground-muted">Done</p>
            </div>
          </div>
        </div>

        {/* Streak */}
        <div className="rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:border-accent-warning/30 hover:shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-warning/10 transition-colors">
              <Flame size={18} className="text-accent-warning" />
            </div>
            <div>
              <p className="text-xl font-semibold text-foreground transition-all">{stats.currentStreak}</p>
              <p className="text-xs text-foreground-muted">Streak</p>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Progress Bar */}
      <div className="rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:border-primary/30 hover:shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-foreground-muted" />
            <span className="text-sm font-medium text-foreground">Today's Progress</span>
          </div>
          <span className="text-sm font-semibold text-primary transition-all">{stats.completionRate}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface">
          <div 
            className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
            style={{ width: `${stats.completionRate}%` }}
          />
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-xl border border-accent-error/20 bg-accent-error/10 p-4 flex items-start justify-between animate-in fade-in slide-in-from-top-2 duration-300">
          <p className="text-sm text-accent-error">{error}</p>
          <button 
            onClick={() => setError(null)} 
            className="text-accent-error hover:text-accent-error/80 transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Filters */}
      <HabitFilters 
        filter={filter} 
        categoryFilter={categoryFilter} 
        onChange={setFilter} 
        onCategoryChange={setCategoryFilter} 
        counts={counts} 
        categoryCounts={categoryCounts} 
      />

      {/* Habit List - Grid View Only */}
      <HabitList 
        habits={habits} 
        filter={filter} 
        categoryFilter={categoryFilter} 
        groupByTime={false}
        onComplete={handleComplete} 
        onToggle={handleToggle} 
        onEdit={(habit) => { setEditingHabit(habit); setShowEditForm(true) }} 
        onDelete={handleDelete} 
        onArchive={handleArchive} 
      />

      {/* Edit Modal */}
      <Modal 
        isOpen={showEditForm} 
        onClose={() => { setShowEditForm(false); setEditingHabit(null) }} 
        title="Edit Habit" 
        size="lg"
      >
        <HabitForm 
          habit={editingHabit} 
          onSubmit={handleSubmit} 
          onCancel={() => { setShowEditForm(false); setEditingHabit(null) }} 
          onDuplicate={handleDuplicate}
        />
      </Modal>
    </div>
  )
}
