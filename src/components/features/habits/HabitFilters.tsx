'use client'

import { Sunrise, Briefcase, Moon, Heart, Dumbbell, BookOpen, Layers, Sun, Sparkles } from 'lucide-react'
import type { HabitCategory } from '@/types/database'

export type HabitFilter = 'all' | 'completed' | 'pending'
export type CategoryFilter = 'all' | HabitCategory

interface HabitFiltersProps {
  filter: HabitFilter
  categoryFilter?: CategoryFilter
  onChange: (filter: HabitFilter) => void
  onCategoryChange?: (category: CategoryFilter) => void
  counts: {
    all: number
    completed: number
    pending: number
  }
  categoryCounts?: Record<string, number>
}

const categoryConfig: Record<string, { icon: typeof Sunrise; color: string }> = {
  all: { icon: Layers, color: 'text-foreground-muted' },
  morning: { icon: Sunrise, color: 'text-orange-500' },
  afternoon: { icon: Sun, color: 'text-yellow-500' },
  evening: { icon: Sparkles, color: 'text-purple-500' },
  night: { icon: Moon, color: 'text-indigo-500' },
  health: { icon: Heart, color: 'text-red-500' },
  fitness: { icon: Dumbbell, color: 'text-green-500' },
  work: { icon: Briefcase, color: 'text-blue-500' },
  learning: { icon: BookOpen, color: 'text-cyan-500' },
}

export function HabitFilters({
  filter,
  categoryFilter = 'all',
  onChange,
  onCategoryChange,
  counts,
  categoryCounts,
}: HabitFiltersProps) {
  const categories: { value: CategoryFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'morning', label: 'Morning' },
    { value: 'afternoon', label: 'Afternoon' },
    { value: 'evening', label: 'Evening' },
    { value: 'night', label: 'Night' },
    { value: 'health', label: 'Health' },
    { value: 'fitness', label: 'Fitness' },
    { value: 'work', label: 'Work' },
    { value: 'learning', label: 'Learning' },
  ]

  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((cat) => {
        const config = categoryConfig[cat.value]
        const Icon = config.icon
        const count = cat.value === 'all' ? counts.all : (categoryCounts?.[cat.value] || 0)
        const isActive = categoryFilter === cat.value

        // Don't show categories with 0 habits (except "All")
        if (cat.value !== 'all' && count === 0) return null

        return (
          <button
            key={cat.value}
            onClick={() => onCategoryChange?.(cat.value)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
              isActive
                ? 'bg-primary text-white'
                : 'bg-card border border-border text-foreground-muted hover:border-primary/30 hover:text-foreground'
            }`}
          >
            <Icon size={16} className={isActive ? 'text-white' : config.color} />
            <span>{cat.label}</span>
            {count > 0 && (
              <span className={`rounded-md px-1.5 py-0.5 text-xs ${
                isActive 
                  ? 'bg-white/20 text-white' 
                  : 'bg-surface text-foreground-muted'
              }`}>
                {count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
