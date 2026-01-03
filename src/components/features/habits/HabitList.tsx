'use client'

import type { HabitWithStatus, HabitCategory } from '@/types/database'
import { HabitCard } from './HabitCard'
import {
  CheckCircle2,
  PartyPopper,
  Target,
  Sunrise,
  Briefcase,
  Moon,
  Heart,
  Clock,
} from 'lucide-react'

interface HabitListProps {
  habits: HabitWithStatus[]
  onComplete: (id: string, value?: number) => Promise<boolean>
  onEdit: (habit: HabitWithStatus) => void
  onDelete: (id: string) => Promise<boolean>
  onArchive?: (id: string) => Promise<boolean>
  onToggle?: (id: string) => Promise<boolean>
  filter?: 'all' | 'completed' | 'pending'
  categoryFilter?: 'all' | HabitCategory
  groupByTime?: boolean
}

// Group habits by hour ranges
function getTimeGroup(time?: string): string {
  if (!time) return 'anytime'
  const hour = parseInt(time.split(':')[0])
  if (hour >= 5 && hour < 9) return 'morning'
  if (hour >= 9 && hour < 12) return 'late_morning'
  if (hour >= 12 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 21) return 'evening'
  return 'night'
}

const timeGroupOrder = ['morning', 'late_morning', 'afternoon', 'evening', 'night', 'anytime']

const timeGroupConfig: Record<string, { label: string; time: string }> = {
  morning: { label: 'Morning', time: '5-9 AM' },
  late_morning: { label: 'Late Morning', time: '9 AM-12 PM' },
  afternoon: { label: 'Afternoon', time: '12-5 PM' },
  evening: { label: 'Evening', time: '5-9 PM' },
  night: { label: 'Night', time: '9 PM-5 AM' },
  anytime: { label: 'Anytime', time: 'No specific time' },
}

const categoryIcons: Record<string, typeof Sunrise> = {
  morning: Sunrise,
  work: Briefcase,
  night: Moon,
  health: Heart,
  focus: Target,
}

interface EmptyStateProps {
  icon: React.ReactNode
  title: string
  description: string
}

function EmptyState({ icon, title, description }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-border bg-card py-16 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface">
        {icon}
      </div>
      <h3 className="mb-2 text-lg font-semibold text-foreground">{title}</h3>
      <p className="mx-auto max-w-sm text-sm text-foreground-muted">{description}</p>
    </div>
  )
}

export function HabitList({
  habits,
  onComplete,
  onEdit,
  onDelete,
  onArchive,
  onToggle,
  filter = 'all',
  categoryFilter = 'all',
  groupByTime = false,
}: HabitListProps) {
  // Apply filters
  const filteredHabits = habits.filter((habit) => {
    if (filter === 'completed' && !habit.completed_today) return false
    if (filter === 'pending' && habit.completed_today) return false
    if (categoryFilter !== 'all' && habit.category !== categoryFilter) return false
    return true
  })

  if (filteredHabits.length === 0) {
    if (filter === 'completed') {
      return (
        <EmptyState
          icon={<CheckCircle2 size={32} className="text-foreground-muted" />}
          title="No completed habits yet"
          description="Complete some habits to see them here"
        />
      )
    }
    if (filter === 'pending') {
      return (
        <EmptyState
          icon={<PartyPopper size={32} className="text-accent-success" />}
          title="All done for today!"
          description="You've completed all your habits. Great work!"
        />
      )
    }
    if (categoryFilter !== 'all') {
      const Icon = categoryIcons[categoryFilter] || Target
      return (
        <EmptyState
          icon={<Icon size={32} className="text-foreground-muted" />}
          title={`No ${categoryFilter} habits`}
          description={`Create a ${categoryFilter} habit to get started`}
        />
      )
    }
    return (
      <EmptyState
        icon={<Target size={32} className="text-foreground-muted" />}
        title="No habits yet"
        description="Create your first habit to start building better routines"
      />
    )
  }

  // Timeline view - group by time
  if (groupByTime) {
    const grouped = new Map<string, HabitWithStatus[]>()
    filteredHabits.forEach((habit) => {
      const group = getTimeGroup(habit.start_time || habit.reminder_time)
      if (!grouped.has(group)) grouped.set(group, [])
      grouped.get(group)!.push(habit)
    })

    const sortedGroups = Array.from(grouped.entries()).sort(
      ([a], [b]) => timeGroupOrder.indexOf(a) - timeGroupOrder.indexOf(b)
    )

    return (
      <div className="space-y-8">
        {sortedGroups.map(([group, groupHabits]) => {
          const config = timeGroupConfig[group]
          const completedCount = groupHabits.filter(h => h.completed_today).length
          
          return (
            <div key={group}>
              {/* Time Group Header */}
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface">
                  <Clock size={18} className="text-foreground-muted" />
                </div>
                <div>
                  <h3 className="font-medium text-foreground">{config?.label || group}</h3>
                  <p className="text-xs text-foreground-muted">
                    {config?.time} • {completedCount}/{groupHabits.length} completed
                  </p>
                </div>
              </div>
              
              {/* Habits Grid */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {groupHabits.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    onComplete={onComplete}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onArchive={onArchive}
                    onToggle={onToggle}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  // Grid view
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {filteredHabits.map((habit) => (
        <HabitCard
          key={habit.id}
          habit={habit}
          onComplete={onComplete}
          onEdit={onEdit}
          onDelete={onDelete}
          onArchive={onArchive}
          onToggle={onToggle}
        />
      ))}
    </div>
  )
}

// Loading skeleton
export function HabitListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-start gap-3">
            <div className="h-6 w-6 rounded-full bg-surface" />
            <div className="flex-1">
              <div className="mb-2 h-4 w-32 rounded bg-surface" />
              <div className="h-3 w-20 rounded bg-surface" />
            </div>
          </div>
          <div className="mb-4 h-3 w-full rounded bg-surface" />
          <div className="flex items-center justify-between">
            <div className="h-3 w-16 rounded bg-surface" />
            <div className="h-8 w-20 rounded-lg bg-surface" />
          </div>
        </div>
      ))}
    </div>
  )
}
