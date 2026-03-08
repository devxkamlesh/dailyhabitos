'use client'

import { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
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
  LayoutGrid, 
  Clock, 
  Target, 
  CheckCircle2, 
  Flame,
  Zap,
  TrendingUp
} from 'lucide-react'

type ViewMode = 'grid' | 'timeline'

interface HabitsPageClientProps {
  initialHabits: HabitWithStatus[]
  globalStreak: number
  longestStreak: number
}

export function HabitsPageClient({ initialHabits, globalStreak, longestStreak }: HabitsPageClientProps) {
  const router = useRouter()
  const [habits, setHabits] = useState<HabitWithStatus[]>(initialHabits)
  const [currentStreak, setCurrentStreak] = useState(globalStreak)
  const [currentLongestStreak, setCurrentLongestStreak] = useState(longestStreak)
  const [filter, setFilter] = useState<HabitFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [showEditForm, setShowEditForm] = useState(false)
  const [editingHabit, setEditingHabit] = useState<HabitWithStatus | null>(null)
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
    const totalXpToday = habits
      .filter((h) => h.completed_today)
      .reduce((sum, h) => sum + (h.requires_focus ? 20 : (h.xp_reward || 10)), 0)
    const completionRate = habits.length > 0 ? Math.round((completedToday / habits.length) * 100) : 0

    return { 
      totalHabits: habits.length, 
      completedToday, 
      currentStreak, 
      longestStreak: currentLongestStreak, 
      totalXpToday,
      completionRate
    }
  }, [habits, currentStreak, currentLongestStreak])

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
      const newLongest = statsResponse.data.longest_streak || 0
      if (newStreak > 0 || currentStreak === 0) setCurrentStreak(newStreak)
      if (newLongest > 0 || currentLongestStreak === 0) setCurrentLongestStreak(newLongest)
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
    // Create a copy of the habit with a new name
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
      xp_reward: habit.xp_reward,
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

  // Show empty state if no habits
  if (habits.length === 0) {
    return (
      <motion.div 
        className="space-y-6 pb-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <HabitsEmptyState />
      </motion.div>
    )
  }

  return (
    <motion.div 
      className="space-y-6 pb-8"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Habits</h1>
          <p className="text-foreground-muted">Build consistency, achieve your goals</p>
        </div>
        <motion.button 
          onClick={() => router.push('/habits/new')} 
          className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Plus size={18} />
          New Habit
        </motion.button>
      </motion.div>

      {/* Stats Cards - Apple HIG Style */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {/* Total Habits */}
        <motion.div 
          className="rounded-2xl border border-border bg-card p-5"
          whileHover={{ scale: 1.02, y: -2 }}
          transition={{ type: 'spring', stiffness: 300 }}
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Target size={20} className="text-primary" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{stats.totalHabits}</p>
          <p className="text-sm text-foreground-muted">Active Habits</p>
        </motion.div>

        {/* Today's Progress */}
        <motion.div 
          className="rounded-2xl border border-border bg-card p-5"
          whileHover={{ scale: 1.02, y: -2 }}
          transition={{ type: 'spring', stiffness: 300 }}
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-success/10">
            <CheckCircle2 size={20} className="text-accent-success" />
          </div>
          <p className="text-2xl font-semibold text-foreground">
            {stats.completedToday}/{stats.totalHabits}
          </p>
          <p className="text-sm text-foreground-muted">Completed Today</p>
        </motion.div>

        {/* Streak */}
        <motion.div 
          className="rounded-2xl border border-border bg-card p-5"
          whileHover={{ scale: 1.02, y: -2 }}
          transition={{ type: 'spring', stiffness: 300 }}
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-warning/10">
            <Flame size={20} className="text-accent-warning" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{stats.currentStreak}</p>
          <p className="text-sm text-foreground-muted">Day Streak</p>
        </motion.div>

        {/* XP Today */}
        <motion.div 
          className="rounded-2xl border border-border bg-card p-5"
          whileHover={{ scale: 1.02, y: -2 }}
          transition={{ type: 'spring', stiffness: 300 }}
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-purple/10">
            <Zap size={20} className="text-accent-purple" />
          </div>
          <p className="text-2xl font-semibold text-foreground">+{stats.totalXpToday}</p>
          <p className="text-sm text-foreground-muted">XP Earned Today</p>
        </motion.div>
      </motion.div>

      {/* Progress Bar */}
      {stats.totalHabits > 0 && (
        <motion.div variants={itemVariants} className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp size={18} className="text-foreground-muted" />
              <span className="text-sm font-medium text-foreground">Today's Progress</span>
            </div>
            <span className="text-sm font-semibold text-primary">{stats.completionRate}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface">
            <motion.div 
              className="h-full rounded-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${stats.completionRate}%` }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
            />
          </div>
          {stats.completionRate === 100 && (
            <motion.p 
              className="mt-3 text-center text-sm text-accent-success"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}
            >
              🎉 Perfect day! All habits completed.
            </motion.p>
          )}
        </motion.div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="rounded-xl border border-accent-error/20 bg-accent-error/10 p-4 text-sm text-accent-error">
          {error}
          <button 
            onClick={() => setError(null)} 
            className="ml-2 underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filters & View Toggle */}
      <div className="flex items-center justify-between gap-4">
        <HabitFilters 
          filter={filter} 
          categoryFilter={categoryFilter} 
          onChange={setFilter} 
          onCategoryChange={setCategoryFilter} 
          counts={counts} 
          categoryCounts={categoryCounts} 
        />
        
        {/* View Toggle */}
        <div className="flex rounded-xl border border-border bg-card p-1">
          <button 
            onClick={() => setViewMode('grid')} 
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
              viewMode === 'grid' 
                ? 'bg-primary text-white' 
                : 'text-foreground-muted hover:text-foreground'
            }`}
          >
            <LayoutGrid size={16} />
            Grid
          </button>
          <button 
            onClick={() => setViewMode('timeline')} 
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
              viewMode === 'timeline' 
                ? 'bg-primary text-white' 
                : 'text-foreground-muted hover:text-foreground'
            }`}
          >
            <Clock size={16} />
            Timeline
          </button>
        </div>
      </div>

      {/* Habit List */}
      <HabitList 
        habits={habits} 
        filter={filter} 
        categoryFilter={categoryFilter} 
        groupByTime={viewMode === 'timeline'} 
        onComplete={handleComplete} 
        onToggle={handleToggle} 
        onEdit={(habit) => { setEditingHabit(habit); setShowEditForm(true) }} 
        onDelete={handleDelete} 
        onArchive={handleArchive} 
      />

      {/* Edit Modal (only for editing, not creating) */}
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
    </motion.div>
  )
}
