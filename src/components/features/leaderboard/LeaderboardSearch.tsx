'use client'

import { useState, useRef, useEffect } from 'react'
import { Search, X, Flame, Star, Zap } from 'lucide-react'
import type { LeaderboardEntry } from '@/lib/hooks/use-leaderboard'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'

interface LeaderboardSearchProps {
  query: string
  onQueryChange: (query: string) => void
  results: LeaderboardEntry[]
  searching: boolean
}

export function LeaderboardSearch({
  query,
  onQueryChange,
  results,
  searching,
}: LeaderboardSearchProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Open dropdown when there are results
  useEffect(() => {
    if (results.length > 0 || (query.length >= 2 && searching)) {
      setIsOpen(true)
    }
  }, [results, query, searching])

  return (
    <div ref={containerRef} className="relative w-full sm:w-64">
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onFocus={() => results.length > 0 && setIsOpen(true)}
          placeholder="Search users..."
          className="w-full rounded-lg border border-border bg-background py-2 pl-10 pr-10 text-sm text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
        {query && (
          <button
            onClick={() => {
              onQueryChange('')
              setIsOpen(false)
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Results Dropdown */}
      {isOpen && (query.length >= 2) && (
        <div className="absolute top-full left-0 right-0 z-50 mt-2 max-h-80 overflow-auto rounded-lg border border-border bg-card shadow-lg">
          {searching ? (
            <div className="flex items-center justify-center p-4">
              <LoadingSpinner size="sm" />
            </div>
          ) : results.length > 0 ? (
            <div className="divide-y divide-border">
              {results.map((entry) => (
                <div
                  key={entry.user_id}
                  className="flex items-center gap-3 p-3 transition-colors hover:bg-background/50"
                >
                  {/* Avatar */}
                  <div className="h-8 w-8 overflow-hidden rounded-full border border-border bg-background">
                    {entry.avatar_url ? (
                      <img
                        src={entry.avatar_url}
                        alt={entry.display_name || 'User'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-primary/20 text-sm font-bold text-primary">
                        {(entry.display_name || 'U')[0].toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {entry.display_name || 'Anonymous'}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-foreground-muted">
                      <span className="flex items-center gap-1">
                        <Zap className="h-3 w-3 text-primary" />
                        {entry.total_xp.toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Flame className="h-3 w-3 text-orange-400" />
                        {entry.current_streak}
                      </span>
                      <span className="flex items-center gap-1">
                        <Star className="h-3 w-3 text-purple-400" />
                        Lv.{entry.level}
                      </span>
                    </div>
                  </div>

                  {/* Rank */}
                  <div className="text-sm font-medium text-foreground-muted">
                    #{entry.rank}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 text-center text-sm text-foreground-muted">
              No users found
            </div>
          )}
        </div>
      )}
    </div>
  )
}
