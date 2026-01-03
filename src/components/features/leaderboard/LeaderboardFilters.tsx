'use client'

import { Users, Globe, Flame, Star, Zap, Calendar } from 'lucide-react'
import type { LeaderboardType, SortBy, TimeFilter } from '@/lib/hooks/use-leaderboard'

interface LeaderboardFiltersProps {
  type: LeaderboardType
  sortBy: SortBy
  timeFilter: TimeFilter
  onTypeChange: (type: LeaderboardType) => void
  onSortByChange: (sortBy: SortBy) => void
  onTimeFilterChange: (timeFilter: TimeFilter) => void
}

export function LeaderboardFilters({
  type,
  sortBy,
  timeFilter,
  onTypeChange,
  onSortByChange,
  onTimeFilterChange,
}: LeaderboardFiltersProps) {
  const typeOptions: { value: LeaderboardType; label: string; icon: React.ReactNode }[] = [
    { value: 'global', label: 'Global', icon: <Globe className="h-4 w-4" /> },
    { value: 'friends', label: 'Friends', icon: <Users className="h-4 w-4" /> },
  ]

  const sortOptions: { value: SortBy; label: string; icon: React.ReactNode }[] = [
    { value: 'xp', label: 'XP', icon: <Zap className="h-4 w-4" /> },
    { value: 'streak', label: 'Streak', icon: <Flame className="h-4 w-4" /> },
    { value: 'level', label: 'Level', icon: <Star className="h-4 w-4" /> },
  ]

  const timeOptions: { value: TimeFilter; label: string }[] = [
    { value: 'daily', label: 'Today' },
    { value: 'weekly', label: 'This Week' },
    { value: 'monthly', label: 'This Month' },
    { value: 'all_time', label: 'All Time' },
  ]

  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* Type Filter */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-foreground-muted">View:</span>
        <div className="flex rounded-lg border border-border bg-background p-1">
          {typeOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => onTypeChange(option.value)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                type === option.value
                  ? 'bg-primary text-white'
                  : 'text-foreground-muted hover:text-foreground'
              }`}
            >
              {option.icon}
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sort By Filter */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-foreground-muted">Sort by:</span>
        <div className="flex rounded-lg border border-border bg-background p-1">
          {sortOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => onSortByChange(option.value)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                sortBy === option.value
                  ? 'bg-primary text-white'
                  : 'text-foreground-muted hover:text-foreground'
              }`}
            >
              {option.icon}
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Time Filter (only for global) */}
      {type === 'global' && (
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-foreground-muted" />
          <select
            value={timeFilter}
            onChange={(e) => onTimeFilterChange(e.target.value as TimeFilter)}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          >
            {timeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  )
}
