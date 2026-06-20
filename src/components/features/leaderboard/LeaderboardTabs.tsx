'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Globe, Users } from 'lucide-react'
import { LeaderboardPageClient } from './LeaderboardPageClient'
import { SocialLeaderboardView } from '@/components/features/social-leaderboard/SocialLeaderboardView'

interface LeaderboardEntry {
  user_id: string
  username?: string | null
  display_name: string | null
  avatar_url: string | null
  total_xp: number
  level: number
  current_streak: number
  rank: number
  plan?: 'free' | 'pro' | 'premium'
}

interface LeaderboardTabsProps {
  initialLeaderboard: LeaderboardEntry[]
  initialUserRank: number
  userId: string
}

type Tab = 'global' | 'friends'

/**
 * Unified leaderboard page with Global / Friends tabs.
 * - Global: server-fetched top-50 (LeaderboardPageClient)
 * - Friends: rich friends experience (SocialLeaderboardView)
 * The active tab is reflected in the URL (?tab=friends) so /social-leaderboard
 * can redirect here and deep-links work.
 */
export function LeaderboardTabs({ initialLeaderboard, initialUserRank, userId }: LeaderboardTabsProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialTab: Tab = searchParams.get('tab') === 'friends' ? 'friends' : 'global'
  const [tab, setTab] = useState<Tab>(initialTab)

  // Keep state in sync if the URL changes (e.g. redirect or back button)
  useEffect(() => {
    const urlTab: Tab = searchParams.get('tab') === 'friends' ? 'friends' : 'global'
    setTab(urlTab)
  }, [searchParams])

  const changeTab = (next: Tab) => {
    setTab(next)
    const params = new URLSearchParams(searchParams.toString())
    if (next === 'friends') {
      params.set('tab', 'friends')
    } else {
      params.delete('tab')
    }
    const query = params.toString()
    router.replace(query ? `/leaderboard?${query}` : '/leaderboard', { scroll: false })
  }

  const tabs: { key: Tab; label: string; icon: typeof Globe }[] = [
    { key: 'global', label: 'Global', icon: Globe },
    { key: 'friends', label: 'Friends', icon: Users },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Leaderboard</h1>
        <p className="text-foreground-muted">See how you rank globally and against your friends</p>
      </div>

      {/* Tab switcher */}
      <div className="inline-flex rounded-lg border border-border bg-card p-1">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => changeTab(key)}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              tab === key
                ? 'bg-primary text-white'
                : 'text-foreground-muted hover:text-foreground'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'global' ? (
        <LeaderboardPageClient
          initialLeaderboard={initialLeaderboard}
          initialUserRank={initialUserRank}
          userId={userId}
        />
      ) : (
        <SocialLeaderboardView />
      )}
    </div>
  )
}
