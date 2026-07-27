'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  LayoutDashboard,
  Target,
  Timer,
  Trophy,
  ShoppingBag,
  BarChart3,
  User,
  Settings,
  Flame,
  BookOpen,
  Users,
  Bell,
  History,
  TrendingUp,
  Command,
  BrainCircuit,
} from 'lucide-react'

interface SearchItem {
  id: string
  title: string
  description: string
  icon: typeof Search
  href: string
  keywords: string[]
}

const searchItems: SearchItem[] = [
  { id: 'dashboard', title: 'Dashboard', description: 'View your daily overview', icon: LayoutDashboard, href: '/dashboard', keywords: ['home', 'overview', 'main'] },
  { id: 'habits', title: 'Habits', description: 'Manage your habits', icon: Target, href: '/habits', keywords: ['tasks', 'goals', 'routines'] },
  { id: 'focus', title: 'Focus Timer', description: 'Start a focus session', icon: Timer, href: '/focus', keywords: ['pomodoro', 'timer', 'concentrate'] },
  { id: 'analytics', title: 'Analytics', description: 'View detailed statistics', icon: BarChart3, href: '/analytics', keywords: ['stats', 'charts', 'data'] },
  { id: 'progress', title: 'Progress', description: 'Track your level and XP', icon: TrendingUp, href: '/progress', keywords: ['level', 'xp', 'growth'] },
  { id: 'achievements', title: 'Achievements', description: 'View your badges', icon: Trophy, href: '/achievements', keywords: ['badges', 'rewards', 'trophies'] },
  { id: 'shop', title: 'Shop', description: 'Spend your coins', icon: ShoppingBag, href: '/shop', keywords: ['store', 'buy', 'coins'] },
  { id: 'streak', title: 'Streak', description: 'View your streaks', icon: Flame, href: '/streak', keywords: ['consecutive', 'days', 'chain'] },
  { id: 'journal', title: 'Journal', description: 'Write daily entries', icon: BookOpen, href: '/journal', keywords: ['diary', 'notes', 'write'] },
  // 'interview' stays in the keywords: the feature is still interview prep, the
  // route just is not called that any more, and people search for what it does.
  { id: 'my-roadmap', title: 'My Roadmap', description: 'Spaced-repetition study roadmap', icon: BrainCircuit, href: '/my-roadmap', keywords: ['roadmap', 'interview', 'prep', 'revision', 'flashcards', 'spaced', 'fsrs', 'dsa', 'react', 'learn', 'study'] },
  { id: 'roadmap-review', title: 'Review due topics', description: 'Start a spaced repetition session', icon: BrainCircuit, href: '/my-roadmap/review', keywords: ['review', 'due', 'recall', 'practice', 'roadmap'] },
  { id: 'roadmap-mock', title: 'Mock interview', description: 'Run a timed, scored round', icon: BrainCircuit, href: '/my-roadmap/mock', keywords: ['mock', 'timed', 'test', 'exam', 'practice', 'interview'] },
  { id: 'history', title: 'History', description: 'View past activity', icon: History, href: '/history', keywords: ['past', 'log', 'records'] },
  { id: 'friends', title: 'Friends', description: 'Manage your friends', icon: Users, href: '/friends', keywords: ['social', 'connections'] },
  { id: 'leaderboard', title: 'Leaderboard', description: 'See rankings', icon: Trophy, href: '/leaderboard', keywords: ['rank', 'top', 'competition'] },
  { id: 'profile', title: 'Profile', description: 'View your profile', icon: User, href: '/profile', keywords: ['account', 'me', 'info'] },
  { id: 'notifications', title: 'Notifications', description: 'View notifications', icon: Bell, href: '/notifications', keywords: ['alerts', 'messages'] },
  { id: 'settings', title: 'Settings', description: 'App settings', icon: Settings, href: '/settings', keywords: ['preferences', 'config', 'options'] },
]

export function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const router = useRouter()

  const filteredItems = query === ''
    ? searchItems
    : searchItems.filter((item) => {
        const searchStr = `${item.title} ${item.description} ${item.keywords.join(' ')}`.toLowerCase()
        return searchStr.includes(query.toLowerCase())
      })

  const handleSelect = useCallback((item: SearchItem) => {
    setIsOpen(false)
    setQuery('')
    router.push(item.href)
  }, [router])

  // Scroll selected item into view
  useEffect(() => {
    const selectedItem = itemRefs.current[selectedIndex]
    if (selectedItem && listRef.current) {
      selectedItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [selectedIndex])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setIsOpen(true)
      }
      if (e.key === 'Escape') {
        setIsOpen(false)
        setQuery('')
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus()
      setSelectedIndex(0)
    }
  }, [isOpen])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  const handleKeyNavigation = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length)
    } else if (e.key === 'Enter' && filteredItems[selectedIndex]) {
      e.preventDefault()
      handleSelect(filteredItems[selectedIndex])
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => { setIsOpen(false); setQuery('') }}
      />
      
      {/* Modal */}
      <div className="relative min-h-screen flex items-start justify-center pt-[15vh] px-4">
        <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
          {/* Search Input */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
            <Search size={20} className="text-foreground-muted" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyNavigation}
              placeholder="Search pages..."
              className="flex-1 bg-transparent text-foreground placeholder:text-foreground-muted outline-none"
            />
            <div className="flex items-center gap-1 text-xs text-foreground-muted">
              <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono">esc</kbd>
            </div>
          </div>

          {/* Results */}
          <div ref={listRef} className="max-h-80 overflow-y-auto p-2">
            {filteredItems.length === 0 ? (
              <div className="py-8 text-center text-foreground-muted">
                <Search size={32} className="mx-auto mb-2 opacity-40" />
                <p>No results found</p>
              </div>
            ) : (
              filteredItems.map((item, index) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    ref={(el) => { itemRefs.current[index] = el }}
                    onClick={() => handleSelect(item)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                      index === selectedIndex
                        ? 'bg-primary text-white'
                        : 'hover:bg-surface text-foreground'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${
                      index === selectedIndex ? 'bg-white/20' : 'bg-surface'
                    }`}>
                      <Icon size={18} className={index === selectedIndex ? 'text-white' : 'text-foreground-muted'} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.title}</p>
                      <p className={`text-sm truncate ${
                        index === selectedIndex ? 'text-white/70' : 'text-foreground-muted'
                      }`}>
                        {item.description}
                      </p>
                    </div>
                    {index === selectedIndex && (
                      <kbd className="px-1.5 py-0.5 rounded bg-white/20 text-xs font-mono">↵</kbd>
                    )}
                  </button>
                )
              })
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-2 border-t border-border bg-surface/50 text-xs text-foreground-muted">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded bg-card border border-border font-mono">↑</kbd>
                <kbd className="px-1 py-0.5 rounded bg-card border border-border font-mono">↓</kbd>
                navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded bg-card border border-border font-mono">↵</kbd>
                select
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Command size={12} />
              <span>K to open</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
